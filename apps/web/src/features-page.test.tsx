// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectStateSchema, RequirementListSchema, type Project } from "@agentic-workbench/contracts";
import { FeaturesPage } from "./App";

const api = vi.hoisted(() => ({
  features: vi.fn(),
  state: vi.fn(),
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

async function render(element: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(<QueryClientProvider client={client}>{element}</QueryClientProvider>));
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

function featureRow(id: string) {
  return [...(container?.querySelectorAll<HTMLElement>(".feature-row") ?? [])]
    .find((row) => row.querySelector(".feature-id")?.textContent === id);
}

const project: Project = {
  id: "7352b6aa-1234-4c23-b2f1-123456789abc",
  name: "demo",
  path: "/tmp/demo",
  isGitRepository: false,
  addedAt: "2026-12-03T10:00:00Z",
};

const requirement = {
  id: "REQ-001",
  title: "Espacio de trabajo local",
  status: "Aprobado",
  priority: "Alta",
  path: "docs/requirements/REQ-001-local.md",
  plans: [
    "docs/plans/completed/v0-1-project-workspace/plan.md",
    "docs/plans/completed/v0-1-project-workspace/progress.md",
  ],
};

function milestone(title: string, requirementPath: string) {
  return {
    title,
    objective: null,
    status: "Completado" as const,
    path: "docs/product/roadmap.md",
    issues: [],
    requirements: [{ title: "REQ-001: Espacio de trabajo local", path: requirementPath }],
    plans: [],
  };
}

describe("catálogo de requisitos", () => {
  it("muestra la versión del roadmap y no los backlinks de planes", async () => {
    api.features.mockResolvedValue(RequirementListSchema.parse([requirement]));
    api.state.mockResolvedValue(ProjectStateSchema.parse({
      roadmapPath: "docs/product/roadmap.md",
      issues: [],
      milestones: [milestone("V0.1 — Project Workspace", requirement.path)],
    }));
    const onOpen = vi.fn();
    await render(<FeaturesPage project={project} onOpen={onOpen} />);

    await waitFor(() => expect(featureRow("REQ-001")?.querySelector(".version-link")?.textContent).toBe("V0.1"));
    const row = featureRow("REQ-001");
    expect(row?.textContent).toContain("Alta");
    expect(row?.textContent).toContain("Aprobado");
    expect(row?.querySelector(".plan-link")).toBeNull();
    expect(row?.textContent).not.toContain("Plan ↗");

    await act(async () => row?.querySelector<HTMLButtonElement>(".version-link")?.click());
    expect(onOpen).toHaveBeenCalledWith("docs/product/roadmap.md");

    await act(async () => row?.querySelector<HTMLButtonElement>(".feature-open")?.click());
    expect(onOpen).toHaveBeenCalledWith("docs/requirements/REQ-001-local.md");
  });

  it("muestra todas las versiones distintas de más nueva a más antigua", async () => {
    api.features.mockResolvedValue(RequirementListSchema.parse([requirement]));
    api.state.mockResolvedValue(ProjectStateSchema.parse({
      roadmapPath: "docs/product/roadmap.md",
      issues: [],
      milestones: [
        milestone("V0.1 — Project Workspace", requirement.path),
        milestone("V0.3 — Estándares", requirement.path),
      ],
    }));
    await render(<FeaturesPage project={project} onOpen={() => undefined} />);

    await waitFor(() => expect(featureRow("REQ-001")?.querySelectorAll(".version-link")).toHaveLength(2));
    const labels = [...(featureRow("REQ-001")?.querySelectorAll(".version-link") ?? [])].map((version) => version.textContent);
    expect(labels).toEqual(["V0.3", "V0.1"]);
  });

  it("señala los requisitos que el roadmap no declara en ninguna versión", async () => {
    api.features.mockResolvedValue(RequirementListSchema.parse([{ ...requirement, id: "REQ-099", path: "docs/requirements/REQ-099-sin-version.md" }]));
    api.state.mockResolvedValue(ProjectStateSchema.parse({ roadmapPath: "docs/product/roadmap.md", issues: [], milestones: [] }));
    await render(<FeaturesPage project={project} onOpen={() => undefined} />);

    await waitFor(() => expect(featureRow("REQ-099")?.textContent).toContain("Sin versión"));
  });
});
