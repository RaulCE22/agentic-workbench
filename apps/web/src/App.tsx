import { useEffect, useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import type { CommitDetail, Comparison, Project, ProjectState } from "@agentic-workbench/contracts";
import { api } from "./api";
import { DiffView } from "./DiffView";
import { MarkdownView } from "./MarkdownView";
import { sortMilestonesByVersion, requirementVersionsByPath } from "./project-state-view";

type Section = "overview" | "files" | "documentation" | "features" | "state" | "git";
const sections: Array<{ id: Section; label: string; icon: string }> = [
  { id: "overview", label: "Resumen", icon: "◫" },
  { id: "files", label: "Archivos", icon: "⌘" },
  { id: "documentation", label: "Documentación", icon: "▤" },
  { id: "features", label: "Requisitos", icon: "◇" },
  { id: "state", label: "Estado del proyecto", icon: "◷" },
  { id: "git", label: "Git", icon: "⑂" },
];

export function App() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { section: routeSection } = useParams();
  const section: Section = sections.some((item) => item.id === routeSection) ? routeSection as Section : "overview";
  const setSection = (next: Section) => navigate(next === "overview" ? "/" : `/${next}`);
  const [notice, setNotice] = useState("");
  const [folderPath, setFolderPath] = useState("");
  const [documentPath, setDocumentPath] = useState("");
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: api.projects });
  const store = projectsQuery.data;
  const project = store?.projects.find((item) => item.id === store.selectedProjectId);
  const addProject = useMutation({
    mutationFn: api.addProject,
    onSuccess: async () => { setFolderPath(""); await client.invalidateQueries({ queryKey: ["projects"] }); setNotice("Proyecto registrado correctamente."); },
    onError: (error: Error) => setNotice(error.message),
  });
  const selectProject = useMutation({
    mutationFn: api.selectProject,
    onSuccess: async () => { setFolderPath(""); setDocumentPath(""); await client.invalidateQueries({ queryKey: ["projects"] }); },
    onError: (error: Error) => setNotice(error.message),
  });
  const removeProject = useMutation({
    mutationFn: api.removeProject,
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["projects"] }); setNotice("Se retiró el registro; la carpeta no se modificó."); },
    onError: (error: Error) => setNotice(error.message),
  });

  const errors = [projectsQuery.error, addProject.error, selectProject.error, removeProject.error];
  const visibleError = notice || errors.find(Boolean)?.message || "";

  return (
    <div className="workbench-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); setSection("overview"); }}>
          <span className="brand-mark">w<span>.</span></span>
          <span className="brand-copy"><b>workbench</b><small>LOCAL PROJECT STUDIO</small></span>
        </a>
        <div className="sidebar-label">ESPACIO DE TRABAJO</div>
        <nav className="main-nav" aria-label="Secciones del proyecto">
          {sections.map((item) => <button className={`nav-item ${section === item.id ? "active" : ""}`} key={item.id} onClick={() => setSection(item.id)}>
            <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
            {section === item.id && <span className="nav-active-mark" />}
          </button>)}
        </nav>
        <div className="project-list-heading"><span>PROYECTOS</span><span className="count-pill">{store?.projects.length ?? 0}</span></div>
        <div className="projects-list">
          {store?.projects.map((item) => <button key={item.id} className={`project-row ${project?.id === item.id ? "selected" : ""}`} onClick={() => selectProject.mutate(item.id)} title={item.path}>
            <span className="project-dot" /> <span className="project-row-name">{item.name}</span>{item.isGitRepository && <span className="git-mini">git</span>}
          </button>)}
          {!store?.projects.length && !projectsQuery.isLoading && <p className="sidebar-empty">Aún no hay proyectos</p>}
        </div>
        <form className="add-project" onSubmit={(event) => { event.preventDefault(); if (folderPath.trim()) addProject.mutate(folderPath.trim()); }}>
          <label htmlFor="folder-path">Registrar carpeta local</label>
          <input id="folder-path" value={folderPath} onChange={(event) => setFolderPath(event.target.value)} placeholder="/Users/tu/proyecto" />
          <button className="add-button" type="submit" disabled={!folderPath.trim() || addProject.isPending}>
            <span>＋</span>{addProject.isPending ? "Registrando…" : "Añadir proyecto"}
          </button>
        </form>
        <div className="sidebar-footer"><span className="online-dot" /> Solo en este equipo <span className="version-label">V0.1</span></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workbench</span><span className="crumb-separator">/</span><b>{project?.name ?? "Sin proyecto"}</b></div>
          <div className="topbar-right"><span className="local-badge"><span /> LOCAL</span><span className="avatar">R</span></div>
        </header>
        {visibleError && <div className="notice" role="status"><span>{visibleError}</span><button onClick={() => { setNotice(""); addProject.reset(); selectProject.reset(); removeProject.reset(); }}>×</button></div>}
        {!project ? <EmptyState onAdd={() => document.getElementById("folder-path")?.focus()} /> : <>
          <div className="page-heading">
            <div><div className="eyebrow">{section === "overview" ? "TU ESPACIO LOCAL" : project.name}</div><h1>{sections.find((item) => item.id === section)?.label}</h1></div>
            <div className="heading-actions">
              <span className="read-only"><span>◉</span> Solo lectura</span>
              <button className="icon-button" title="Actualizar" onClick={() => void client.invalidateQueries()} aria-label="Actualizar">↻</button>
              <button className="more-button" title="Retirar proyecto" onClick={() => {
                if (window.confirm(`¿Retirar “${project.name}” de Workbench? Sus archivos permanecerán intactos.`)) removeProject.mutate(project.id);
              }}>•••</button>
            </div>
          </div>
          {section === "overview" && <Overview project={project} onSection={setSection} />}
          {section === "files" && <FilesPage project={project} />}
          {section === "documentation" && <DocumentationPage project={project} initialPath={documentPath} onPath={setDocumentPath} />}
          {section === "features" && <FeaturesPage project={project} onOpen={(path) => { setDocumentPath(path); setSection("documentation"); }} />}
          {section === "state" && <ProjectStatePage project={project} onOpen={(path) => { setDocumentPath(path); setSection("documentation"); }} />}
          {section === "git" && <GitPage key={project.id} project={project} />}
        </>}
      </main>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return <div className="empty-workspace"><div className="empty-illustration"><div className="empty-orbit orbit-one"/><div className="empty-orbit orbit-two"/><div className="empty-folder"><span>⌂</span></div><i className="spark spark-a">✳</i><i className="spark spark-b">✦</i></div><div className="eyebrow">EMPIEZA EN LOCAL</div><h1>Tu proyecto,<br />en un solo espacio.</h1><p>Registra una carpeta de tu equipo para explorar sus archivos, documentación, requisitos y estado de Git.</p><button className="primary-button" onClick={onAdd}>＋ Registrar un proyecto</button><small>Los archivos permanecen en su ubicación original.</small></div>;
}

function Overview({ project, onSection }: { project: Project; onSection: (section: Section) => void }) {
  const tree = useQuery({ queryKey: ["tree", project.id, "."], queryFn: () => api.tree(project.id, ".") });
  const git = useQuery({ queryKey: ["git", project.id], queryFn: () => api.git(project.id), enabled: project.isGitRepository });
  const documents = useQuery({ queryKey: ["documents", project.id], queryFn: () => api.documents(project.id) });
  const folders = tree.data?.filter((entry) => entry.kind === "directory").length ?? 0;
  const files = tree.data?.filter((entry) => entry.kind === "file").length ?? 0;
  return <div className="page-content overview-page">
    <section className="welcome-card"><div><div className="welcome-kicker"><span className="sparkle">✦</span> ESPACIO LOCAL</div><h2>{project.name}</h2><p>{project.path}</p><div className="welcome-tags"><span><i className="status-dot"/> Registrado</span>{project.isGitRepository && <span>⌘ Repositorio Git</span>}<span>⌑ Solo lectura</span></div></div><div className="welcome-glyph">{project.name.slice(0, 1).toUpperCase()}</div><div className="welcome-grid"/></section>
    <div className="metric-grid">
      <Metric label="ARCHIVOS EN RAÍZ" value={tree.isLoading ? "—" : files} note="Elementos visibles" icon="▤" tone="blue" />
      <Metric label="CARPETAS" value={tree.isLoading ? "—" : folders} note="Directorios del proyecto" icon="▰" tone="purple" />
      <Metric label="DOCUMENTOS" value={documents.data?.length ?? "—"} note="Markdown detectados" icon="◈" tone="green" />
      <Metric label="ESTADO GIT" value={!project.isGitRepository ? "—" : git.isLoading ? "…" : git.data?.clean ? "Limpio" : `${git.data?.changedFiles.length ?? 0} cambios`} note={git.data?.branch ?? (project.isGitRepository ? "Repositorio" : "Sin repositorio")} icon="⑂" tone="orange" />
    </div>
    <div className="overview-columns"><section className="panel recent-panel"><PanelHeading title="ACCESO RÁPIDO" link="Explorar" onClick={() => onSection("files")} /><button className="quick-link" onClick={() => onSection("files")}><span className="quick-icon folder-icon">▰</span><span><b>Explorar archivos</b><small>Navega por la estructura del proyecto</small></span><span className="arrow">↗</span></button><button className="quick-link" onClick={() => onSection("documentation")}><span className="quick-icon doc-icon">▤</span><span><b>Leer documentación</b><small>{documents.data?.length ?? 0} documentos Markdown encontrados</small></span><span className="arrow">↗</span></button><button className="quick-link" onClick={() => onSection("features")}><span className="quick-icon feature-icon">◇</span><span><b>Ver requisitos</b><small>Consulta el catálogo de funcionalidades</small></span><span className="arrow">↗</span></button></section>
      <section className="panel safety-panel"><PanelHeading title="ESTE PROYECTO ESTÁ SEGURO" /><div className="safety-mark">✓</div><p>Workbench solo puede leer la carpeta que registraste. No modifica tus archivos ni realiza cambios en Git.</p><div className="safety-meta"><span>⌾</span> Acceso local y explícito</div></section></div>
  </div>;
}

function Metric({ label, value, note, icon, tone }: { label: string; value: string | number; note: string; icon: string; tone: string }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}>{icon}</span></div><strong>{value}</strong><small>{note}</small></div>;
}

function PanelHeading({ title, link, onClick }: { title: string; link?: string; onClick?: () => void }) {
  return <div className="panel-heading"><span>{title}</span>{link && <button onClick={onClick}>{link} <i>↗</i></button>}</div>;
}

function FilesPage({ project }: { project: Project }) {
  const [activeFile, setActiveFile] = useState("");
  return <div className="page-content split-browser"><section className="panel file-tree-panel"><PanelHeading title="ARCHIVOS DEL PROYECTO" /><div className="tree-root"><span className="tree-root-icon">▰</span><b>{project.name}</b></div><TreeDirectory project={project} path="." name={project.name} depth={0} onFile={setActiveFile} /></section>
    <section className="panel file-view-panel">{activeFile ? <FilePreview project={project} filePath={activeFile} /> : <div className="file-placeholder"><div>⌘</div><b>Selecciona un archivo</b><p>El contenido aparecerá aquí en modo de solo lectura.</p></div>}</section></div>;
}

function TreeDirectory({ project, path, name, depth, onFile }: { project: Project; path: string; name: string; depth: number; onFile: (path: string) => void }) {
  const [open, setOpen] = useState(depth === 0);
  const query = useQuery({ queryKey: ["tree", project.id, path], queryFn: () => api.tree(project.id, path), enabled: open });
  return <div className="tree-branch"><button className={`tree-node directory-node ${open ? "open" : ""}`} style={{ paddingLeft: `${12 + depth * 15}px` }} onClick={() => setOpen(!open)}><span className="chevron">{open ? "⌄" : "›"}</span><span className="folder-symbol">▰</span><span>{name}</span></button>
    {open && <div>{query.data?.map((entry) => entry.kind === "directory" ? <TreeDirectory key={entry.path} project={project} path={entry.path} name={entry.name} depth={depth + 1} onFile={onFile} /> : <button key={entry.path} className="tree-node file-node" style={{ paddingLeft: `${30 + depth * 15}px` }} onClick={() => onFile(entry.path)}><span className="file-symbol">{fileGlyph(entry.name)}</span><span>{entry.name}</span></button>)}{query.error && <small className="tree-error">{(query.error as Error).message}</small>}</div>}
  </div>;
}

function FilePreview({ project, filePath }: { project: Project; filePath: string }) {
  const query = useQuery({ queryKey: ["file", project.id, filePath], queryFn: () => api.file(project.id, filePath) });
  const markdown = filePath.toLowerCase().endsWith(".md");
  return <><div className="file-preview-heading"><div><span className="file-symbol">{fileGlyph(filePath)}</span><b>{filePath}</b></div><span>{query.data ? formatBytes(query.data.size) : ""}</span></div>{query.isLoading ? <div className="loading-state">Leyendo archivo…</div> : query.error ? <div className="inline-error">{(query.error as Error).message}</div> : query.data && (markdown ? <div className="file-markdown"><MarkdownView content={query.data.content} currentPath={filePath} onNavigate={() => undefined} /></div> : <pre className="code-content"><code>{query.data.content}</code></pre>)}</>;
}

function DocumentationPage({ project, initialPath, onPath }: { project: Project; initialPath: string; onPath: (path: string) => void }) {
  const [search, setSearch] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set(["docs", "docs/plans"]));
  const documents = useQuery({ queryKey: ["documents", project.id], queryFn: () => api.documents(project.id) });
  const selectedPath = initialPath || documents.data?.[0]?.path || "";
  const file = useQuery({ queryKey: ["file", project.id, selectedPath], queryFn: () => api.file(project.id, selectedPath), enabled: !!selectedPath });
  const query = search.trim();
  const tree = buildDocumentationTree(documents.data ?? [], query);
  const toggleFolder = (path: string) => setExpandedFolders((current) => {
    const next = new Set(current);
    if (next.has(path)) next.delete(path); else next.add(path);
    return next;
  });
  return <div className="page-content split-browser docs-browser">
    <section className="panel docs-list-panel">
      <PanelHeading title="DOCUMENTACIÓN" />
      <p className="subtle-copy">Markdown dentro de docs/</p>
      <label className="docs-search"><span aria-hidden="true">⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por título o ruta" aria-label="Buscar documentación por título o ruta" /></label>
      <div className="docs-tree" aria-label="Documentos por carpeta">
        {documents.isLoading && <div className="empty-inline">Cargando documentos…</div>}
        {documents.error && <div className="inline-error">{(documents.error as Error).message}</div>}
        {!documents.isLoading && !documents.error && documents.data?.length === 0 && <div className="empty-inline">No se encontraron documentos Markdown.</div>}
        {!documents.isLoading && !documents.error && query && tree.length === 0 && <div className="empty-inline">No hay documentos que coincidan con «{query}».</div>}
        {tree.map((folder) => <DocumentationFolder key={folder.path} folder={folder} depth={0} selectedPath={selectedPath} expandedFolders={expandedFolders} searching={!!query} onToggle={toggleFolder} onSelect={onPath} />)}
      </div>
    </section>
    <section className="panel doc-content-panel">{file.data ? <><div className="file-preview-heading"><div><span className="doc-item-icon">▤</span><b>{file.data.path}</b></div><span>MARKDOWN</span></div><div className="markdown-scroll"><MarkdownView content={file.data.content} currentPath={selectedPath} onNavigate={onPath} /></div></> : file.isLoading ? <div className="loading-state">Cargando documento…</div> : file.error ? <div className="inline-error">{(file.error as Error).message}</div> : <div className="file-placeholder"><div>▤</div><b>Elige un documento</b></div>}</section>
  </div>;
}

type DocumentationItem = { path: string; title: string };
type DocumentationFolderNode = { path: string; name: string; folders: DocumentationFolderNode[]; documents: DocumentationItem[] };

function buildDocumentationTree(documents: DocumentationItem[], search: string): DocumentationFolderNode[] {
  const roots: DocumentationFolderNode[] = [];
  for (const rootName of ["docs"]) {
    const root: DocumentationFolderNode = { path: rootName, name: rootName, folders: [], documents: [] };
    for (const document of documents) {
      if (!document.path.startsWith(`${rootName}/`)) continue;
      if (search && !`${document.title} ${document.path}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())) continue;
      const segments = document.path.split("/").filter(Boolean);
      let folder = root;
      for (const segment of segments.slice(1, -1)) {
        const folderPath = `${folder.path}/${segment}`;
        let child = folder.folders.find((item) => item.path === folderPath);
        if (!child) {
          child = { path: folderPath, name: segment, folders: [], documents: [] };
          folder.folders.push(child);
        }
        folder = child;
      }
      folder.documents.push(document);
    }
    if (root.documents.length || root.folders.length) roots.push(root);
  }
  return roots;
}

function DocumentationFolder({ folder, depth, selectedPath, expandedFolders, searching, onToggle, onSelect }: {
  folder: DocumentationFolderNode;
  depth: number;
  selectedPath: string;
  expandedFolders: Set<string>;
  searching: boolean;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
}) {
  const open = searching || expandedFolders.has(folder.path);
  return <div className="docs-tree-branch">
    <button className={`tree-node directory-node ${open ? "open" : ""}`} style={{ paddingLeft: `${12 + depth * 15}px` }} aria-expanded={open} onClick={() => onToggle(folder.path)}><span className="chevron" aria-hidden="true">{open ? "⌄" : "›"}</span><span className="folder-symbol" aria-hidden="true">▰</span><span>{folder.name}</span></button>
    {open && <div>
      {folder.folders.map((child) => <DocumentationFolder key={child.path} folder={child} depth={depth + 1} selectedPath={selectedPath} expandedFolders={expandedFolders} searching={searching} onToggle={onToggle} onSelect={onSelect} />)}
      {folder.documents.map((document) => <button key={document.path} className={`tree-node file-node ${selectedPath === document.path ? "selected" : ""}`} style={{ paddingLeft: `${30 + depth * 15}px` }} title={document.path} onClick={() => onSelect(document.path)}><span className="file-symbol" aria-hidden="true">M</span><span>{document.title}</span></button>)}
    </div>}
  </div>;
}

export function FeaturesPage({ project, onOpen }: { project: Project; onOpen: (path: string) => void }) {
  const features = useQuery({ queryKey: ["features", project.id], queryFn: () => api.features(project.id) });
  const state = useQuery({ queryKey: ["state", project.id], queryFn: () => api.state(project.id) });
  const versionsByRequirement = requirementVersionsByPath(state.data?.milestones ?? []);
  return <div className="page-content feature-page"><div className="section-intro"><p>Catálogo de requisitos documentados en el proyecto.</p><span>{features.data?.length ?? 0} requisitos</span></div><section className="panel feature-list">{features.data?.map((feature) => {
    const versions = versionsByRequirement.get(feature.path) ?? [];
    return <div className="feature-row" key={feature.id}><button className="feature-open" onClick={() => onOpen(feature.path)}><span className="feature-id">{feature.id}</span><span className="feature-title"><b>{feature.title}</b><small>{feature.path}</small></span></button><span className="feature-versions">{versions.map((version) => <button className="version-link" key={`${version.path}-${version.title}`} title={version.title} onClick={() => onOpen(version.path)}>{version.label}</button>)}{versions.length === 0 && !state.isLoading && <span className="version-empty">Sin versión</span>}</span>{feature.priority && <span className="priority-chip">{feature.priority}</span>}<span className="status-chip">{feature.status}</span><span className="arrow">↗</span></div>;
  })}{features.data?.length === 0 && <div className="empty-inline">No se encontraron archivos REQ-### dentro de docs/requirements.</div>}</section></div>;
}

function ProjectStatePage({ project, onOpen }: { project: Project; onOpen: (path: string) => void }) {
  const client = useQueryClient();
  const state = useQuery({ queryKey: ["state", project.id], queryFn: () => api.state(project.id) });
  return <ProjectStateSummary state={state.data} loading={state.isLoading} error={state.error instanceof Error ? state.error : null} onRefresh={() => void client.invalidateQueries({ queryKey: ["state", project.id] })} onOpen={onOpen} />;
}

export function ProjectStateSummary({ state, loading, error, onRefresh, onOpen }: {
  state: ProjectState | undefined;
  loading: boolean;
  error: Error | null;
  onRefresh: () => void;
  onOpen: (path: string) => void;
}) {
  const milestones = sortMilestonesByVersion(state?.milestones ?? []);
  return <div className="page-content project-state-page">
    <div className="section-intro"><p>Resumen derivado del roadmap y los planes del repositorio.</p><button className="text-action" onClick={onRefresh}>Actualizar estado ↻</button></div>
    {error && <div className="inline-error" role="alert">{error.message}</div>}
    {loading && <div className="panel empty-inline">Leyendo roadmap y planes…</div>}
    {state?.issues.map((issue, index) => <StateIssue key={`${issue.path}-${index}`} issue={issue} onOpen={onOpen} />)}
    {!loading && state?.milestones.length === 0 && <div className="panel empty-inline">No se encontraron hitos reconocibles en el roadmap.</div>}
    {milestones.map((milestone, index) => <ProjectVersionCard key={`${milestone.path}-${milestone.title}-${index}`} milestone={milestone} defaultOpen={index === 0} onOpen={onOpen} />)}
  </div>;
}

function ProjectVersionCard({ milestone, defaultOpen, onOpen }: {
  milestone: ProjectState["milestones"][number];
  defaultOpen: boolean;
  onOpen: (path: string) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return <section className={`panel milestone-card ${open ? "open" : "collapsed"}`}>
    <h2 className="milestone-title">
      <button type="button" className="milestone-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((value) => !value)}>
        <span className="milestone-toggle-copy"><span className="eyebrow">VERSIÓN</span><span className="milestone-name">{milestone.title}</span></span>
        <span className={`state-chip ${statusTone(milestone.status)}`}>{milestone.status ?? "Incompleto"}</span>
        <span className="milestone-chevron" aria-hidden="true">{open ? "⌃" : "⌄"}</span>
      </button>
    </h2>
    <div className="milestone-body" id={bodyId} hidden={!open}>
      {milestone.objective && <p className="milestone-objective">{milestone.objective}</p>}
      {milestone.issues.map((issue, issueIndex) => <StateIssue key={`${issue.path}-${issueIndex}`} issue={issue} onOpen={onOpen} />)}
      <div className="state-links"><button onClick={() => onOpen(milestone.path)}>Abrir roadmap ↗</button>{milestone.requirements.map((requirement) => <button key={requirement.path} onClick={() => onOpen(requirement.path)}>{requirement.title} ↗</button>)}</div>
      <div className="state-plans">{milestone.plans.map((plan) => <article className="state-plan" key={plan.path}>
        <div className="state-plan-heading"><button className="state-source-link" onClick={() => onOpen(plan.path)}>{plan.title} ↗</button><span className={`state-chip ${statusTone(plan.status)}`}>{plan.status ?? "Incompleto"}</span></div>
        {plan.issues.map((issue, issueIndex) => <StateIssue key={`${issue.path}-${issueIndex}`} issue={issue} onOpen={onOpen} />)}
        {plan.tasks.length > 0 && <ul className="state-task-list">{plan.tasks.map((task, taskIndex) => <li key={`${task.title}-${taskIndex}`}><span className={`state-chip ${statusTone(task.status)}`}>{task.status ?? "Sin estado"}</span><span className="state-task-title">{task.title}</span>{task.requirements.map((requirement) => <span className="state-task-requirement" key={requirement}>{requirement}</span>)}<button className="state-task-source" aria-label={`Abrir fuente de ${task.title}`} onClick={() => onOpen(task.path)}>↗</button></li>)}</ul>}
      </article>)}</div>
    </div>
  </section>;
}

function StateIssue({ issue, onOpen }: { issue: ProjectState["issues"][number]; onOpen: (path: string) => void }) {
  return <div className={`state-issue ${issue.kind}`} role="status"><span aria-hidden="true">{issue.kind === "contradiction" ? "⚠" : "ⓘ"}</span><span>{issue.message}</span><button onClick={() => onOpen(issue.path)}>Fuente ↗</button></div>;
}

function statusTone(status: string | null) {
  if (status === "Completada" || status === "Completado") return "complete";
  if (status === "En curso" || status === "Listo para revisión") return "active";
  if (status === "Bloqueada" || status === "Bloqueado") return "blocked";
  return "planned";
}

type GitView = "status" | "history" | "branches";
const GIT_PAGE_SIZE = 50;

export function GitPage({ project }: { project: Project }) {
  const [view, setView] = useState<GitView>("status");
  if (!project.isGitRepository) return <div className="page-content"><div className="panel git-empty"><span>⑂</span><h2>Este proyecto no usa Git</h2><p>Workbench solo muestra el estado de repositorios Git existentes.</p></div></div>;
  const views: Array<{ id: GitView; label: string }> = [
    { id: "status", label: "Estado" },
    { id: "history", label: "Historial" },
    { id: "branches", label: "Ramas y comparación" },
  ];
  return <div className="page-content git-page">
    <nav className="git-tabs" aria-label="Subvistas de Git">
      {views.map((item) => <button key={item.id} className={`git-tab ${view === item.id ? "active" : ""}`} aria-current={view === item.id ? "page" : undefined} onClick={() => setView(item.id)}>{item.label}</button>)}
    </nav>
    {view === "status" && <GitStatusView project={project} />}
    {view === "history" && <GitHistoryView project={project} />}
    {view === "branches" && <GitBranchesView project={project} />}
  </div>;
}

function GitStatusView({ project }: { project: Project }) {
  const client = useQueryClient();
  const [selectedFile, setSelectedFile] = useState("");
  const status = useQuery({ queryKey: ["git", project.id], queryFn: () => api.git(project.id) });
  const fileDiff = useQuery({
    queryKey: ["git-file", project.id, selectedFile],
    queryFn: () => api.fileDiff(project.id, selectedFile),
    enabled: !!selectedFile,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["git", project.id] });
    void client.invalidateQueries({ queryKey: ["git-file", project.id] });
  };
  return <div className="git-section">
    <section className="git-summary panel">
      <div className="branch-icon">⑂</div>
      <div><small>RAMA ACTUAL</small><b>{status.data?.branch ?? (status.isLoading ? "Consultando…" : "—")}</b></div>
      <div className="git-status"><span className={status.data?.clean ? "clean-dot" : "dirty-dot"} />{status.data?.clean ? "Sin cambios" : `${status.data?.changedFiles.length ?? 0} archivos modificados`}</div>
      <button className="icon-button" onClick={refresh} aria-label="Actualizar Git">↻</button>
    </section>
    {status.error && <div className="inline-error">{(status.error as Error).message}</div>}
    <section className="panel changed-files">
      <PanelHeading title="ARCHIVOS AFECTADOS" />
      <div className="changed-file-list">
        {status.data?.changedFiles.map((file, index) => <button
          key={`${file.path}-${index}`}
          className={`changed-file ${selectedFile === file.path ? "selected" : ""}`}
          title={file.path}
          onClick={() => setSelectedFile(selectedFile === file.path ? "" : file.path)}
        ><code>{file.status}</code><span>{file.path}</span></button>)}
      </div>
      {status.data?.clean && <div className="empty-inline success-copy">El árbol de trabajo está limpio.</div>}
      {status.data && !status.data.clean && !selectedFile && <div className="empty-inline subtle-copy">Selecciona un archivo para ver su diff individual.</div>}
    </section>
    <section className="panel diff-panel">
      <PanelHeading title={selectedFile ? `DIFF DE ${selectedFile}` : "DIFF SIN CONFIRMAR"} />
      {fileDiff.isLoading && <div className="loading-state">Leyendo diff…</div>}
      {fileDiff.error && <div className="inline-error">{(fileDiff.error as Error).message}</div>}
      {!fileDiff.isLoading && !fileDiff.error && (selectedFile
        ? <DiffView diff={fileDiff.data?.diff ?? ""} path={selectedFile} />
        : status.isLoading
          ? <div className="loading-state">Consultando el estado del repositorio…</div>
          : <DiffView diff={status.data?.diff ?? ""} />)}
    </section>
  </div>;
}

function GitHistoryView({ project }: { project: Project }) {
  const [offset, setOffset] = useState(0);
  const [selectedSha, setSelectedSha] = useState("");
  const log = useQuery({ queryKey: ["git-commits", project.id, offset], queryFn: () => api.commits(project.id, offset, GIT_PAGE_SIZE) });
  const detail = useQuery({
    queryKey: ["git-commit", project.id, selectedSha],
    queryFn: () => api.commit(project.id, selectedSha),
    enabled: !!selectedSha,
  });
  const commits = log.data?.commits ?? [];
  const changePage = (nextOffset: number) => { setOffset(Math.max(0, nextOffset)); setSelectedSha(""); };
  return <div className="git-section git-two-column">
    <section className="panel commit-list-panel">
      <PanelHeading title="HISTORIAL DE COMMITS" />
      {log.isLoading && <div className="loading-state">Leyendo historial…</div>}
      {log.error && <div className="inline-error">{(log.error as Error).message}</div>}
      {!log.isLoading && !log.error && commits.length === 0 && <div className="empty-inline">No hay commits en la rama actual.</div>}
      <div className="commit-list">
        {commits.map((commit) => <button key={commit.hash} className={`commit-row ${selectedSha === commit.hash ? "selected" : ""}`} onClick={() => setSelectedSha(commit.hash)}>
          <span className="commit-hash">{commit.hash.slice(0, 7)}</span>
          <span className="commit-copy"><b>{commit.message}</b><small>{commit.author} · {formatGitDate(commit.date)}</small></span>
        </button>)}
      </div>
      <div className="pagination">
        <button className="text-action" disabled={offset === 0} onClick={() => changePage(offset - GIT_PAGE_SIZE)}>← Anteriores</button>
        <span>Página {Math.floor(offset / GIT_PAGE_SIZE) + 1}</span>
        <button className="text-action" disabled={!log.data?.hasMore} onClick={() => changePage(offset + GIT_PAGE_SIZE)}>Siguientes →</button>
      </div>
    </section>
    <section className="panel commit-detail-panel">
      <PanelHeading title="DETALLE DEL COMMIT" />
      {!selectedSha && <div className="file-placeholder"><div>⑂</div><b>Selecciona un commit</b><p>Verás los archivos afectados y su diff.</p></div>}
      {detail.isLoading && <div className="loading-state">Leyendo commit…</div>}
      {detail.error && <div className="inline-error">{(detail.error as Error).message}</div>}
      {detail.data && <CommitDetailView detail={detail.data} />}
    </section>
  </div>;
}

export function CommitDetailView({ detail }: { detail: CommitDetail }) {
  return <div className="commit-detail">
    <div className="commit-detail-heading">
      <div><small>COMMIT</small><b>{detail.hash.slice(0, 12)}</b></div>
      <span>{detail.author} · {formatGitDate(detail.date)}</span>
    </div>
    <p className="commit-detail-message">{detail.message}</p>
    <div className="commit-detail-files">
      {detail.files.map((file) => <div className="changed-file" key={file.path}><code>{file.status}</code><span>{file.path}</span></div>)}
      {detail.files.length === 0 && <div className="empty-inline">El commit no reporta archivos modificados.</div>}
    </div>
    <DiffView diff={detail.diff} />
  </div>;
}

function GitBranchesView({ project }: { project: Project }) {
  const branches = useQuery({ queryKey: ["git-branches", project.id], queryFn: () => api.branches(project.id) });
  const [base, setBase] = useState("");
  const [head, setHead] = useState("");
  const [submitted, setSubmitted] = useState<{ base: string; head: string } | null>(null);
  useEffect(() => {
    if (!branches.data?.length) return;
    const current = branches.data.find((branch) => branch.current)?.name ?? branches.data[0]!.name;
    const other = branches.data.find((branch) => branch.name !== current)?.name ?? current;
    setBase((value) => value || other);
    setHead((value) => value || current);
  }, [branches.data]);
  const comparison = useQuery({
    queryKey: ["git-compare", project.id, submitted?.base, submitted?.head],
    queryFn: () => api.compare(project.id, submitted!.base, submitted!.head),
    enabled: !!submitted,
  });
  return <div className="git-section git-two-column">
    <section className="panel branch-list-panel">
      <PanelHeading title="RAMAS LOCALES" />
      {branches.isLoading && <div className="loading-state">Leyendo ramas…</div>}
      {branches.error && <div className="inline-error">{(branches.error as Error).message}</div>}
      {branches.data?.map((branch) => <div className={`branch-row ${branch.current ? "current" : ""}`} key={branch.name}>
        <span className="branch-mark">⑂</span><span className="branch-name">{branch.name}</span>
        {branch.current && <span className="branch-current">ACTUAL</span>}
      </div>)}
      {!branches.isLoading && !branches.error && branches.data?.length === 0 && <div className="empty-inline">No hay ramas locales.</div>}
    </section>
    <section className="panel compare-panel">
      <PanelHeading title="COMPARAR REFERENCIAS" />
      <form className="compare-form" onSubmit={(event) => {
        event.preventDefault();
        if (base.trim() && head.trim()) setSubmitted({ base: base.trim(), head: head.trim() });
      }}>
        <label>Base<input value={base} onChange={(event) => setBase(event.target.value)} list="git-branch-options" placeholder="rama, etiqueta o SHA" /></label>
        <label>Destino<input value={head} onChange={(event) => setHead(event.target.value)} list="git-branch-options" placeholder="rama, etiqueta o SHA" /></label>
        <datalist id="git-branch-options">{branches.data?.map((branch) => <option key={branch.name} value={branch.name} />)}</datalist>
        <button className="primary-button" type="submit" disabled={!base.trim() || !head.trim() || comparison.isFetching}>Comparar</button>
      </form>
      {comparison.isLoading && <div className="loading-state">Comparando referencias…</div>}
      {comparison.error && <div className="inline-error">{(comparison.error as Error).message}</div>}
      {comparison.data && <ComparisonResult comparison={comparison.data} />}
      {!submitted && <div className="empty-inline">Elige dos referencias para ver sus diferencias.</div>}
    </section>
  </div>;
}

export function ComparisonResult({ comparison }: { comparison: Comparison }) {
  const [selectedPath, setSelectedPath] = useState("");
  return <div className="compare-result">
    <div className="compare-heading"><b>{comparison.commits.length}</b> commits y <b>{comparison.files.length}</b> archivos</div>
    {comparison.commits.length > 0 && <div className="commit-list compact">
      {comparison.commits.map((commit) => <div className="commit-row static" key={commit.hash}>
        <span className="commit-hash">{commit.hash.slice(0, 7)}</span>
        <span className="commit-copy"><b>{commit.message}</b><small>{commit.author} · {formatGitDate(commit.date)}</small></span>
      </div>)}
    </div>}
    {comparison.files.length > 0 && <div className="commit-detail-files">
      {comparison.files.map((file) => <button
        key={file.path}
        className={`changed-file ${selectedPath === file.path ? "selected" : ""}`}
        title={file.path}
        onClick={() => setSelectedPath(selectedPath === file.path ? "" : file.path)}
      ><code>{file.status}</code><span>{file.path}</span></button>)}
    </div>}
    <DiffView diff={comparison.diff} path={selectedPath || undefined} />
  </div>;
}

function fileGlyph(name: string) { return name.toLowerCase().endsWith(".md") ? "M" : name.includes(".") ? "·" : "▤"; }
function formatBytes(bytes: number) { return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`; }
function formatGitDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
}
