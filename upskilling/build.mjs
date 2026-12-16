// Builds the upskilling site for /upskilling/: one home page, and one page for each
// class session. No install of its own: plain Node.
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

// The program's games, in teaching order. One with a `sessions` file gets its pages.
const GAMES = [
  { name: 'Tank Arena', slug: 'tank-arena', sessions: 'tank-arena.json', files: 'tank-arena-files.zip', about: 'Unzip it. In session 1, you copy `Sprites` and `Audio` into your project.', what: 'A 2D tank battle, seen from above: four rounds of enemies that see you and fire back.' },
  { name: 'Gate Guard', slug: 'gate-guard', sessions: 'gate-guard.json', files: 'gate-guard-files.zip', about: 'Unzip it. In session 1, you copy `Art` and `Audio` into your project.', what: 'A 3D tower defence: skeletons march on your gate, and you build the towers.' },
  { name: 'Juice Tycoon', slug: 'juice-tycoon', sessions: 'juice-tycoon.json', files: 'juice-tycoon-start.zip', about: 'It\'s the Unity project you start from. Unzip it, then in Unity Hub: **Add → Add project from disk**. It needs Unity 6000.6.8f1.', what: 'A juice bar on the beach, for phones: make, sell, earn, and build the next bar.' },
  { name: 'Arena Online', what: 'The arena of a multiplayer game, built now and taken online at the end.' },
  { name: 'Card Table', what: 'A mobile card game, with tests, an editor tool and an Android build.' },
  { name: 'Juice Tycoon Online', what: 'The full juice bar, with online saves, leaderboards and messages.' },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const md = (s) => esc(s).replace(/\*\*`([^`]+)`\*\*/g, '<b><code>$1</code></b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const KEYWORDS = 'using|public|private|class|static|const|readonly|void|int|float|bool|string|return|if|else|for|foreach|while|in|new|true|false|null|get|set|out|this|typeof|yield';
const colour = (code) => esc(code).replace(new RegExp(`(//[^\\n]*)|(\\$?&quot;.*?&quot;)|\\b(${KEYWORDS})\\b`, 'g'),
  (m, c, s) => `<i class="${c ? 'c' : s ? 's' : 'k'}">${m}</i>`);

const page = (title, up, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title><link rel="stylesheet" href="${up}style.css"></head><body>${body}
<script>document.addEventListener('click',async(e)=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.closest('.code').querySelector('pre').textContent);b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}catch{b.textContent='Select it to copy'}})</script>
</body></html>`;

const list = (title, items, tag = 'ul') => (items?.length ? `<h3>${title}</h3><${tag}>${items.map((x) => `<li>${md(x)}</li>`).join('')}</${tag}>` : '');
const table = (t) => (t ? `<div class="scroll"><table><tr>${t[0].map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${t.slice(1).map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : '');
const code = (c) => {
  const text = read(`code/${c.file}`).trimEnd();
  const box = `<div class="code"><div><b>${esc(c.title)}</b><button data-copy>Copy</button></div><pre>${colour(text)}</pre></div>`;
  return text.split('\n').length > 30 ? `<details><summary>${esc(c.title)}</summary>${box}</details>` : box;
};

// A game's files are served beside its code page: `root` is the way back to the site's root.
const download = (g, root) => {
  const mb = fs.statSync(path.join(HERE, 'files', g.files)).size / 1e6;
  return `<a class="next" href="${root}${g.slug}-code/${g.files}" download>Download the files (${mb < 1 ? 'under 1' : Math.round(mb)} MB)</a>`;
};

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(HERE, 'site'), DIST, { recursive: true });

for (const g of GAMES.filter((x) => x.sessions)) {
  const sessions = JSON.parse(read(g.sessions));
  g.count = sessions.length;
  const nav = (n) => `<nav class="tabs" aria-label="Sessions">${sessions.map((s) => `<a href="../${s.n}/"${s.n === n ? ' aria-current="page"' : ''}>${s.n}<span class="full">. ${esc(s.title)}</span></a>`).join('')}</nav>`;
  g.list = `<ol class="sessions">${sessions.map((s) => `<li><a href="${g.slug}/${s.n}/"><b>${esc(s.title)}</b><span>${esc(s.result)}</span></a></li>`).join('')}</ol>`;
  for (const s of sessions) {
    const next = sessions.find((x) => x.n === s.n + 1);
    const dir = path.join(DIST, g.slug, String(s.n));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(`${s.title}: ${g.name}, session ${s.n}`, '../../', `<header><div class="in">
<p class="crumb"><a href="../../">Upskilling</a> / ${esc(g.name)}</p><h1>${esc(s.title)}</h1><p class="goal">Session ${s.n}. By the end: ${esc(s.result[0].toLowerCase() + s.result.slice(1))}.</p>${nav(s.n)}</div></header>
<main class="in">${s.n === 1 ? `<section class="home"><h2>Before you start</h2><p>${md(g.about)}</p><p>${download(g, '../../../')}</p></section>` : ''}${s.parts.map((p) => `<section><h2>${esc(p.title)}</h2>${list('Remember', p.ideas)}${list('Build', p.build, 'ol')}${p.pre ? `<pre class="map">${esc(p.pre)}</pre>` : ''}${table(p.table)}${(p.tables || []).map(table).join('')}${(p.code || []).map(code).join('')}${p.check ? `<p class="check"><b>Check:</b> ${md(p.check)}</p>` : ''}${list('If something goes wrong', p.fix)}</section>`).join('')}
${s.homework ? `<section class="home"><h2>Before next time</h2><p>${md(s.homework)}</p></section>` : ''}
${next ? `<p><a class="next" href="../${next.n}/">Session ${next.n}: ${esc(next.title)}</a></p>` : ''}</main>`));
  }
}

// The students' code pages: only the code, session by session.
const CODE = path.join(HERE, 'dist-code');
fs.rmSync(CODE, { recursive: true, force: true });
for (const g of GAMES.filter((x) => x.sessions)) {
  const sessions = JSON.parse(read(g.sessions));
  const dir = path.join(CODE, `${g.slug}-code`);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(path.join(HERE, 'site', 'style.css'), path.join(dir, 'style.css'));
  fs.copyFileSync(path.join(HERE, 'files', g.files), path.join(dir, g.files));
  const block = (c) => {
    const text = read(`code/${c.file}`).trimEnd();
    const lines = text.split('\n').length;
    const pre = `<pre>${colour(text)}</pre>`;
    return `<div class="code"><div><b>${esc(c.title)}</b><button data-copy>Copy</button></div>${lines > 30 ? `<details><summary>Show the code (${lines} lines)</summary>${pre}</details>` : pre}</div>`;
  };
  fs.writeFileSync(path.join(dir, 'index.html'), page(`${g.name}: the code`, '', `<header><div class="in"><h1>${esc(g.name)}: the code</h1>
<p class="goal">In the order you build it. Copy a script, then replace everything in your file with it, unless its title says where to add it.</p>
<p>${download(g, '../')}</p><p class="about">${md(g.about)}</p>
<nav class="tabs" aria-label="Sessions">${sessions.map((s) => `<a href="#session-${s.n}">Session ${s.n}</a>`).join('')}</nav></div></header>
<main class="in">${sessions.map((s) => `<section id="session-${s.n}"><h2>Session ${s.n}: ${esc(s.title)}</h2>${s.parts.filter((p) => p.code).map((p) => `<h3>${esc(p.title)}</h3>${p.code.map(block).join('')}`).join('')}</section>`).join('')}</main>`));
}

fs.writeFileSync(path.join(DIST, 'index.html'), page('Unity upskilling', '', `<header class="front"><div class="in"><div><h1>From programmer to Unity developer</h1>
<p class="goal">You already know how to code. In 210 hours you build six games, then one of your own.</p><a class="next" href="tank-arena/1/">Start with Tank Arena</a></div><img src="tank-arena.jpg" alt="Tank Arena: the player's tank in a sandy arena"></div></header>
<main class="in">${GAMES.map((g) => `<section${g.sessions ? '' : ' class="soon"'}><h2>${esc(g.name)}</h2><p>${esc(g.what)}${g.sessions ? ` ${g.count} sessions of 3 hours.` : ' <span>Pages coming later.</span>'}</p>${g.list || ''}${g.files ? `<p class="give">${download(g, '../')} <a href="../${g.slug}-code/">The code page to give students</a></p>` : ''}</section>`).join('')}
<section class="soon"><h2>Your own game</h2><p>The capstone: your idea, from a plan to a finished game and a presentation.</p></section></main>`));
console.log(`upskilling: ${fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html')).length} pages`);
