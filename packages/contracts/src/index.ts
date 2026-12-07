import { z } from "zod";

export const ProjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  path: z.string().min(1),
  isGitRepository: z.boolean(),
  addedAt: z.string().datetime(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ProjectInputSchema = z.object({
  path: z.string().trim().min(1).max(4096),
  name: z.string().trim().min(1).max(120).optional(),
});

export const FileEntrySchema = z.object({
  name: z.string(),
  path: z.string(),
  kind: z.enum(["directory", "file"]),
  size: z.number().nonnegative().optional(),
});
export type FileEntry = z.infer<typeof FileEntrySchema>;

export const FileContentSchema = z.object({ path: z.string(), content: z.string(), size: z.number() });
export const RequirementSchema = z.object({
  id: z.string(), title: z.string(), status: z.string(), priority: z.string().optional(), path: z.string(), plans: z.array(z.string()),
});
export const RequirementListSchema = z.array(RequirementSchema);
export const DocumentSchema = z.object({ path: z.string(), title: z.string() });
export const ProjectStateIssueSchema = z.object({
  kind: z.enum(["incomplete", "unknown-status", "broken-reference", "contradiction"]),
  message: z.string(),
  path: z.string(),
});
export type ProjectStateIssue = z.infer<typeof ProjectStateIssueSchema>;
export const ProjectTaskStatusSchema = z.enum(["Pendiente", "En curso", "Bloqueada", "Completada"]);
export type ProjectTaskStatus = z.infer<typeof ProjectTaskStatusSchema>;
export const ProjectPlanStatusSchema = z.enum(["Pendiente", "En curso", "Bloqueado", "Listo para revisión", "Completado"]);
export type ProjectPlanStatus = z.infer<typeof ProjectPlanStatusSchema>;
export const ProjectMilestoneStatusSchema = z.enum(["Planificado", "En curso", "Bloqueado", "Completado"]);
export type ProjectMilestoneStatus = z.infer<typeof ProjectMilestoneStatusSchema>;
export const ProjectTaskSchema = z.object({
  title: z.string(),
  status: ProjectTaskStatusSchema.nullable(),
  requirements: z.array(z.string()),
  path: z.string(),
});
export type ProjectTask = z.infer<typeof ProjectTaskSchema>;
export const ProjectPlanSchema = z.object({
  title: z.string(),
  status: ProjectPlanStatusSchema.nullable(),
  path: z.string(),
  tasks: z.array(ProjectTaskSchema),
  issues: z.array(ProjectStateIssueSchema),
});
export type ProjectPlan = z.infer<typeof ProjectPlanSchema>;
export const ProjectMilestoneSchema = z.object({
  title: z.string(),
  objective: z.string().nullable(),
  status: ProjectMilestoneStatusSchema.nullable(),
  path: z.string(),
  requirements: z.array(z.object({ title: z.string(), path: z.string() })),
  plans: z.array(ProjectPlanSchema),
  issues: z.array(ProjectStateIssueSchema),
});
export type ProjectMilestone = z.infer<typeof ProjectMilestoneSchema>;
export const ProjectStateSchema = z.object({
  roadmapPath: z.string().nullable(),
  milestones: z.array(ProjectMilestoneSchema),
  issues: z.array(ProjectStateIssueSchema),
});
export type ProjectState = z.infer<typeof ProjectStateSchema>;
export const ChangedFileSchema = z.object({ path: z.string(), status: z.string() });
export type ChangedFile = z.infer<typeof ChangedFileSchema>;
export const GitStatusSchema = z.object({
  branch: z.string(),
  clean: z.boolean(),
  changedFiles: z.array(ChangedFileSchema),
  diff: z.string(),
});
export const CommitSchema = z.object({
  hash: z.string(),
  author: z.string(),
  date: z.string().datetime({ offset: true }),
  message: z.string(),
});
export type Commit = z.infer<typeof CommitSchema>;
export const CommitLogSchema = z.object({
  commits: z.array(CommitSchema),
  offset: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  hasMore: z.boolean(),
});
export type CommitLog = z.infer<typeof CommitLogSchema>;
export const CommitDetailSchema = CommitSchema.extend({
  files: z.array(ChangedFileSchema),
  diff: z.string(),
});
export type CommitDetail = z.infer<typeof CommitDetailSchema>;
export const BranchSchema = z.object({ name: z.string(), current: z.boolean() });
export type Branch = z.infer<typeof BranchSchema>;
export const BranchListSchema = z.array(BranchSchema);
export const ComparisonSchema = z.object({
  commits: z.array(CommitSchema),
  files: z.array(ChangedFileSchema),
  diff: z.string(),
});
export type Comparison = z.infer<typeof ComparisonSchema>;
export const FileDiffSchema = z.object({
  path: z.string(),
  status: z.string(),
  diff: z.string(),
});
export type FileDiff = z.infer<typeof FileDiffSchema>;

const REF_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,254}$/;
const SHA_PATTERN = /^[0-9a-f]{4,64}$/i;
const WINDOWS_ABSOLUTE_PATTERN = /^[A-Za-z]:[\\/]/;

export function isValidRef(value: string): boolean {
  const parts = value.split("/");
  return (
    REF_PATTERN.test(value) &&
    !value.includes("..") &&
    !value.includes("//") &&
    !value.endsWith("/") &&
    !value.endsWith(".") &&
    !parts.some((part) => part.endsWith(".lock"))
  );
}

export function isValidSha(value: string): boolean {
  return SHA_PATTERN.test(value);
}

export function isValidFilePath(value: string): boolean {
  return (
    value.length > 0 &&
    !value.includes("\0") &&
    !value.startsWith("/") &&
    !WINDOWS_ABSOLUTE_PATTERN.test(value) &&
    !value.split("/").includes("..")
  );
}

export const RefSchema = z.string().refine(isValidRef, "La referencia indicada no es válida.");
export const ShaSchema = z.string().refine(isValidSha, "El identificador del commit no es válido.");
export const FilePathSchema = z.string().refine(isValidFilePath, "La ruta del archivo no es válida.");
export const CommitLogQuerySchema = z.object({
  offset: z.coerce.number().int().nonnegative().default(0),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type CommitLogQuery = z.infer<typeof CommitLogQuerySchema>;
export const ComparisonQuerySchema = z.object({ base: RefSchema, head: RefSchema });
export type ComparisonQuery = z.infer<typeof ComparisonQuerySchema>;
export const FileDiffQuerySchema = z.object({ path: FilePathSchema });
export type FileDiffQuery = z.infer<typeof FileDiffQuerySchema>;
export const CommitParamsSchema = z.object({ sha: ShaSchema });
export type CommitParams = z.infer<typeof CommitParamsSchema>;
export const ErrorSchema = z.object({ error: z.string() });

export const ProjectStoreSchema = z.object({
  version: z.literal(1),
  projects: z.array(ProjectSchema),
  selectedProjectId: z.string().uuid().nullable(),
});
export type ProjectStore = z.infer<typeof ProjectStoreSchema>;
