// Builds the upskilling site for /upskilling/: one home page, and one page for each
// day. No install of its own: plain Node.
//
//   node upskilling/build.mjs     -> upskilling/dist/, and upskilling/dist-code/
//
// dist-code/ has the students' code pages, one a game, served at /<game>-code/. They
// show the same code files, and never mention or link to /upskilling/.
//
// The text is in content/*.json and the code in content/code/. This repo is public, so
// trainer's guides and answer keys never go here.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(HERE, 'dist');
const read = (f) => fs.readFileSync(path.join(HERE, 'content', f), 'utf8');

// The program, in teaching order. One with a `sessions` file gets its pages. Each of
// its pages is a whole day, and `n` is the day's number. A day can have an `afternoon`
// (a list of tasks) and `alone` (parts that students do by themselves, so their own page
// shows them in full). `moved`: old page numbers, sent to the day that has them now.
// A script with `given` in the JSON is ready-made: students copy it, and don't type it.
// `settings`: no code, so its students' page has the settings instead (parts marked
// `student`; `studentTables`: only that many of the part's tables), at /<slug>/, under `goal`.
// A table cell that is just `_` is a box to type in. The browser remembers what's typed.
const GAMES = [
  { name: 'Build a World', days: 'Day 1', settings: true, slug: 'build-a-world', goal: 'Today you make a small island that a classmate can explore. Your trainer shows each step; the numbers are here.', sessions: 'build-a-world.json', files: 'build-a-world.unitypackage', about: 'You import it into your new project, after you make it. It has the explorer, the palms, the shells, the materials and a finished island.', what: 'The Unity Editor, a Terrain island, a hut in ProBuilder, light and post-processing. No code yet.' },
  { name: 'Tank Arena', days: 'Days 2 to 5', moved: { 1: 2, 6: 5 }, slug: 'tank-arena', sessions: 'tank-arena.json', files: 'tank-arena-files.zip', about: 'Unzip it. On Day 2, you copy `Sprites` and `Audio` into your project.', what: 'A 2D tank battle, seen from above: four rounds of enemies that see you and fire back.' },
  { name: 'Gate Guard', days: 'Days 6 to 10', moved: { 1: 6, 2: 7, 3: 7, 4: 8, 5: 9 }, slug: 'gate-guard', sessions: 'gate-guard.json', files: 'gate-guard-files.zip', about: 'Unzip it. On Day 6, you copy `Art` and `Audio` into your project.', what: 'A 3D tower defence: skeletons march on your gate, and you build the towers.' },
  { name: 'Juice Tycoon', days: 'Days 11 to 15', moved: { 1: 11, 2: 11, 3: 11, 4: 12, 5: 13, 6: 13, 7: 14, 8: 14, 9: 15, 10: 15 }, slug: 'juice-tycoon', sessions: 'juice-tycoon.json', files: 'juice-tycoon-start.zip', about: 'It\'s the Unity project you start from. Unzip it, then in Unity Hub: **Add → Add project from disk**. It needs Unity 6000.6.8f1.', what: 'A juice bar on the beach, for phones: make, sell, earn, and build the next bar.' },
  { name: 'Speed and Android', days: 'Day 16', settings: true, slug: 'speed-and-android', sessions: 'speed-and-android.json', files: 'busy-island.unitypackage', goal: 'Today you measure a slow island, make it faster, and put your own Juice Tycoon on a phone. Your trainer shows each step; the settings are here.', about: 'You import it into your Day 1 project, or into a new **Universal 3D** project. You also need your own Juice Tycoon from Day 15.', what: 'A slow island, measured and made faster with baked light, LOD and occlusion culling. Then Juice Tycoon on an Android phone.' },
  { name: 'Online Services', days: 'Day 17', what: 'Player accounts, online saves and leaderboards, with PlayFab.' },
  { name: 'Multiplayer', days: 'Days 18 and 19', what: 'Two players in one game, with Netcode for GameObjects.' },
  { name: 'XR', days: 'Day 20', what: 'Virtual and mixed reality.' },
  { name: 'Exam Practice', days: 'Day 21', what: 'Getting ready for the Unity Certified User exam.' },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const md = (s) => esc(s).replace(/\*\*`([^`]+)`\*\*/g, '<b><code>$1</code></b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const KEYWORDS = 'using|public|private|class|static|const|readonly|void|int|float|bool|string|return|if|else|for|foreach|while|in|new|true|false|null|get|set|out|this|typeof|yield';
const colour = (code) => esc(code).replace(new RegExp(`(//[^\\n]*)|(\\$?&quot;.*?&quot;)|\\b(${KEYWORDS})\\b`, 'g'),
  (m, c, s) => `<i class="${c ? 'c' : s ? 's' : 'k'}">${m}</i>`);

const page = (title, up, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title><link rel="stylesheet" href="${up}style.css"></head><body>${body}
<script>document.addEventListener('click',async(e)=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.closest('.code').querySelector('pre').textContent);b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}catch{b.textContent='Select it to copy'}})</script>${body.includes('<input') ? `<script>document.querySelectorAll('input[data-n]').forEach((i)=>{const k=location.pathname+i.dataset.n;try{i.value=localStorage.getItem(k)||'';i.addEventListener('input',()=>localStorage.setItem(k,i.value))}catch{}})</script>` : ''}
</body></html>`;

const image = (p, up) => (p.image ? `<img class="pic" src="${up}${p.image[0]}" alt="${esc(p.image[1])}">${p.image[2] ? `<p class="cap">${md(p.image[1])}</p>` : ''}` : '');
const list = (title, items, tag = 'ul') => (items?.length ? `<h3>${title}</h3><${tag}>${items.map((x) => `<li>${md(x)}</li>`).join('')}</${tag}>` : '');
const cell = (t, r, x) => (t[r][x] === '_' ? `<input data-n="${r}-${x}" inputmode="decimal" autocomplete="off" aria-label="${esc(`${t[r][0]}: ${t[0][x]}`)}">` : md(t[r][x]));
const table = (t) => (t ? `<div class="scroll"><table><tr>${t[0].map((c) => `<th>${md(c)}</th>`).join('')}</tr>${t.slice(1).map((r, i) => `<tr>${r.map((c, x) => `<td>${cell(t, i + 1, x)}</td>`).join('')}</tr>`).join('')}</table></div>` : '');
const name = (c) => `${esc(c.title)}${c.given ? '<span class="given">ready-made: copy it</span>' : ''}`;
const code = (c) => {
  const text = read(`code/${c.file}`).trimEnd();
  const box = `<div class="code"><div><b>${name(c)}</b><button data-copy>Copy</button></div><pre>${colour(text)}</pre></div>`;
  return text.split('\n').length > 30 ? `<details><summary>${name(c)}</summary>${box}</details>` : box;
};

// A game's files are served beside its code page: `root` is the way back to the site's root.
const download = (g, root) => {
  const mb = fs.statSync(path.join(HERE, 'files', g.files)).size / 1e6;
  return `<a class="next" href="${root}${g.settings ? g.slug : `${g.slug}-code`}/${g.files}" download>Download the files (${mb < 1 ? 'under 1' : Math.round(mb)} MB)</a>`;
};

const part = (p, up, box = code) => `<section><h2>${esc(p.title)}</h2>${list('Remember', p.ideas)}${list('Build', p.build, 'ol')}${image(p, up)}${p.pre ? `<pre class="map">${esc(p.pre)}</pre>` : ''}${table(p.table)}${(p.tables || []).map(table).join('')}${(p.code || []).map(box).join('')}${p.check ? `<p class="check"><b>Check:</b> ${md(p.check)}</p>` : ''}${list('If something goes wrong', p.fix)}</section>`;
const afternoon = (s, up, box) => (s.afternoon ? `<section class="home" id="afternoon-${s.n}"><h2>This afternoon, on your own</h2><ol>${s.afternoon.map((x) => `<li>${md(x)}</li>`).join('')}</ol></section>${(s.alone || []).map((p) => part(p, up, box)).join('')}` : '');
const homework = (s) => (s.homework ? `<section class="home"><h2>At home</h2><p>${md(s.homework)}</p></section>` : '');

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(HERE, 'site'), DIST, { recursive: true });

for (const g of GAMES.filter((x) => x.sessions)) {
  const sessions = JSON.parse(read(g.sessions));
  const nav = (n) => `<nav class="tabs" aria-label="Days">${sessions.map((s) => `<a href="../${s.n}/"${s.n === n ? ' aria-current="page"' : ''}>Day ${s.n}<span class="full">. ${esc(s.title)}</span></a>`).join('')}</nav>`;
  g.list = `<ol class="sessions" start="${sessions[0].n}">${sessions.map((s) => `<li><a href="${g.slug}/${s.n}/"><b>${esc(s.title)}</b><span>${esc(s.result)}</span></a></li>`).join('')}</ol>`;
  for (const s of sessions) {
    const next = sessions.find((x) => x.n === s.n + 1);
    const dir = path.join(DIST, g.slug, String(s.n));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(`${s.title}: ${sessions.length > 1 ? `${g.name}, ` : ''}Day ${s.n}`, '../../', `<header><div class="in">
<p class="crumb"><a href="../../">Upskilling</a> / ${esc(g.name)}</p><h1>${esc(s.title)}</h1><p class="goal">Day ${s.n}. By the end: ${esc(s.result[0].toLowerCase() + s.result.slice(1))}.</p>${sessions.length > 1 ? nav(s.n) : ''}</div></header>
<main class="in">${s === sessions[0] ? `<section class="home"><h2>Before you start</h2><p>${md(g.about)}</p><p>${download(g, '../../../')}</p>${g.settings ? `<p><a href="../../../${g.slug}/">The students' page, with the same tables</a></p>` : ''}</section>` : ''}${s.parts.map((p) => part(p, '../../')).join('')}
${afternoon(s, '../../')}${homework(s)}
${next ? `<p><a class="next" href="../${next.n}/">Day ${next.n}: ${esc(next.title)}</a></p>` : ''}</main>`));
  }
  for (const [from, to] of Object.entries(g.moved || {})) {
    fs.mkdirSync(path.join(DIST, g.slug, from), { recursive: true });
    fs.writeFileSync(path.join(DIST, g.slug, from, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Moved</title><meta http-equiv="refresh" content="0;url=../${to}/"><a href="../${to}/">This page is now Day ${to}</a>`);
  }
}

// The students' code pages: only the code, day by day.
const CODE = path.join(HERE, 'dist-code');
fs.rmSync(CODE, { recursive: true, force: true });
for (const g of GAMES.filter((x) => x.sessions && !x.settings)) {
  const sessions = JSON.parse(read(g.sessions));
  const dir = path.join(CODE, `${g.slug}-code`);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(path.join(HERE, 'site', 'style.css'), path.join(dir, 'style.css'));
  fs.copyFileSync(path.join(HERE, 'files', g.files), path.join(dir, g.files));
  const block = (c) => {
    const text = read(`code/${c.file}`).trimEnd();
    const lines = text.split('\n').length;
    const pre = `<pre>${colour(text)}</pre>`;
    return `<div class="code"><div><b>${name(c)}</b><button data-copy>Copy</button></div>${lines > 30 ? `<details><summary>Show the code (${lines} lines)</summary>${pre}</details>` : pre}</div>`;
  };
  fs.writeFileSync(path.join(dir, 'index.html'), page(`${g.name}: the code`, '', `<header><div class="in"><h1>${esc(g.name)}: the code</h1>
<p class="goal">In the order you build it. Copy a script, then replace everything in your file with it, unless its title says where to add it. Each day ends with what you do on your own.</p>
<p>${download(g, '../')}</p><p class="about">${md(g.about)}</p>
<nav class="tabs" aria-label="Days">${sessions.map((s) => `<a href="#day-${s.n}">Day ${s.n}</a>`).join('')}</nav></div></header>
<main class="in">${sessions.map((s) => `<section id="day-${s.n}"><h2>Day ${s.n}: ${esc(s.title)}</h2>${s.parts.filter((p) => p.code).map((p) => `<h3>${esc(p.title)}</h3>${p.code.map(block).join('')}`).join('')}</section>${afternoon(s, '', block)}${homework(s)}`).join('')}</main>`));
}

// The students' settings page, for a day with no code: the tables, and the afternoon's work.
for (const g of GAMES.filter((x) => x.settings)) {
  const [s] = JSON.parse(read(g.sessions));
  const dir = path.join(CODE, g.slug);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['style.css', ...s.parts.filter((p) => p.student && p.image).map((p) => p.image[0])]) fs.copyFileSync(path.join(HERE, 'site', f), path.join(dir, f));
  fs.copyFileSync(path.join(HERE, 'files', g.files), path.join(dir, g.files));
  fs.writeFileSync(path.join(dir, 'index.html'), page(g.name, '', `<header><div class="in"><h1>${esc(g.name)}</h1>
<p class="goal">${esc(g.goal)}</p>
<p>${download(g, '../')}</p><p class="about">${md(g.about)}</p></div></header>
<main class="in">${s.parts.filter((p) => p.student).map((p) => `<section><h2>${esc(p.title)}</h2>${image(p, '')}${(p.tables || []).slice(0, p.studentTables).map(table).join('')}</section>`).join('')}${afternoon(s, '')}${homework(s)}</main>`));
}

fs.writeFileSync(path.join(DIST, 'index.html'), page('Unity upskilling', '', `<header class="front"><div class="in"><div><h1>From programmer to Unity developer</h1>
<p class="goal">You already know how to code. In 24 days you build a world and three games, take one online, and make a game of your own.</p><a class="next" href="build-a-world/1/">Start with Day 1</a></div><img src="build-a-world.jpg" alt="Day 1's island from above: a hill with a tower, a hut, and palms on the beach"></div></header>
<main class="in">${GAMES.map((g) => `<section${g.sessions ? '' : ' class="soon"'}><h2>${g.days}: ${esc(g.name)}</h2><p>${esc(g.what)}${g.sessions ? '' : ' <span>Pages coming later.</span>'}</p>${g.list || ''}${g.files ? `<p class="give">${download(g, '../')} <a href="../${g.settings ? g.slug : `${g.slug}-code`}/">The ${g.settings ? '' : 'code '}page to give students</a></p>` : ''}</section>`).join('')}
<section class="soon"><h2>Days 22 to 24: Your own game</h2><p>The capstone: your idea, from a plan to a finished game and a presentation.</p></section></main>`));
console.log(`upskilling: ${fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html')).length} pages`);
