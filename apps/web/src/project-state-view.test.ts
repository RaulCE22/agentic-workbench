import { describe, expect, it } from "vitest";
import type { ProjectMilestone } from "@agentic-workbench/contracts";
import {
  milestoneVersionLabel,
  parseMilestoneVersion,
  requirementVersionsByPath,
  sortMilestonesByVersion,
} from "./project-state-view";

function milestone(title: string, requirements: Array<{ title: string; path: string }> = []): ProjectMilestone {
  return {
    title,
    objective: null,
    status: "Planificado",
    path: "docs/product/roadmap.md",
    requirements,
    plans: [],
    issues: [],
  };
}

describe("orden de versiones del estado del proyecto", () => {
  it("reconoce versiones con uno o varios componentes numéricos", () => {
    expect(parseMilestoneVersion("V0.10 — Entrega")).toEqual([0, 10]);
    expect(parseMilestoneVersion("v1.2.3 Entrega")).toEqual([1, 2, 3]);
    expect(parseMilestoneVersion("Trabajo futuro")).toBeNull();
    expect(parseMilestoneVersion("Versión 1.0")).toBeNull();
  });

  it("ordena las versiones de más nueva a más antigua", () => {
    const sorted = sortMilestonesByVersion([
      milestone("V0.2 — Dos"),
      milestone("V0.10 — Diez"),
      milestone("V0.9 — Nueve"),
      milestone("V0.1 — Uno"),
    ]);
    expect(sorted.map((item) => item.title)).toEqual([
      "V0.10 — Diez",
      "V0.9 — Nueve",
      "V0.2 — Dos",
      "V0.1 — Uno",
    ]);
  });

  it("compara cada componente de forma numérica", () => {
    const sorted = sortMilestonesByVersion([
      milestone("V1.2.9 — Anterior"),
      milestone("V1.2.10 — Posterior"),
      milestone("V1.3.0 — Mayor"),
    ]);
    expect(sorted.map((item) => item.title)).toEqual([
      "V1.3.0 — Mayor",
      "V1.2.10 — Posterior",
      "V1.2.9 — Anterior",
    ]);
  });

  it("deja los hitos sin versión al final conservando su orden", () => {
    const sorted = sortMilestonesByVersion([
      milestone("Trabajo futuro"),
      milestone("V0.2 — Dos"),
      milestone("Ideas"),
      milestone("V0.1 — Uno"),
    ]);
    expect(sorted.map((item) => item.title)).toEqual([
      "V0.2 — Dos",
      "V0.1 — Uno",
      "Trabajo futuro",
      "Ideas",
    ]);
  });

  it("conserva el orden del roadmap cuando la versión coincide", () => {
    const sorted = sortMilestonesByVersion([
      milestone("V1.0 — Primera"),
      milestone("V1.0 — Segunda"),
    ]);
    expect(sorted.map((item) => item.title)).toEqual(["V1.0 — Primera", "V1.0 — Segunda"]);
  });

  it("extrae una etiqueta corta de versión y conserva el título si no la tiene", () => {
    expect(milestoneVersionLabel("V0.10 — Diez")).toBe("V0.10");
    expect(milestoneVersionLabel("v1.2.3 Entrega")).toBe("V1.2.3");
    expect(milestoneVersionLabel("Trabajo futuro")).toBe("Trabajo futuro");
  });

  it("relaciona cada requisito con sus versiones distintas y ordenadas", () => {
    const requirement = { title: "REQ-001: Ejemplo", path: "docs/requirements/REQ-001-sample.md" };
    const versions = requirementVersionsByPath([
      milestone("V0.1 — Uno", [requirement]),
      milestone("V0.3 — Tres", [requirement]),
      milestone("V0.2 — Dos", [requirement]),
      milestone("V0.3 — Tres", [requirement]),
    ]);
    expect(versions.get(requirement.path)?.map((version) => version.label)).toEqual(["V0.3", "V0.2", "V0.1"]);
  });
});
