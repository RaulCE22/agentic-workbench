// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { DiffView } from "./DiffView";

let root: Root | undefined;
let container: HTMLDivElement | undefined;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

async function render(element: ReactNode) {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(element));
}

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

describe("DiffView", () => {
  it("muestra dos columnas con eliminaciones y adiciones", async () => {
    await render(<DiffView diff={modified} />);
    expect(container?.textContent).toContain("app.txt");
    expect(container?.textContent).toContain("Modificado");
    expect(container?.textContent).toContain("uno");
    expect(container?.textContent).toContain("dos");
    expect(container?.textContent).toContain("tres");
    expect(container?.querySelectorAll(".diff-cell.remove")).toHaveLength(1);
    expect(container?.querySelectorAll(".diff-cell.add")).toHaveLength(2);
    expect(container?.querySelector(".diff-line-number")?.textContent).toBe("1");
  });

  it("filtra por archivo cuando se indica una ruta", async () => {
    const multi = [
      modified,
      "diff --git a/otro.txt b/otro.txt",
      "--- a/otro.txt",
      "+++ b/otro.txt",
      "@@ -1 +1 @@",
      "-viejo",
      "+nuevo",
    ].join("\n");
    await render(<DiffView diff={multi} path="otro.txt" />);
    expect(container?.textContent).toContain("otro.txt");
    expect(container?.textContent).not.toContain("app.txt");
  });

  it("muestra un aviso para archivos binarios", async () => {
    await render(<DiffView diff={[
      "diff --git a/img.png b/img.png",
      "index 1111111..2222222 100644",
      "Binary files a/img.png and b/img.png differ",
    ].join("\n")} />);
    expect(container?.textContent).toContain("Archivo binario");
  });

  it("usa texto plano cuando el diff no se reconoce", async () => {
    await render(<DiffView diff="+esto no es un diff unificado" />);
    expect(container?.querySelector("pre")?.textContent).toContain("+esto no es un diff unificado");
  });

  it("muestra un mensaje cuando no hay diferencias", async () => {
    await render(<DiffView diff="" />);
    expect(container?.textContent).toContain("No hay diferencias");
  });

  it("limita las filas y avisa del recorte", async () => {
    const diff = [
      "diff --git a/big.txt b/big.txt",
      "--- a/big.txt",
      "+++ b/big.txt",
      "@@ -0,0 +1,2001 @@",
      ...Array.from({ length: 2001 }, (_, index) => `+linea ${index + 1}`),
    ].join("\n");
    await render(<DiffView diff={diff} />);
    expect(container?.querySelectorAll(".diff-cell.add")).toHaveLength(2000);
    expect(container?.textContent).toContain("Mostrando 2000 de 2001 filas");
  });

  it("mantiene la ruta completa en la cabecera del archivo", async () => {
    const longPath = "src/features/very-long-module/components/nested-directory/component-with-a-long-name.tsx";
    const diff = [
      `diff --git a/${longPath} b/${longPath}`,
      `--- a/${longPath}`,
      `+++ b/${longPath}`,
      "@@ -1 +1 @@",
      "-viejo",
      "+nuevo",
    ].join("\n");
    await render(<DiffView diff={diff} />);
    const header = container?.querySelector(".diff-file-header code");
    expect(header?.textContent).toBe(longPath);
    expect(header?.getAttribute("title")).toBe(longPath);
  });
});
