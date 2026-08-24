import { ZipArchive } from 'archiver';
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const platformRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(platformRoot, '..');
const outputDir = path.join(platformRoot, 'public/downloads');
await mkdir(outputDir, { recursive: true });
const startPath = path.join(outputDir, 'INICIA-AQUI.md');
await writeFile(
  startPath,
  `# Delivery Lab starter\n\n1. Entra en \`labs/git-sandbox\`.\n2. Ejecuta \`npm ci\` y después \`./scripts/reset.sh\`.\n3. Entra en \`workspace\` y ejecuta \`../scripts/status.sh\`.\n\nNo contiene soluciones ni credenciales. No pegues claves de Google Cloud en este directorio.\n`,
);
const destination = path.join(outputDir, 'delivery-lab-starter.zip');
const archiveDate = new Date('2026-01-01T00:00:00.000Z');
const archive = new ZipArchive({ zlib: { level: 9 } });
archive.glob(
  'labs/**',
  {
    cwd: projectRoot,
    dot: true,
    ignore: [
      'labs/**/target/**',
      'labs/**/node_modules/**',
      'labs/git-sandbox/workspace/**',
      'labs/**/.git/**',
      'labs/**/.DS_Store',
      'labs/**/gha-creds-*.json',
    ],
  },
  { prefix: 'delivery-lab-starter', date: archiveDate },
);
archive.file(startPath, { name: 'delivery-lab-starter/INICIA-AQUI.md', date: archiveDate });
const finished = pipeline(archive, createWriteStream(destination));
await archive.finalize();
await finished;
console.log(`Starter generado: ${destination}`);
