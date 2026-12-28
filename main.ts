import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function filterObjects(input: Buffer): Buffer {
  const output = Buffer.allocUnsafe(input.length + 1);
  let written = 0;

  for (let start = 0; start < input.length;) {
    const lf = input.indexOf(0x0a, start);
    const end = lf === -1 ? input.length : lf;

    let first = start;
    while (first < end) {
      const byte = input[first];
      if (byte !== 0x20 && byte !== 0x09 && byte !== 0x0d) break;
      first++;
    }

    if (first < end && input[first] === 0x7b) {
      // A valid JSON value starting with '{' can only be an object.
      let valid = false;
      try {
        JSON.parse(input.toString('utf8', first, end));
        valid = true;
      } catch {
        // Malformed lines are skipped.
      }

      if (valid) {
        written += input.copy(output, written, start, end);
        output[written++] = 0x0a;
      }
    }

    start = end + 1;
  }

  return output.subarray(0, written);
}

const inputPath = process.argv[2];
if (inputPath !== undefined) {
  writeFileSync(1, filterObjects(readFileSync(inputPath)));
} else {
  const [inputName] = readdirSync('/input', { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.in'))
    .map((entry) => entry.name)
    .sort();
  if (inputName === undefined) throw new Error('No .in file in /input');

  const result = filterObjects(readFileSync(join('/input', inputName)));
  mkdirSync('/output', { recursive: true });
  writeFileSync(join('/output', inputName.slice(0, -3) + '.out'), result);
}
