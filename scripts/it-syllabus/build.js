/*
 * Builds the IT department syllabus booklets (PDF) shown in the flipbook viewer.
 *
 *   node scripts/it-syllabus/build.js            -> all courses
 *   node scripts/it-syllabus/build.js mern       -> only slugs containing "mern"
 *
 * Input : scripts/it-syllabus/it-courses.json  (edit this to change a syllabus)
 * Output: syllabus/it/<slug>.pdf
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'syllabus', 'it');
const courses = JSON.parse(fs.readFileSync(path.join(__dirname, 'it-courses.json'), 'utf8'));
const logo = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'pumologo.webp')).toString('base64');

const LEVEL = {
  Certified:    { color: '#059669', soft: '#ecfdf5', label: 'Certified Program' },
  Professional: { color: '#0d6efd', soft: '#eff6ff', label: 'Professional Program' },
  Masters:      { color: '#7c3aed', soft: '#f5f3ff', label: 'Masters Program' },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function weeksLabel(w) {
  if (!w) return '';
  return w[0] === w[1] ? `Week ${w[0]}` : `Weeks ${w[0]}–${w[1]}`;
}

function render(c) {
  const lv = LEVEL[c.level];
  const topicCount = c.modules.reduce((n, m) => n + m.topics.length, 0);
  let n = 0;

  const overview = c.modules.map(m => `
    <li>
      <span class="ov-no">${String(m.no).padStart(2, '0')}</span>
      <span class="ov-title">${esc(m.title)}</span>
      <span class="ov-meta">${m.topics.length} topics${m.weeks ? ' · ' + weeksLabel(m.weeks) : ''}</span>
    </li>`).join('');

  const modules = c.modules.map(m => `
    <section class="module">
      <header class="mod-head">
        <div class="mod-no">Module ${m.no}</div>
        <h2>${esc(m.title)}</h2>
        <div class="mod-meta">${m.topics.length} topics${m.weeks ? ' · ' + weeksLabel(m.weeks) : ''}</div>
      </header>
      <ol class="topics">
        ${m.topics.map(t => `
          <li>
            <span class="t-no">${++n}</span>
            <div><div class="t-title">${esc(t.title)}</div>${t.desc ? `<div class="t-desc">${esc(t.desc)}</div>` : ''}</div>
          </li>`).join('')}
      </ol>
    </section>`).join('');

  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 16mm 14mm 18mm; }
  @page :first { margin: 0; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #1e293b; font-size: 10pt; --lv: ${lv.color}; --lv-soft: ${lv.soft}; }
  h1, h2, h3 { font-family: 'Plus Jakarta Sans', Arial, sans-serif; margin: 0; }

  /* Cover */
  .cover { height: 297mm; width: 210mm; position: relative; overflow: hidden; color: #fff;
    background: radial-gradient(120mm 90mm at 85% 10%, rgba(0,194,255,.35), transparent 60%),
                linear-gradient(160deg, #071b3a 0%, #0b2a5b 55%, #0d6efd 140%);
    padding: 22mm 20mm; display: flex; flex-direction: column; page-break-after: always; }
  .cover .logo { background: #fff; border-radius: 14px; padding: 10px 16px; align-self: flex-start; }
  .cover .logo img { height: 46px; display: block; }
  .cover .dept { margin-top: 42mm; letter-spacing: 3px; text-transform: uppercase; font-size: 10pt; color: #93c5fd; font-weight: 700; }
  .cover h1 { font-size: 36pt; line-height: 1.1; margin-top: 6mm; font-weight: 800; }
  .cover .level { display: inline-block; margin-top: 8mm; padding: 8px 18px; border-radius: 999px; background: var(--lv);
    font-weight: 700; font-size: 11pt; letter-spacing: .5px; }
  .cover .stats { margin-top: auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .cover .stat { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.18); border-radius: 14px; padding: 14px 12px; }
  .cover .stat b { display: block; font-family: 'Plus Jakarta Sans', Arial; font-size: 15pt; white-space: nowrap; }
  .cover .learn { margin-top: 14mm; }
  .cover .learn h3 { font-size: 10pt; letter-spacing: 2px; text-transform: uppercase; color: #93c5fd; margin-bottom: 4mm; }
  .cover .chips { display: flex; flex-wrap: wrap; gap: 7px; }
  .cover .chips span { padding: 5px 12px; border-radius: 999px; background: rgba(255,255,255,.1);
    border: 1px solid rgba(255,255,255,.2); font-size: 9.5pt; font-weight: 500; }
  .cover .stat span { font-size: 8.5pt; color: #cbd5e1; text-transform: uppercase; letter-spacing: .6px; }
  .cover .foot { margin-top: 10mm; font-size: 9pt; color: #94a3b8; }

  /* Overview */
  .overview { page-break-after: always; }
  .kicker { color: var(--lv); font-weight: 700; letter-spacing: 2px; text-transform: uppercase; font-size: 9pt; }
  .overview h2 { font-size: 22pt; margin: 2mm 0 6mm; color: #0f172a; }
  .ov-list { list-style: none; padding: 0; margin: 0; columns: ${c.modules.length > 18 ? 2 : 1}; column-gap: 8mm; }
  .ov-list li { break-inside: avoid; display: grid; grid-template-columns: 11mm 1fr; column-gap: 3mm;
    padding: 2.6mm 0; border-bottom: 1px solid #e2e8f0; }
  .ov-no { grid-row: span 2; align-self: center; text-align: center; font-family: 'Plus Jakarta Sans'; font-weight: 700; color: var(--lv);
    background: var(--lv-soft); border-radius: 8px; padding: 2mm 0; }
  .ov-title { font-weight: 600; color: #0f172a; }
  .ov-meta { font-size: 8.5pt; color: #64748b; }
  .facts { margin-top: 8mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  .facts div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 4mm; font-size: 9pt; color: #475569; }
  .facts b { display: block; color: #0f172a; font-size: 11pt; margin-bottom: 1mm; }

  /* Modules */
  .module { break-before: auto; margin-bottom: 7mm; }
  .mod-head { break-after: avoid; background: linear-gradient(135deg, #071b3a, var(--lv)); color: #fff;
    border-radius: 12px; padding: 5mm 6mm; margin-bottom: 3mm; }
  .mod-no { font-size: 8.5pt; letter-spacing: 2px; text-transform: uppercase; opacity: .8; font-weight: 700; }
  .mod-head h2 { font-size: 15pt; margin-top: 1mm; }
  .mod-meta { font-size: 8.5pt; opacity: .85; margin-top: 1mm; }
  .topics { list-style: none; padding: 0; margin: 0; }
  .topics li { break-inside: avoid; display: grid; grid-template-columns: 10mm 1fr; gap: 2mm;
    padding: 2mm 1mm; border-bottom: 1px solid #eef2f7; }
  .t-no { font-size: 8.5pt; color: var(--lv); font-weight: 700; padding-top: .5mm; }
  .t-title { font-weight: 600; color: #0f172a; }
  .t-desc { font-size: 8.8pt; color: #64748b; margin-top: .6mm; line-height: 1.4; }
</style></head><body>

<div class="cover">
  <div class="logo"><img src="${logo}" alt="PUMO Technovation"></div>
  <div class="dept">IT Department · Course Syllabus</div>
  <h1>${esc(c.name)}</h1>
  <div><span class="level">${lv.label}</span></div>
  <div class="learn">
    <h3>What you'll learn</h3>
    <div class="chips">${c.modules.slice(0, 14).map(m => `<span>${esc(m.title)}</span>`).join('')}${c.modules.length > 14 ? `<span>+${c.modules.length - 14} more</span>` : ''}</div>
  </div>
  <div class="stats">
    <div class="stat"><b>${esc(c.duration)}</b><span>Duration</span></div>
    <div class="stat"><b>${esc(c.hours)}</b><span>Total Hours</span></div>
    <div class="stat"><b>${c.modules.length}</b><span>Modules</span></div>
    <div class="stat"><b>${topicCount}</b><span>Topics</span></div>
  </div>
  <div class="foot">PUMO Technovation India Pvt Ltd · Theory + Practical sessions · 2-hour classes</div>
</div>

<div class="overview">
  <div class="kicker">${lv.label}</div>
  <h2>Course Roadmap</h2>
  <ol class="ov-list">${overview}</ol>
  <div class="facts">
    <div><b>${esc(c.duration)}</b>Program duration</div>
    <div><b>${esc(c.hours)} hrs</b>Guided learning hours</div>
    <div><b>Theory + Practical</b>Every session, 120 minutes</div>
  </div>
</div>

${modules}
</body></html>`;
}

(async () => {
  const filter = process.argv[2];
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  for (const c of courses) {
    if (!c.modules.length) { console.log('skip (no syllabus data):', c.name, c.level); continue; }
    if (filter && !c.slug.includes(filter)) continue;
    await page.setContent(render(c), { waitUntil: 'load', timeout: 120000 });
    // Web fonts are optional: wait briefly, fall back to Arial if offline.
    await Promise.race([page.evaluate('document.fonts.ready'), new Promise(r => setTimeout(r, 8000))]);
    const file = path.join(OUT_DIR, c.slug + '.pdf');
    await page.pdf({
      path: file, format: 'A4', printBackground: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:7.5pt;color:#94a3b8;padding:0 14mm;display:flex;justify-content:space-between;font-family:Arial">
        <span>PUMO Technovation · ${esc(c.name)} (${c.level})</span><span class="pageNumber"></span></div>`,
    });
    console.log('built', path.relative(ROOT, file), Math.round(fs.statSync(file).size / 1024) + ' KB');
  }
  await browser.close();
})();
