import { describe, expect, it } from "vitest";
import { buildDiffRows, parseDiff, type DiffHunk } from "./diff";

const modified = [
  "diff --git a/app.txt b/app.txt",
  "index 1111111..2222222 100644",
  "--- a/app.txt",
  "+++ b/app.txt",
  "@@ -1,3 +1,4 @@",
  " uno",
  "-dos",
  "+tres",
  "+cuatro",
  " fin",
].join("\n");

describe("parser de diff", () => {
  it("reconoce un archivo modificado con líneas y números", () => {
    const parsed = parseDiff(modified);
    expect(parsed.recognized).toBe(true);
    expect(parsed.files).toHaveLength(1);
    const file = parsed.files[0]!;
    expect(file).toMatchObject({ oldPath: "app.txt", newPath: "app.txt", displayPath: "app.txt", status: "modified" });
    expect(file.hunks).toHaveLength(1);
    const hunk = file.hunks[0]!;
    expect(hunk).toMatchObject({ oldStart: 1, oldLines: 3, newStart: 1, newLines: 4, heading: "" });
    expect(hunk.lines).toEqual([
      { type: "context", oldLine: 1, newLine: 1, text: "uno" },
      { type: "remove", oldLine: 2, newLine: null, text: "dos" },
      { type: "add", oldLine: null, newLine: 2, text: "tres" },
      { type: "add", oldLine: null, newLine: 3, text: "cuatro" },
      { type: "context", oldLine: 3, newLine: 4, text: "fin" },
    ]);
  });

  it("reconoce un archivo añadido y otro eliminado", () => {
    const parsed = parseDiff([
      "diff --git a/nuevo.txt b/nuevo.txt",
      "new file mode 100644",
      "index 0000000..1111111",
      "--- /dev/null",
      "+++ b/nuevo.txt",
      "@@ -0,0 +1,2 @@",
      "+linea 1",
      "+linea 2",
      "diff --git a/viejo.txt b/viejo.txt",
      "deleted file mode 100644",
      "index 1111111..0000000",
      "--- a/viejo.txt",
      "+++ /dev/null",
      "@@ -1,2 +0,0 @@",
      "-linea 1",
      "-linea 2",
    ].join("\n"));
    expect(parsed.files).toHaveLength(2);
    expect(parsed.files[0]).toMatchObject({ oldPath: null, newPath: "nuevo.txt", status: "added" });
    expect(parsed.files[1]).toMatchObject({ oldPath: "viejo.txt", newPath: null, status: "deleted" });
  });

  it("marca los archivos binarios", () => {
    const parsed = parseDiff([
      "diff --git a/img.png b/img.png",
      "index 1111111..2222222 100644",
      "Binary files a/img.png and b/img.png differ",
    ].join("\n"));
    expect(parsed.files[0]).toMatchObject({ displayPath: "img.png", status: "binary" });
    expect(parsed.files[0]!.hunks).toEqual([]);
  });

  it("ignora el marcador de ausencia de salto final", () => {
    const parsed = parseDiff([
      "diff --git a/app.txt b/app.txt",
      "--- a/app.txt",
      "+++ b/app.txt",
      "@@ -1 +1 @@",
      "-uno",
      "\\ No newline at end of file",
      "+dos",
      "\\ No newline at end of file",
    ].join("\n"));
    expect(parsed.files[0]!.hunks[0]!.lines).toEqual([
      { type: "remove", oldLine: 1, newLine: null, text: "uno" },
      { type: "add", oldLine: null, newLine: 1, text: "dos" },
    ]);
  });

  it("admite rutas con espacios", () => {
    const parsed = parseDiff([
      "diff --git a/mi archivo.txt b/mi archivo.txt",
      "--- a/mi archivo.txt",
      "+++ b/mi archivo.txt",
      "@@ -1 +1 @@",
      "-uno",
      "+dos",
    ].join("\n"));
    expect(parsed.files[0]).toMatchObject({ oldPath: "mi archivo.txt", newPath: "mi archivo.txt" });
  });

  it("no reconoce texto que no sea un diff", () => {
    const parsed = parseDiff("+esto no es un diff unificado");
    expect(parsed.recognized).toBe(false);
    expect(parsed.files).toEqual([]);
  });
});

describe("filas alineadas", () => {
  it("empareja eliminaciones y adiciones y rellena el lado que falta", () => {
    const hunk: DiffHunk = {
      heading: "",
      oldStart: 1,
      oldLines: 3,
      newStart: 1,
      newLines: 2,
      lines: [
        { type: "context", oldLine: 1, newLine: 1, text: "inicio" },
        { type: "remove", oldLine: 2, newLine: null, text: "a" },
        { type: "remove", oldLine: 3, newLine: null, text: "b" },
        { type: "add", oldLine: null, newLine: 2, text: "c" },
        { type: "context", oldLine: 4, newLine: 3, text: "fin" },
      ],
    };
    const rows = buildDiffRows(hunk);
    expect(rows).toHaveLength(4);
    expect(rows[1]).toMatchObject({ left: { text: "a", type: "remove" }, right: { text: "c", type: "add" } });
    expect(rows[2]).toMatchObject({ left: { text: "b", type: "remove" } });
    expect(rows[2]!.right).toBeNull();
    expect(rows[3]).toMatchObject({ left: { text: "fin" }, right: { text: "fin" } });
  });

  it("mantiene las líneas de contexto en ambos lados", () => {
    const rows = buildDiffRows({
      heading: "",
      oldStart: 1,
      oldLines: 1,
      newStart: 1,
      newLines: 1,
      lines: [{ type: "context", oldLine: 1, newLine: 1, text: "igual" }],
    });
    expect(rows).toEqual([{ left: { type: "context", oldLine: 1, newLine: 1, text: "igual" }, right: { type: "context", oldLine: 1, newLine: 1, text: "igual" } }]);
  });
});
