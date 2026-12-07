// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BranchListSchema,
  CommitDetailSchema,
  CommitLogSchema,
  ComparisonSchema,
  FileDiffSchema,
  GitStatusSchema,
  type Project,
} from "@agentic-workbench/contracts";
import { CommitDetailView, ComparisonResult, GitPage } from "./App";

const api = vi.hoisted(() => ({
  git: vi.fn(),
  fileDiff: vi.fn(),
  commits: vi.fn(),
  commit: vi.fn(),
  branches: vi.fn(),
  compare: vi.fn(),
}));
vi.mock("./api", () => ({ api }));

let root: Root | undefined;
let container: HTMLDivElement | undefined;
let client: QueryClient;
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  client.clear();
  root = undefined;
  container = undefined;
  vi.clearAllMocks();
});

async function render(element: ReactNode, wrapped = false) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(wrapped ? <QueryClientProvider client={client}>{element}</QueryClientProvider> : element));
}

async function waitFor(assertion: () => void) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      assertion();
      return;
    } catch {
      await act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
    }
  }
  assertion();
}

function findButton(text: string) {
  return [...(container?.querySelectorAll("button") ?? [])].find((button) => button.textContent === text);
}

const project: Project = {
  id: "7352b6aa-1234-4c23-b2f1-123456789abc",
  name: "demo",
  path: "/tmp/demo",
  isGitRepository: true,
  addedAt: "2026-11-28T10:00:00Z",
};
const commit = {
  hash: "a".repeat(40),
  author: "Ada Lovelace",
  date: "2026-11-28T10:00:00Z",
  message: "commit inicial",
};

function diffFor(path: string, before: string, after: string) {
  return [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    "@@ -1 +1 @@",
    `-${before}`,
    `+${after}`,
  ].join("\n");
}

describe("subvistas de Git", () => {
  it("muestra los archivos y el diff de un commit", async () => {
    const detail = CommitDetailSchema.parse({
      ...commit,
      files: [{ path: "src/ejemplo.ts", status: "M" }],
      diff: diffFor("src/ejemplo.ts", "viejo", "contenido nuevo"),
    });
    await render(<CommitDetailView detail={detail} />);
    expect(container?.textContent).toContain("commit inicial");
    expect(container?.textContent).toContain("src/ejemplo.ts");
    expect(container?.textContent).toContain("contenido nuevo");
    expect(container?.querySelectorAll(".diff-cell.add").length).toBeGreaterThan(0);
  });

  it("muestra commits, archivos y diff de una comparación", async () => {
    const comparison = ComparisonSchema.parse({
      commits: [{ ...commit, message: "commit de la rama" }],
      files: [{ path: "docs/nuevo.md", status: "A" }],
      diff: diffFor("docs/nuevo.md", "viejo", "nuevo documento"),
    });
    await render(<ComparisonResult comparison={comparison} />);
    expect(container?.textContent).toContain("commit de la rama");
    expect(container?.textContent).toContain("docs/nuevo.md");
    expect(container?.textContent).toContain("nuevo documento");
    expect(container?.textContent).toContain("1 commits y 1 archivos");
  });

  it("recorre estado, historial y comparación con la API simulada", async () => {
    api.git.mockResolvedValue(GitStatusSchema.parse({
      branch: "main",
      clean: false,
      changedFiles: [{ path: "app.txt", status: "M" }],
      diff: diffFor("app.txt", "uno", "dos"),
    }));
    api.fileDiff.mockResolvedValue(FileDiffSchema.parse({ path: "app.txt", status: "M", diff: diffFor("app.txt", "uno", "linea individual") }));
    api.commits.mockResolvedValue(CommitLogSchema.parse({ commits: [commit], offset: 0, limit: 50, hasMore: false }));
    api.commit.mockResolvedValue(CommitDetailSchema.parse({
      ...commit,
      files: [{ path: "app.txt", status: "M" }],
      diff: diffFor("app.txt", "uno", "detalle del commit"),
    }));
    api.branches.mockResolvedValue(BranchListSchema.parse([
      { name: "feature", current: false },
      { name: "main", current: true },
    ]));
    api.compare.mockResolvedValue(ComparisonSchema.parse({
      commits: [{ ...commit, message: "commit de feature" }],
      files: [{ path: "nuevo.txt", status: "A" }],
      diff: diffFor("nuevo.txt", "viejo", "comparacion"),
    }));

    await render(<GitPage project={project} />, true);
    await waitFor(() => expect(container?.textContent).toContain("main"));
    expect(container?.textContent).toContain("app.txt");

    const fileButton = findButton("Mapp.txt");
    await act(async () => fileButton?.click());
    await waitFor(() => expect(container?.textContent).toContain("linea individual"));
    expect(container?.querySelectorAll(".diff-cell.add").length).toBeGreaterThan(0);

    const historyTab = findButton("Historial");
    await act(async () => historyTab?.click());
    await waitFor(() => expect(container?.textContent).toContain("commit inicial"));
    const commitButton = container?.querySelector<HTMLButtonElement>(".commit-row");
    await act(async () => commitButton?.click());
    await waitFor(() => expect(container?.textContent).toContain("detalle del commit"));

    const branchesTab = findButton("Ramas y comparación");
    await act(async () => branchesTab?.click());
    await waitFor(() => expect(container?.textContent).toContain("feature"));
    await waitFor(() => expect(findButton("Comparar")?.disabled).toBe(false));
    const compareButton = findButton("Comparar");
    await act(async () => compareButton?.click());
    await waitFor(() => expect(container?.textContent).toContain("comparacion"));
  });

  it("conserva la ruta completa de los archivos modificados en un contenedor desplazable", async () => {
    const longPath = "src/features/very-long-module/components/nested-directory/another-level/component-with-a-long-name.tsx";
    api.git.mockResolvedValue(GitStatusSchema.parse({
      branch: "main",
      clean: false,
      changedFiles: [{ path: longPath, status: "M" }],
      diff: "",
    }));

    await render(<GitPage project={project} />, true);
    await waitFor(() => expect(container?.querySelector(".changed-file-list .changed-file")).not.toBeNull());
    const fileButton = container?.querySelector<HTMLButtonElement>(".changed-file-list .changed-file");
    expect(fileButton?.title).toBe(longPath);
    expect(fileButton?.textContent).toContain(longPath);
  });
});
