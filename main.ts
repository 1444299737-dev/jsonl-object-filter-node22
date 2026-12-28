import * as fs from "fs";
import * as path from "path";

const inDir = "/input";
let names: string[] = [];
try {
  names = fs.readdirSync(inDir);
} catch {
  names = [];
}

let data: Buffer;
let outPath: string | null = null;
if (names.length > 0) {
  const name = names[0];
  data = fs.readFileSync(path.join(inDir, name));
  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  fs.mkdirSync("/output", { recursive: true });
  outPath = path.join("/output", outName);
} else if (process.argv[2]) {
  data = fs.readFileSync(process.argv[2]);
} else {
  data = fs.readFileSync(0);
}

const chunks: Buffer[] = [];
const LF = Buffer.from("\n");
let start = 0;

function consider(line: Buffer): void {
  // Quick reject: first and last non-whitespace bytes must be { and }.
  // JSON whitespace is space, tab, CR (LF cannot occur inside a line).
  let i = 0;
  let j = line.length - 1;
  while (i <= j && (line[i] === 0x20 || line[i] === 0x09 || line[i] === 0x0d)) i++;
  if (i > j || line[i] !== 0x7b) return;
  while (j > i && (line[j] === 0x20 || line[j] === 0x09 || line[j] === 0x0d)) j--;
  if (line[j] !== 0x7d) return;
  let value: unknown;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return;
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    chunks.push(line, LF);
  }
}

for (let i = 0; i < data.length; i++) {
  if (data[i] === 0x0a) {
    consider(data.subarray(start, i));
    start = i + 1;
  }
}
if (start < data.length) {
  consider(data.subarray(start));
}

const out = Buffer.concat(chunks);
if (outPath !== null) {
  fs.writeFileSync(outPath, out);
} else {
  process.stdout.write(out);
}
