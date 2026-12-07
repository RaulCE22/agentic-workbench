import { spawn } from "node:child_process";
import os from "node:os";
import {
  isValidFilePath,
  isValidRef,
  isValidSha,
  type Branch,
  type ChangedFile,
  type Commit,
  type CommitDetail,
  type CommitLog,
  type Comparison,
  type FileDiff,
  type Project,
} from "@agentic-workbench/contracts";

const MAX_OUTPUT = 1024 * 1024;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 200;
const COMMIT_FORMAT = "%H%x00%an%x00%aI%x00%s";

type GitResult = { stdout: string; code: number };

function runGitProcess(project: Project, args: string[]): Promise<GitResult> {
  return new Promise((resolve, reject) => {
    const child = spawn("git", args, {
      cwd: project.path,
      shell: false,
      windowsHide: true,
      env: {
        PATH: process.env.PATH ?? "/usr/bin:/bin",
        LANG: "C",
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: os.devNull,
        GIT_OPTIONAL_LOCKS: "0",
        GIT_TERMINAL_PROMPT: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const chunks: Buffer[] = [];
    let size = 0;
    let errorSize = 0;
    let settled = false;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, 5000);
    const collect = (chunk: Buffer) => {
      size += chunk.byteLength;
      if (size > MAX_OUTPUT) child.kill("SIGKILL");
      else chunks.push(chunk);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", (chunk: Buffer) => {
      errorSize += chunk.byteLength;
      if (errorSize > MAX_OUTPUT) child.kill("SIGKILL");
    });
    child.on("error", (error) => {
      if (!settled) { settled = true; clearTimeout(timer); reject(error); }
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (timedOut) return reject(new Error("Git tardó demasiado en completar la consulta."));
      if (size > MAX_OUTPUT) return reject(new Error("La salida de Git superó el límite."));
      resolve({ stdout: Buffer.concat(chunks).toString("utf8"), code: code ?? 1 });
    });
  });
}

async function runGit(project: Project, args: string[]): Promise<string> {
  const { stdout, code } = await runGitProcess(project, args);
  if (code !== 0) throw new Error("Git no pudo completar la consulta.");
  return stdout;
}

function assertGitRepository(project: Project) {
  if (!project.isGitRepository) throw new Error("Este proyecto no contiene un repositorio Git.");
}

export function assertRef(value: string): string {
  if (!isValidRef(value)) throw new Error("La referencia indicada no es válida.");
  return value;
}

export function assertSha(value: string): string {
  if (!isValidSha(value)) throw new Error("El identificador del commit no es válido.");
  return value;
}

function assertFilePath(value: string): string {
  if (!isValidFilePath(value)) throw new Error("La ruta del archivo no es válida.");
  return value;
}

function normalizeLimit(value?: number): number {
  if (value === undefined || !Number.isFinite(value)) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.max(Math.trunc(value), 1), MAX_PAGE_SIZE);
}

function normalizeOffset(value?: number): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(Math.trunc(value), 0);
}

function parseCommitLine(line: string): Commit {
  const [hash = "", author = "", date = "", message = ""] = line.split("\0");
  return { hash, author, date, message };
}

function parseCommitList(output: string): Commit[] {
  return output.split("\n").filter(Boolean).map(parseCommitLine);
}

function parseNameStatus(output: string): ChangedFile[] {
  const tokens = output.split("\0").filter(Boolean);
  const files: ChangedFile[] = [];
  for (let index = 0; index + 1 < tokens.length; index += 2) {
    files.push({ status: tokens[index]!.trim(), path: tokens[index + 1]! });
  }
  return files;
}

export async function getGitStatus(project: Project) {
  assertGitRepository(project);
  const [branchResult, statusResult, diff] = await Promise.all([
    runGit(project, ["branch", "--show-current"]),
    runGit(project, ["-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all"]),
    runGit(project, ["diff", "--no-ext-diff", "--no-textconv", "--no-color", "--no-renames", "--unified=3"]),
  ]);
  const changedFiles = statusResult.split("\0").filter(Boolean).map((item) => ({
    status: item.slice(0, 2).trim() || "??",
    path: item.slice(3),
  }));
  return { branch: branchResult.trim() || "HEAD desacoplado", clean: changedFiles.length === 0, changedFiles, diff };
}

export async function getCommitLog(project: Project, options: { offset?: number; limit?: number } = {}): Promise<CommitLog> {
  assertGitRepository(project);
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
  const { stdout, code } = await runGitProcess(project, [
    "log",
    `--format=${COMMIT_FORMAT}`,
    `--max-count=${limit + 1}`,
    `--skip=${offset}`,
  ]);
  if (code !== 0) return { commits: [], offset, limit, hasMore: false };
  const commits = parseCommitList(stdout);
  return { commits: commits.slice(0, limit), offset, limit, hasMore: commits.length > limit };
}

export async function getCommitDetail(project: Project, sha: string): Promise<CommitDetail> {
  assertGitRepository(project);
  assertSha(sha);
  const [metadata, files, diff] = await Promise.all([
    runGit(project, ["show", "-s", `--format=${COMMIT_FORMAT}`, sha, "--"]),
    runGit(project, ["show", "--format=", "--name-status", "--no-renames", "-z", sha, "--"]),
    runGit(project, ["show", "--format=", "--no-color", "--no-ext-diff", "--no-textconv", "--no-renames", "--unified=3", sha, "--"]),
  ]);
  return { ...parseCommitLine(metadata.replace(/\n$/, "")), files: parseNameStatus(files), diff };
}

export async function listBranches(project: Project): Promise<Branch[]> {
  assertGitRepository(project);
  const output = await runGit(project, ["for-each-ref", "--format=%(refname:short)%00%(HEAD)", "refs/heads"]);
  return output.split("\n").filter(Boolean).map((line) => {
    const [name = "", current = ""] = line.split("\0");
    return { name, current: current.trim() === "*" };
  });
}

export async function compareRefs(project: Project, base: string, head: string): Promise<Comparison> {
  assertGitRepository(project);
  assertRef(base);
  assertRef(head);
  const [commits, files, diff] = await Promise.all([
    runGit(project, ["log", `--format=${COMMIT_FORMAT}`, `${base}..${head}`]),
    runGit(project, ["diff", "--name-status", "--no-renames", "-z", base, head, "--"]),
    runGit(project, ["diff", "--no-color", "--no-ext-diff", "--no-textconv", "--no-renames", "--unified=3", base, head, "--"]),
  ]);
  return { commits: parseCommitList(commits), files: parseNameStatus(files), diff };
}

export async function getFileDiff(project: Project, filePath: string): Promise<FileDiff> {
  assertGitRepository(project);
  assertFilePath(filePath);
  const pathspec = `:(literal)${filePath}`;
  const statusOutput = await runGit(project, [
    "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all", "--", pathspec,
  ]);
  const entry = statusOutput.split("\0").filter(Boolean)[0];
  if (!entry) throw new Error("El archivo no tiene cambios pendientes.");
  const status = entry.slice(0, 2).trim() || "??";
  if (status === "??") {
    const result = await runGitProcess(project, [
      "diff", "--no-index", "--no-color", "--no-ext-diff", "--no-textconv", "--unified=3", "--", os.devNull, filePath,
    ]);
    if (result.code !== 0 && result.code !== 1) throw new Error("Git no pudo completar la consulta.");
    return { path: filePath, status, diff: result.stdout };
  }
  const diff = await runGit(project, [
    "diff", "HEAD", "--no-color", "--no-ext-diff", "--no-textconv", "--no-renames", "--unified=3", "--", pathspec,
  ]);
  return { path: filePath, status, diff };
}
