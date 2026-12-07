import { useMemo } from "react";
import { buildDiffRows, parseDiff, type DiffFile, type DiffHunk, type DiffRow } from "./diff";

const MAX_RENDERED_ROWS = 2000;

type RenderItem =
  | { kind: "hunk"; hunk: DiffHunk }
  | { kind: "row"; row: DiffRow };

export function DiffView({ diff, path }: { diff: string; path?: string }) {
  const parsed = useMemo(() => parseDiff(diff), [diff]);
  const files = useMemo(() => {
    if (!path) return parsed.files;
    const matched = parsed.files.filter((file) => file.oldPath === path || file.newPath === path);
    return matched.length > 0 ? matched : parsed.files;
  }, [parsed.files, path]);

  if (!diff.trim()) return <div className="empty-inline">No hay diferencias.</div>;
  if (!parsed.recognized || files.length === 0) return <pre className="commit-diff diff-raw">{diff}</pre>;

  return <div className="diff-view">
    {files.map((file, index) => <DiffFileView key={`${file.displayPath}-${index}`} file={file} />)}
  </div>;
}

function DiffFileView({ file }: { file: DiffFile }) {
  const { items, totalRows } = useMemo(() => {
    const rendered: RenderItem[] = [];
    let visibleRows = 0;
    let count = 0;
    for (const hunk of file.hunks) {
      const rows = buildDiffRows(hunk);
      count += rows.length;
      if (visibleRows >= MAX_RENDERED_ROWS) continue;
      rendered.push({ kind: "hunk", hunk });
      for (const row of rows) {
        if (visibleRows >= MAX_RENDERED_ROWS) break;
        rendered.push({ kind: "row", row });
        visibleRows += 1;
      }
    }
    return { items: rendered, totalRows: count };
  }, [file.hunks]);

  return <section className="diff-file">
    <header className="diff-file-header">
      <span className={`diff-status ${file.status}`}>{statusLabel(file.status)}</span>
      <code title={file.displayPath}>{file.displayPath}</code>
    </header>
    {file.status === "binary"
      ? <div className="diff-binary">Archivo binario: no se muestra el contenido.</div>
      : <div className="diff-scroll">
        <table className="diff-table">
          <colgroup><col className="diff-col-gutter" /><col /><col className="diff-col-gutter" /><col /></colgroup>
          <thead><tr><th colSpan={2}>Anterior</th><th colSpan={2}>Nuevo</th></tr></thead>
          <tbody>
            {items.map((item, index) => item.kind === "hunk"
              ? <tr className="diff-hunk-row" key={`hunk-${index}`}><td colSpan={4}>@@ -{item.hunk.oldStart},{item.hunk.oldLines} +{item.hunk.newStart},{item.hunk.newLines} @@ {item.hunk.heading}</td></tr>
              : <DiffRowView key={`row-${index}`} row={item.row} />)}
          </tbody>
        </table>
      </div>}
    {totalRows > MAX_RENDERED_ROWS && <div className="diff-truncated">Mostrando {MAX_RENDERED_ROWS} de {totalRows} filas. Abre el archivo para ver el resto.</div>}
  </section>;
}

function DiffRowView({ row }: { row: DiffRow }) {
  return <tr>
    <td className="diff-gutter">{row.left?.type === "remove" ? "-" : ""}</td>
    <td className={`diff-cell ${row.left?.type ?? "empty"}`}>
      <div className="diff-line-content">
        <span className="diff-line-number">{row.left?.oldLine ?? ""}</span>
        <span className="diff-line-text">{row.left?.text ?? ""}</span>
      </div>
    </td>
    <td className="diff-gutter">{row.right?.type === "add" ? "+" : ""}</td>
    <td className={`diff-cell ${row.right?.type ?? "empty"}`}>
      <div className="diff-line-content">
        <span className="diff-line-number">{row.right?.newLine ?? ""}</span>
        <span className="diff-line-text">{row.right?.text ?? ""}</span>
      </div>
    </td>
  </tr>;
}

function statusLabel(status: DiffFile["status"]): string {
  switch (status) {
    case "added": return "Añadido";
    case "deleted": return "Eliminado";
    case "binary": return "Binario";
    case "modified": return "Modificado";
    default: return "Cambio";
  }
}
