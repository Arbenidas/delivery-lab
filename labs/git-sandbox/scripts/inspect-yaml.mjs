import { readFile } from "node:fs/promises";
import process from "node:process";
import { parseDocument } from "yaml";

const target = process.argv[2];
if (!target) {
  console.error("Uso: node scripts/inspect-yaml.mjs <archivo.yml>");
  process.exitCode = 2;
} else {
  const source = await readFile(target, "utf8");
  const document = parseDocument(source, { prettyErrors: true });
  if (document.errors.length > 0) {
    for (const error of document.errors) console.error(error.message);
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify(document.toJS(), null, 2));
  }
}
