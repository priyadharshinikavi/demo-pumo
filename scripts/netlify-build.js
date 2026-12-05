/*
 * Netlify build: copy only the public website into dist/.
 * Server code, the local database, the admin page and tooling are NOT published.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const EXCLUDE = new Set([
  'dist', 'node_modules', '.git', '.github', '.claude', '.vscode', 'scripts',
  'server.js', 'admin.html', 'test.html', 'package.json', 'package-lock.json',
  'netlify.toml', '.gitignore', '.gitattributes', 'README.md',
  // not linked from any page
  'Professional Java Full-Stack.pdf', 'split-pdf.js', 'branches-data.js', 'COURSE_DETAILS_PYTHON_TEMP_EDIT.txt',
]);
const EXCLUDE_EXT = new Set(['.sqlite', '.sqlite3', '.db', '.log', '.md']);

function copy(src, dst) {
  for (const name of fs.readdirSync(src)) {
    if (EXCLUDE.has(name) || name.startsWith('.')) continue;
    if (EXCLUDE_EXT.has(path.extname(name).toLowerCase())) continue;
    const s = path.join(src, name), d = path.join(dst, name);
    if (fs.statSync(s).isDirectory()) { fs.mkdirSync(d, { recursive: true }); copy(s, d); }
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copy(ROOT, OUT);
console.log('Site copied to dist/');
