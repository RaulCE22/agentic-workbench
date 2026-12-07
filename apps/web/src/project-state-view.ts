import type { ProjectMilestone } from "@agentic-workbench/contracts";

const VERSION_PATTERN = /^\s*[Vv](\d+(?:\.\d+)*)\b/;

export function parseMilestoneVersion(title: string): number[] | null {
  const match = VERSION_PATTERN.exec(title);
  if (!match) return null;
  return match[1]!.split(".").map(Number);
}

export type RequirementVersion = { title: string; label: string; path: string };

export function milestoneVersionLabel(title: string): string {
  const match = /^\s*([Vv]\d+(?:\.\d+)*)\b/.exec(title);
  return match ? match[1]!.toUpperCase() : title;
}

export function requirementVersionsByPath(milestones: readonly ProjectMilestone[]): Map<string, RequirementVersion[]> {
  const versions = new Map<string, RequirementVersion[]>();
  for (const milestone of sortMilestonesByVersion(milestones)) {
    const version = { title: milestone.title, label: milestoneVersionLabel(milestone.title), path: milestone.path };
    for (const requirement of milestone.requirements) {
      const entries = versions.get(requirement.path) ?? [];
      if (!entries.some((entry) => entry.title === version.title && entry.path === version.path)) {
        entries.push(version);
      }
      versions.set(requirement.path, entries);
    }
  }
  return versions;
}

export function sortMilestonesByVersion(milestones: readonly ProjectMilestone[]): ProjectMilestone[] {
  return milestones
    .map((milestone, index) => ({ milestone, index, version: parseMilestoneVersion(milestone.title) }))
    .sort((left, right) => {
      if (left.version && right.version) {
        return compareVersionParts(right.version, left.version) || left.index - right.index;
      }
      if (left.version) return -1;
      if (right.version) return 1;
      return left.index - right.index;
    })
    .map((entry) => entry.milestone);
}

function compareVersionParts(left: number[], right: number[]): number {
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
