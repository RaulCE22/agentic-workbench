import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Project } from "@agentic-workbench/contracts";
import {
  assertRef,
  assertSha,
  compareRefs,
  getCommitDetail,
  getCommitLog,
  getFileDiff,
  getGitStatus,
  listBranches,
} from "./git.js";

const execFileAsync = promisify(execFile);
const directories: string[] = [];
afterEach(async () => Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))));

async function git(cwd: string, ...args: string[]) {
  return execFileAsync("git", args, { cwd });
}

async function createProject(): Promise<Project> {
  const projectPath = await mkdtemp(path.join(os.tmpdir(), "workbench-git-"));
  directories.push(projectPath);
  await git(projectPath, "init", "--quiet");
  await git(projectPath, "config", "user.name", "Workbench Test");
  await git(projectPath, "config", "user.email", "workbench@example.invalid");
  return {
    id: "7352b6aa-1234-4c23-b2f1-123456789abc",
    name: "test",
    path: projectPath,
    isGitRepository: true,
    addedAt: new Date().toISOString(),
  };
}

async function createFixture() {
  const project = await createProject();
  await writeFile(path.join(project.path, "nota.txt"), "versión inicial\n");
  await git(project.path, "add", "nota.txt");
  await git(project.path, "commit", "--quiet", "-m", "initial");
  const baseBranch = (await git(project.path, "branch", "--show-current")).stdout.trim();
  const baseSha = (await git(project.path, "rev-parse", "HEAD")).stdout.trim();

  await git(project.path, "checkout", "--quiet", "-b", "feature");
  await writeFile(path.join(project.path, "nota.txt"), "versión feature\n");
  await writeFile(path.join(project.path, "nuevo.txt"), "contenido nuevo\n");
  await git(project.path, "add", "nota.txt", "nuevo.txt");
  await git(project.path, "commit", "--quiet", "-m", "feature commit");
  const featureSha = (await git(project.path, "rev-parse", "HEAD")).stdout.trim();

  return { project, baseBranch, baseSha, featureSha };
}

async function snapshot(project: Project) {
  return {
    branch: (await git(project.path, "branch", "--show-current")).stdout,
    status: (await git(project.path, "status", "--porcelain=v1", "-z")).stdout,
    head: (await git(project.path, "rev-parse", "HEAD")).stdout,
  };
}

describe("consultas Git", () => {
  it("informa cambios usando consultas de solo lectura", async () => {
    const project = await createProject();
    await writeFile(path.join(project.path, "nota.txt"), "versión inicial\n");
    await git(project.path, "add", "nota.txt");
    await git(project.path, "commit", "--quiet", "-m", "initial");
    await writeFile(path.join(project.path, "nota.txt"), "cambio local\n");
    const before = await git(project.path, "status", "--porcelain=v1", "-z");
    const status = await getGitStatus(project);
    const after = await git(project.path, "status", "--porcelain=v1", "-z");
    expect(status.clean).toBe(false);
    expect(status.changedFiles).toEqual([{ path: "nota.txt", status: "M" }]);
    expect(status.diff).toContain("+cambio local");
    expect(after.stdout).toBe(before.stdout);
    expect(await readFile(path.join(project.path, "nota.txt"), "utf8")).toBe("cambio local\n");
  });

  it("devuelve el historial del más reciente al más antiguo con metadatos", async () => {
    const { project, baseSha, featureSha } = await createFixture();
    const log = await getCommitLog(project);
    expect(log).toMatchObject({ offset: 0, limit: 50, hasMore: false });
    expect(log.commits.map((commit) => commit.hash)).toEqual([featureSha, baseSha]);
    expect(log.commits[0]).toMatchObject({ author: "Workbench Test", message: "feature commit" });
    expect(Number.isNaN(Date.parse(log.commits[0]!.date))).toBe(false);
  });

  it("pagina el historial con límite y desplazamiento", async () => {
    const { project, baseSha, featureSha } = await createFixture();
    const first = await getCommitLog(project, { limit: 1 });
    const second = await getCommitLog(project, { limit: 1, offset: 1 });
    expect(first.commits.map((commit) => commit.hash)).toEqual([featureSha]);
    expect(first.hasMore).toBe(true);
    expect(second.commits.map((commit) => commit.hash)).toEqual([baseSha]);
    expect(second.hasMore).toBe(false);
    expect((await getCommitLog(project, { limit: 1000 })).limit).toBe(200);
  });

  it("devuelve los archivos y el diff de un commit sin alterar el árbol", async () => {
    const { project, featureSha } = await createFixture();
    const before = await snapshot(project);
    const detail = await getCommitDetail(project, featureSha);
    expect(detail).toMatchObject({ hash: featureSha, author: "Workbench Test", message: "feature commit" });
    expect(detail.files).toEqual([
      { path: "nota.txt", status: "M" },
      { path: "nuevo.txt", status: "A" },
    ]);
    expect(detail.diff).toContain("+versión feature");
    expect(detail.diff).toContain("+contenido nuevo");
    expect(await snapshot(project)).toEqual(before);
  });

  it("lista las ramas locales e indica cuál es la actual", async () => {
    const { project, baseBranch } = await createFixture();
    const branches = await listBranches(project);
    expect(branches).toHaveLength(2);
    expect(branches).toContainEqual({ name: "feature", current: true });
    expect(branches).toContainEqual({ name: baseBranch, current: false });
  });

  it("compara dos referencias con commits y diff", async () => {
    const { project, baseBranch, baseSha, featureSha } = await createFixture();
    const comparison = await compareRefs(project, baseBranch, "feature");
    expect(comparison.commits.map((commit) => commit.hash)).toEqual([featureSha]);
    expect(comparison.files).toEqual([
      { path: "nota.txt", status: "M" },
      { path: "nuevo.txt", status: "A" },
    ]);
    expect(comparison.diff).toContain("+versión feature");
    const reverse = await compareRefs(project, featureSha, baseSha);
    expect(reverse.commits).toEqual([]);
  });

  it("devuelve el diff de un archivo versionado y de uno no versionado", async () => {
    const { project } = await createFixture();
    await writeFile(path.join(project.path, "nota.txt"), "cambio local\n");
    await writeFile(path.join(project.path, "pendiente.txt"), "sin seguimiento\n");

    const tracked = await getFileDiff(project, "nota.txt");
    expect(tracked).toMatchObject({ path: "nota.txt", status: "M" });
    expect(tracked.diff).toContain("-versión feature");
    expect(tracked.diff).toContain("+cambio local");

    const untracked = await getFileDiff(project, "pendiente.txt");
    expect(untracked).toMatchObject({ path: "pendiente.txt", status: "??" });
    expect(untracked.diff).toContain("+sin seguimiento");
  });

  it("no muta rama, índice, commits ni archivos en ninguna consulta", async () => {
    const { project, baseBranch, baseSha, featureSha } = await createFixture();
    await writeFile(path.join(project.path, "nota.txt"), "cambio local\n");
    await writeFile(path.join(project.path, "pendiente.txt"), "sin seguimiento\n");
    const before = await snapshot(project);

    await getGitStatus(project);
    await getCommitLog(project);
    await getCommitDetail(project, featureSha);
    await listBranches(project);
    await compareRefs(project, baseBranch, featureSha);
    await getFileDiff(project, "nota.txt");
    await getFileDiff(project, "pendiente.txt");

    expect(await snapshot(project)).toEqual(before);
    expect(baseSha).not.toBe(featureSha);
    expect(await readFile(path.join(project.path, "nota.txt"), "utf8")).toBe("cambio local\n");
    expect(await readFile(path.join(project.path, "pendiente.txt"), "utf8")).toBe("sin seguimiento\n");
  });

  it("rechaza referencias, SHAs y rutas no válidas antes de ejecutar Git", async () => {
    const { project } = await createFixture();
    await expect(compareRefs(project, "-x", "feature")).rejects.toThrow("La referencia indicada no es válida.");
    await expect(compareRefs(project, "a..b", "feature")).rejects.toThrow("La referencia indicada no es válida.");
    await expect(getCommitDetail(project, "--all")).rejects.toThrow("El identificador del commit no es válido.");
    await expect(getFileDiff(project, "../fuera.txt")).rejects.toThrow("La ruta del archivo no es válida.");
    expect(() => assertRef("a b")).toThrow("La referencia indicada no es válida.");
    expect(() => assertSha("zzz")).toThrow("El identificador del commit no es válido.");
  });

  it("valida las referencias antes de intentar acceder al repositorio", async () => {
    const base = await createProject();
    const missing: Project = { ...base, path: path.join(os.tmpdir(), "workbench-repositorio-inexistente") };
    await expect(compareRefs(missing, "-x", "feature")).rejects.toThrow("La referencia indicada no es válida.");
    await expect(compareRefs(missing, "a..b", "feature")).rejects.toThrow("La referencia indicada no es válida.");
  });
});
