// Verifies that en.js and ar.js have identical key sets and that every static t('...') key used by the pages exists in both.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const en = new Set(flat((await import(pathToFileURL(path.join(root, 'i18n/en.js')).href)).default)); const ar = new Set(flat((await import(pathToFileURL(path.join(root, 'i18n/ar.js')).href)).default));
const files = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name)) : /\.jsx?$/.test(f.name) && files.push(path.join(d, f.name)); })(root);
const used = new Set(); for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
let bad = 0; const report = (msg, list) => { if (list.length) { bad++; console.log(`${msg}:\n  ${list.join('\n  ')}`); } };
report('Used but missing in en.js', [...used].filter((k) => !en.has(k))); report('Used but missing in ar.js', [...used].filter((k) => !ar.has(k)));
report('In en.js but not ar.js', [...en].filter((k) => !ar.has(k))); report('In ar.js but not en.js', [...ar].filter((k) => !en.has(k)));
// Customer-facing screens (pages/, components/) must not hard-code English in attributes that screen readers read out or that
// show as hints, or Arabic users hear English (NFR-USA-01, FR-ACC-05). Brand names and codes are the same in both languages.
const SAME_IN_BOTH = /^(Full Stack Motors|BYD|USD|LBP|VIN|PDF|QR|WhatsApp)$/;
const literal = [];
for (const f of files.filter((x) => /[\\/](pages|components)[\\/]/.test(x))) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/\b(aria-label|placeholder|title|alt)="([^"]*)"/g)) {
    if (/[A-Za-z]{3,}/.test(m[2]) && !SAME_IN_BOTH.test(m[2])) literal.push(`${path.relative(root, f)}: ${m[1]}="${m[2]}"`);
  }
}
report('Hard-coded English text in pages/components (use t() instead)', literal);
console.log(`${used.size} keys used, ${en.size} English, ${ar.size} Arabic.`); process.exit(bad ? 1 : 0);
