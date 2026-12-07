export type DiffLineType = "context" | "add" | "remove";

export type DiffLine = {
  type: DiffLineType;
  oldLine: number | null;
  newLine: number | null;
  text: string;
};

export type DiffHunk = {
  heading: string;
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
};

export type DiffFileStatus = "modified" | "added" | "deleted" | "binary" | "unknown";

export type DiffFile = {
  oldPath: string | null;
  newPath: string | null;
  displayPath: string;
  status: DiffFileStatus;
  hunks: DiffHunk[];
};

export type DiffRow = {
  left: DiffLine | null;
  right: DiffLine | null;
};

export type ParsedDiff = {
  files: DiffFile[];
  recognized: boolean;
};

const HUNK_PATTERN = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@ ?(.*)$/;

export function parseDiff(text: string): ParsedDiff {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const files: DiffFile[] = [];
  let file: DiffFile | null = null;
  let hunk: DiffHunk | null = null;
  let oldLine = 0;
  let newLine = 0;
  let oldPath: string | null = null;
  let newPath: string | null = null;

  const applyPaths = () => {
    if (!file) return;
    file.oldPath = oldPath;
    file.newPath = newPath;
    file.displayPath = newPath ?? oldPath ?? file.displayPath;
    if (file.status === "unknown") {
      if (!oldPath && newPath) file.status = "added";
      else if (oldPath && !newPath) file.status = "deleted";
      else file.status = "modified";
    }
  };

  for (const line of lines) {
    if (line.startsWith("diff --git ")) {
      if (file) files.push(file);
      const header = parseHeaderPaths(line);
      file = {
        oldPath: header?.oldPath ?? null,
        newPath: header?.newPath ?? null,
        displayPath: header?.newPath ?? header?.oldPath ?? "",
        status: "unknown",
        hunks: [],
      };
      hunk = null;
      oldPath = null;
      newPath = null;
      continue;
    }
    if (!file) continue;

    if (hunk) {
      if (line.startsWith("@@ ")) {
        const parsed = parseHunkHeader(line);
        if (!parsed) { hunk = null; continue; }
        hunk = parsed;
        file.hunks.push(hunk);
        oldLine = parsed.oldStart;
        newLine = parsed.newStart;
        continue;
      }
      if (line.startsWith("\\")) continue;
      if (line.startsWith("+")) {
        hunk.lines.push({ type: "add", oldLine: null, newLine, text: line.slice(1) });
        newLine += 1;
        continue;
      }
      if (line.startsWith("-")) {
        hunk.lines.push({ type: "remove", oldLine, newLine: null, text: line.slice(1) });
        oldLine += 1;
        continue;
      }
      if (line.startsWith(" ")) {
        hunk.lines.push({ type: "context", oldLine, newLine, text: line.slice(1) });
        oldLine += 1;
        newLine += 1;
        continue;
      }
      if (line === "") continue;
      hunk = null;
    }

    if (line.startsWith("--- ")) {
      oldPath = parsePathLine(line.slice(4));
      continue;
    }
    if (line.startsWith("+++ ")) {
      newPath = parsePathLine(line.slice(4));
      applyPaths();
      continue;
    }
    if (line.startsWith("new file mode")) {
      file.status = "added";
      continue;
    }
    if (line.startsWith("deleted file mode")) {
      file.status = "deleted";
      continue;
    }
    if (line.startsWith("Binary files ") || line === "GIT binary patch") {
      file.status = "binary";
      continue;
    }
    if (line.startsWith("@@ ")) {
      const parsed = parseHunkHeader(line);
      if (!parsed) continue;
      hunk = parsed;
      file.hunks.push(hunk);
      oldLine = parsed.oldStart;
      newLine = parsed.newStart;
    }
  }

  if (file) files.push(file);

  for (const parsedFile of files) {
    if (!parsedFile.displayPath) {
      parsedFile.displayPath = parsedFile.newPath ?? parsedFile.oldPath ?? "(archivo desconocido)";
    }
    if (parsedFile.status === "unknown") parsedFile.status = "modified";
  }

  return { files, recognized: files.length > 0 };
}

export function buildDiffRows(hunk: DiffHunk): DiffRow[] {
  const rows: DiffRow[] = [];
  let index = 0;
  while (index < hunk.lines.length) {
    const line = hunk.lines[index]!;
    if (line.type === "context") {
      rows.push({ left: line, right: line });
      index += 1;
      continue;
    }
    const removes: DiffLine[] = [];
    const adds: DiffLine[] = [];
    while (index < hunk.lines.length && hunk.lines[index]!.type === "remove") {
      removes.push(hunk.lines[index]!);
      index += 1;
    }
    while (index < hunk.lines.length && hunk.lines[index]!.type === "add") {
      adds.push(hunk.lines[index]!);
      index += 1;
    }
    const count = Math.max(removes.length, adds.length);
    for (let pair = 0; pair < count; pair += 1) {
      rows.push({ left: removes[pair] ?? null, right: adds[pair] ?? null });
    }
  }
  return rows;
}

function parseHunkHeader(line: string): DiffHunk | null {
  const match = HUNK_PATTERN.exec(line);
  if (!match) return null;
  return {
    heading: match[5] ?? "",
    oldStart: Number(match[1]),
    oldLines: match[2] === undefined ? 1 : Number(match[2]),
    newStart: Number(match[3]),
    newLines: match[4] === undefined ? 1 : Number(match[4]),
    lines: [],
  };
}

function parsePathLine(value: string): string | null {
  const cleaned = unquote(value.trim()).replace(/^[ab]\//, "");
  return cleaned === "/dev/null" || cleaned === "" ? null : cleaned;
}

function parseHeaderPaths(line: string): { oldPath: string | null; newPath: string | null } | null {
  const rest = line.slice("diff --git ".length);
  const marker = rest.lastIndexOf(" b/");
  if (marker === -1) return null;
  const oldRaw = rest.slice(0, marker);
  const newRaw = rest.slice(marker + 1);
  return { oldPath: normalizeHeaderPath(oldRaw), newPath: normalizeHeaderPath(newRaw) };
}

function normalizeHeaderPath(value: string): string | null {
  const cleaned = unquote(value.trim()).replace(/^[ab]\//, "");
  return cleaned === "/dev/null" || cleaned === "" ? null : cleaned;
}

function unquote(value: string): string {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\(["\\])/g, "$1").replace(/\\t/g, "\t").replace(/\\n/g, "\n");
  }
  return value;
}
