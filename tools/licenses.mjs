// Erzeugt src/assets/LICENSES.md aus src/assets/assets.json.
// assets.json ist die einzige massgebliche Lizenzquelle; LICENSES.md ist erzeugt und
// wird nicht von Hand bearbeitet.
//   node tools/licenses.mjs          schreibt LICENSES.md
//   node tools/licenses.mjs --check  vergleicht nur, Exit 1 bei Divergenz
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = join(root, 'src', 'assets', 'assets.json');
const outPath = join(root, 'src', 'assets', 'LICENSES.md');

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const assets = [...manifest.assets].sort((a, b) => a.file.localeCompare(b.file));

const slug = url => url.split('/a/')[1] ?? url;

const lines = [];
lines.push('# CC0-Assets');
lines.push('');
lines.push('Automatisch erzeugt, nicht von Hand bearbeiten. Maßgebliche Quelle:');
lines.push('src/assets/assets.json. Erzeugung: `node tools/licenses.mjs`,');
lines.push('Prüfung: `python3 tools/audit-assets.py`.');
lines.push('');
lines.push('| Datei | Asset | Quelle | Lizenz | Abruf | Status |');
lines.push('|---|---|---|---|---|---|');
for (const a of assets) {
  lines.push(`| ${a.file} | ${slug(a.source_url)} | ${a.source_url} | ${a.license} | ${a.retrieved} | ${a.status} |`);
}
lines.push('');
lines.push('Farbräume: diffuse.jpg ist sRGB, roughness.jpg und normal.jpg sind linear');
lines.push('(Normalen in OpenGL-Normale, nor_gl).');
lines.push('');
const out = lines.join('\n');

const check = process.argv.includes('--check');
if (check) {
  const current = readFileSync(outPath, 'utf8');
  if (current !== out) {
    console.error('LICENSES.md weicht von assets.json ab. Erzeugen mit: node tools/licenses.mjs');
    process.exit(1);
  }
  console.log('LICENSES.md passt zum Manifest.');
  process.exit(0);
}
writeFileSync(outPath, out);
console.log(`LICENSES.md erzeugt: ${assets.length} Eintraege.`);