/* Run after: npm install --prefix build/browser-check playwright
 * npx --prefix build/browser-check playwright install chromium
 * node tools/audit_site.cjs                  every part, at most four browsers at once
 * node tools/audit_site.cjs --part=audio     one part (or several: --part=audio,cards)
 * Optional: PLAYWRIGHT_CHROMIUM_EXECUTABLE points to an existing Chromium.
 *
 * It checks the built site/ (run `npm run build` in web/ first), and writes to build/audit/.
 * A part is an independent script: its own static server, browser and storage. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const site = path.resolve(__dirname, '../site');
const out = path.resolve(__dirname, '../build/audit');
const AT_ONCE = 4;

// ------------------------------------------------------------------ the course
const data = {};
vm.runInNewContext(fs.readFileSync(path.join(site, 'data/content.js'), 'utf8'), { window: data });
vm.runInNewContext(fs.readFileSync(path.join(site, 'data/ar.js'), 'utf8'), { window: data });
const en = JSON.parse(JSON.stringify(data.TARTEEL)), ar = JSON.parse(JSON.stringify(data.TARTEEL_AR));
const edition = { en, ar };
const lessonIds = en.levels.flatMap(l => l.lessons);
const signIds = en.symbols.flatMap(g => g.items.map(i => i.id));
const ruleIds = en.levels.filter(l => l.level <= 6).flatMap(l => l.lessons);
const TYPES = ['r', 'i', 'c', 's', 'k'];
const only = type => Object.fromEntries(TYPES.map(t => [t, t === type]));
const emptyState = settings => ({ cards: {}, lessons: {}, days: {}, settings: settings || {} });
const dayKey = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ------------------------------------------------------------------ server and browser helpers
/* No byte ranges on purpose: plenty of static hosts cannot serve them. */
function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(site, decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html');
    if (!file.startsWith(site + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404).end(); return; }
      const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream'); res.end(body);
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

async function launch() {
  const { chromium } = require('../build/browser-check/node_modules/playwright');
  // Audio may start without a click, and the microphone is a generated tone: both only for these checks.
  return chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'], ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) });
}

/** A fresh profile whose page errors, console errors and failed requests are collected in env.errors. */
async function open(env, options = {}, { quietConsole = false } = {}) {
  const context = await env.browser.newContext(options);
  const page = await context.newPage();
  page.on('pageerror', error => env.errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) env.errors.push(`${response.status()} ${response.url()}`); });
  if (!quietConsole) page.on('console', message => { if (message.type() === 'error') env.errors.push('console: ' + message.text()); });
  return { context, page };
}

/** Let React render, the fonts arrive and a frame be drawn. */
const settle = page => page.evaluate(async () => {
  await new Promise(r => setTimeout(r, 0));
  await document.fonts.ready;
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 4)));
  // A sheet still sliding in is not yet where it will be.
  await Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().endTime !== Infinity).map(a => a.finished.catch(() => {})));
});
async function go(page, route) {
  await page.evaluate(hash => { location.hash = hash; }, '#' + route);
  await settle(page);
}
/** Start again with this stored state, on this route. replaceState, not location.hash: the running app
 *  would react to a hash change and could write its own state over the one being planted. */
async function restart(page, state, route) {
  await page.evaluate(({ state, route }) => {
    if (state === null) localStorage.removeItem('tarteel.v1');
    else if (state !== undefined) localStorage.setItem('tarteel.v1', typeof state === 'string' ? state : JSON.stringify(state));
    history.replaceState(null, '', '#' + route);
  }, { state, route });
  await page.reload();
  await settle(page);
}
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('tarteel.v1')));
const lang = page => page.evaluate(() => document.documentElement.lang);
const primary = '[data-slot="button"][data-variant="default"]';

/* A card's controls ignore input for 400 ms after the card or its side appears, so that a double
 * tap cannot grade a card unseen (the "taps" part checks that). Wait it out like a person would. */
const PAUSE = 450;
async function press(page, target) {
  await page.waitForTimeout(PAUSE);
  await (typeof target === 'string' ? page.locator(target).first() : target).click();
}
/** The focus layout's "More" menu: "search", "language" or "theme". */
async function viaMore(page, act) {
  await page.locator('.focus-more').click();
  await page.locator(`[role="menu"] [data-act="${act}"]`).click();
  await page.locator('[role="menu"]').waitFor({ state: 'detached' });
}

// ------------------------------------------------------------------ data and build (no browser)
function checkData(env) {
  assert.ok(!fs.existsSync(path.join(site, 'downloads')), 'Anki packages live outside the website');
  assert.ok(!fs.existsSync(path.join(site, 'data/downloads.js')), 'The website has no download manifest');
  assert.deepEqual(ar.cards.map(c => c.id), en.cards.map(c => c.id));
  assert.deepEqual(ar.decks.map(c => c.cards), en.decks.map(c => c.cards));
  for (const [id, frag] of Object.entries(en.frags)) {
    for (const field of ['html', 'plain', 'audio', 'surah', 'ayah', 'page']) assert.equal(ar.frags[id][field], frag[field]);
    assert.ok(fs.existsSync(path.join(site, frag.audio)), `Missing audio: ${frag.audio}`);
  }
  for (const lesson of Object.values(ar.lessons)) {
    for (const value of [lesson.title, lesson.summary, ...lesson.explain, ...lesson.how]) assert.ok(/[\u0600-\u06ff]/.test(value));
  }
  for (const card of ar.cards.filter(c => c.t === 'c')) {
    assert.ok(/[\u0600-\u06ff]/.test(card.q));
    assert.ok(/[\u0600-\u06ff]/.test(card.a));
  }
  for (const deck of en.decks) for (const id of deck.cards) assert.ok(en.cards.some(c => c.id === id));
  // Word timings: one span per word, in order, inside the clip, and the same in both editions.
  for (const [id, frag] of Object.entries(en.frags)) {
    const t = frag.timing;
    assert.ok(t && t.dur > 0, `No timing: ${id}`);
    assert.ok(t.words.length >= 2, `Audio example needs at least two words: ${id}`);
    if (frag.ayah_end) {
      assert.equal(frag.ayah_end, frag.ayah + 1);
      assert.ok(frag.whole_verse && t.words.length <= 5, `Verse pair should have at most five words: ${id}`);
      assert.equal(ar.frags[id].ayah_end, frag.ayah_end);
    }
    assert.equal(t.words.length, frag.words[1] - frag.words[0] + 1, `Timing count: ${id}`);
    t.words.forEach((w, i) => assert.ok(w[0] >= 0 && w[0] <= w[1] && w[1] <= t.dur && (!i || t.words[i - 1][0] <= w[0]), `Timing order: ${id}`));
    assert.deepEqual(ar.frags[id].timing, t);
  }
  env.log(`Course data: ${Object.keys(en.lessons).length} lessons, ${en.cards.length} cards, ${Object.keys(en.frags).length} fragments`);

  // The release is stamped for the files as they are now (the same digest as tools/build_site.py).
  const digest = buffer => crypto.createHash('sha1').update(Buffer.from(buffer.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')).digest('hex').slice(0, 10);
  const html = fs.readFileSync(path.join(site, 'index.html'));
  const assets = [...html.toString('utf8').matchAll(/(?:href|src)="((?:css|js|data)\/[^"?]+)(?:\?v=([^"]*))?"/g)];
  assert.ok(assets.length >= 8, 'index.html names its scripts and stylesheets');
  for (const [, file, version] of assets) assert.equal(version, digest(fs.readFileSync(path.join(site, file))), 'Stale ?v= stamp: ' + file);
  const worker = fs.readFileSync(path.join(site, 'sw.js'), 'utf8');
  assert.equal(/const VERSION = '([^']*)'/.exec(worker)[1], digest(html), 'sw.js VERSION does not match index.html');
  // Python orders paths without regard to case on Windows.
  const fold = s => process.platform === 'win32' ? s.toLowerCase() : s;
  const media = ['audio', 'fonts', 'img'].flatMap(folder => fs.readdirSync(path.join(site, folder)).sort((a, b) => fold(a) < fold(b) ? -1 : 1).map(f => `${folder}/${f}:${fs.statSync(path.join(site, folder, f)).size};`)).join('');
  assert.equal(/const MEDIA_VERSION = '([^']*)'/.exec(worker)[1], digest(Buffer.from(media, 'utf8')), 'sw.js MEDIA_VERSION does not match the media');
  env.log(`Release stamps: ${assets.length} assets and the service worker are current`);
}

// ------------------------------------------------------------------ every route, width and theme
const routes = [
  '/', '/learn', ...en.levels.map(l => '/learn/' + l.level),
  '/practice', '/practice/all?mine', '/practice/all?all', ...['all', 'level-0', 'level-5', 'symbols', 'colors', 'symbols-stop-signs', 'lesson-idhhar', 'lesson-surah-112'].map(d => '/practice/' + d),
  ...TYPES.map(t => '/practice/drill/' + t),
  '/reference/rules', ...ruleIds.map(id => '/reference/rules?rule=' + id), '/reference/signs', ...signIds.map(id => '/reference/signs/' + id), '/reference/colors',
  '/settings', '/about',
  ...lessonIds.flatMap(id => ['learn', 'see', 'try'].map(s => `/lesson/${id}/${s}`)),
];
/* Latin words that belong in the Arabic edition: names of sources, fonts and libraries, key names,
 * and the nonsense the audit itself types into the search. */
const LATIN_OK = /Anki|Quran\.com|EveryAyah\.com|IBM Plex Sans Arabic|DM Sans|DM Mono|SIL Open Font License|React|shadcn\/ui|Radix|Lucide|\bMIT\b|\bISC\b|Ctrl K|\bEsc\b|zzzz/g;

/** Untranslated text, and anything wider than the screen: the whole page, shell and sheets included. */
const inspect = page => page.evaluate(() => {
  const clientWidth = document.documentElement.clientWidth;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), english = [];
  let n;
  while ((n = walker.nextNode())) {
    const parent = n.parentElement;
    if (/[a-z]{3}/i.test(n.textContent) && parent.getClientRects().length && !parent.closest('script,style,noscript,[lang="en"]')) english.push(n.textContent.trim());
  }
  for (const e of document.body.querySelectorAll('[aria-label], [title], [placeholder]')) {
    if (!e.getClientRects().length || e.closest('[lang="en"]')) continue;
    for (const a of ['aria-label', 'title', 'placeholder']) if (/[a-z]{3}/i.test(e.getAttribute(a) || '')) english.push(e.getAttribute(a));
  }
  // A strip that scrolls sideways on purpose may hold more than a screen; its own box is still checked.
  const scrolled = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/(auto|scroll)/.test(getComputedStyle(x).overflowX)) return true; return false; };
  const wide = [...document.body.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > clientWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'absolute' && !scrolled(e); }).map(e => e.tagName + '.' + e.getAttribute('class'));
  if (document.documentElement.scrollWidth > clientWidth + 1 || window.scrollX !== 0) wide.push('document');
  return { english, wide: wide.slice(0, 5), crashed: /Something went wrong|حدث خطأ|Could not load|تعذر تحميل/.test(document.body.innerText), empty: !document.querySelector('#app')?.textContent.trim() };
});

async function checkRoutes(env, language) {
  const { context, page } = await open(env, { reducedMotion: 'reduce' });
  await page.goto(env.base + '?lang=' + language);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('html').getAttribute('dir'), language === 'ar' ? 'rtl' : 'ltr');
  // Deck listings and package downloads are not part of the website.
  for (const route of ['/', '/about', '/practice', '/learn', '/reference', '/settings']) {
    await go(page, route);
    assert.equal(await page.locator('a[href*="downloads/"], .deck').count(), 0);
    assert.doesNotMatch(await page.locator('body').innerText(), /Anki|\bdecks?\b/i);
  }
  const untranslated = new Map(), overflow = [];
  let checked = 0;
  const check = async (route, width, theme) => {
    const result = await inspect(page);
    assert.ok(!result.crashed && !result.empty, `${route} did not render`);
    if (language === 'ar') result.english.filter(t => /[a-z]{3}/i.test(t.replace(LATIN_OK, ''))).forEach(t => untranslated.set(t, route));
    if (result.wide.length) overflow.push({ language, width, theme, route, elements: result.wide });
    checked++;
  };
  const planted = async (state, route) => { await restart(page, state, route); };
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['light', 'dark']) {
      await planted(emptyState({ theme }), '/');
      for (const route of routes) {
        await go(page, route);
        assert.equal(await page.evaluate(() => location.hash), '#' + route, 'Unexpected redirect');
        await check(route, width, theme);
      }
      // Screens that need something stored or something open.
      const returning = emptyState({ theme });
      for (const id of lessonIds.slice(0, 7)) returning.lessons[id] = { done: true, at: Date.now() - 1000 };
      returning.cards[en.cards.find(c => c.t === 'c').id] = { ef: 2.5, iv: 1, reps: 1, lapses: 0, due: 1 };
      returning.days[dayKey(0)] = { reviews: 6, fresh: 2, again: 1 };
      returning.days[dayKey(1)] = { reviews: 9, fresh: 3 };
      await planted(returning, '/');
      await check('/ (returning)', width, theme);
      const complete = emptyState({ theme });
      for (const id of lessonIds) complete.lessons[id] = { done: true };
      await planted(complete, '/');
      await check('/ (course complete)', width, theme);
      await go(page, '/learn');
      await page.locator('#lesson-search').fill('zzzz');
      await check('/learn (no match)', width, theme);
      await go(page, '/lesson/iqlab/see');
      await page.locator('.color-key-button').first().click();
      await page.locator('[role="dialog"] .color-list').waitFor();
      await settle(page);
      await check('color key sheet', width, theme);
      await page.keyboard.press('Escape');
      await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
      await page.locator('.focus-more').click();
      await page.locator('[role="menu"]').waitFor();
      await settle(page);
      await check('More menu', width, theme);
      await page.keyboard.press('Escape');
      await page.locator('[role="menu"]').waitFor({ state: 'detached' });
      for (const query of ['', 'ikhfa', 'م', 'zzzz']) {
        await page.keyboard.press('Control+k');
        await page.locator('[role="dialog"] input').fill(query);
        await settle(page);
        await check(`search “${query}”`, width, theme);
        await page.keyboard.press('Escape');
        await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
      }
    }
  }
  await context.close();
  env.results = { pagesChecked: checked, untranslated: [...untranslated].map(([text, route]) => ({ text, route })), overflow };
  env.log(`${language}: ${checked} page checks over ${routes.length} routes × 390/1280 × light/dark; ${overflow.length} overflow, ${untranslated.size} untranslated`);
  assert.deepEqual({ overflow: overflow.slice(0, 10), untranslated: env.results.untranslated.slice(0, 20) }, { overflow: [], untranslated: [] }, 'Horizontal overflow, or untranslated Arabic interface text');
}

// ------------------------------------------------------------------ no text of a lesson is lost
async function checkContent(env) {
  const { context, page } = await open(env, { reducedMotion: 'reduce' });
  await page.goto(env.base);
  const squeeze = s => s.replace(/\s+/g, ' ').trim();
  const missing = [];
  let fields = 0;
  /** Open whatever is folded, then read only what is really on screen. */
  const read = async () => {
    await page.locator('#app summary').evaluateAll(list => list.forEach(s => { if (!s.parentElement.open) s.click(); }));
    await page.locator('#app button[aria-expanded="false"]').evaluateAll(list => list.forEach(b => b.click()));
    await settle(page);
    return squeeze(await page.evaluate(() => document.querySelector('.focus-shell').innerText));
  };
  for (const language of ['en', 'ar']) {
    const course = edition[language], legend = Object.fromEntries(course.legend.map(c => [c.id, c]));
    await page.goto(env.base + '?lang=' + language);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const id of lessonIds) {
        const l = course.lessons[id];
        const exampleText = e => [course.frags[e.f].gloss, e.note];
        const first = l.examples[0] || l.showcase[0];
        const level = course.levels.find(x => x.level === l.level);
        // Every step says where it sits and what the rule means (in Arabic the meaning is often the summary).
        const where = [level.title, l.meaning];
        const expected = {
          learn: [level.title, l.title, l.arabic, l.meaning, l.summary, ...l.explain, ...l.how, ...l.tips, ...l.mistakes,
            l.letters && l.letters_label, l.letters, l.counts !== '—' && l.counts, l.spot,
            ...l.colors.map(c => legend[c].name), ...(first ? exampleText(first) : [])],
          see: [l.title, ...where, ...[...l.examples, ...l.showcase].flatMap(exampleText)],
          try: [l.title, ...where],
        };
        for (const [step, values] of Object.entries(expected)) {
          await go(page, `/lesson/${id}/${step}`);
          const text = await read();
          for (const value of values.filter(Boolean)) {
            fields++;
            if (!text.includes(squeeze(value))) missing.push({ language, width, id, step, value: value.slice(0, 60) });
          }
          assert.equal(await page.locator('.lesson-context a').getAttribute('href'), '#/learn/' + l.level, id);
          if (step === 'see') assert.equal(await page.locator('#app .verse').count(), l.examples.length + l.showcase.length, `${id}: every example has its verse`);
        }
      }
    }
  }
  await context.close();
  env.log(`Lesson text: ${fields} fields found on screen for ${lessonIds.length} lessons × 2 languages × 2 widths; ${missing.length} missing`);
  assert.deepEqual(missing.slice(0, 10), [], 'Lesson text missing from its step');
}

// ------------------------------------------------------------------ sittings and card types
async function checkCards(env) {
  for (const language of ['en', 'ar']) {
    const { context, page } = await open(env);
    await page.goto(env.base + '?lang=' + language);
    await page.setViewportSize({ width: 1280, height: 900 });
    // Completing a session disables grading keys; restart still works.
    await restart(page, emptyState({ newPerDay: 1, types: { c: true } }), '/practice/lesson-welcome-colors');
    await press(page, 'button[data-act="flip"]');
    await press(page, '[data-grade="2"]');
    await page.locator('[data-act="again-session"]').waitFor();
    const completedState = await page.evaluate(() => localStorage.getItem('tarteel.v1'));
    await page.keyboard.press('1'); await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => localStorage.getItem('tarteel.v1')), completedState);
    await press(page, '[data-act="again-session"]');
    await page.locator('button[data-act="flip"]').waitFor();
    // Every flashcard type: front, answer, grade, and subsequent card.
    for (const [type, deck] of [['r', 'lesson-surah-112'], ['i', 'lesson-idhhar'], ['c', 'lesson-welcome-colors'], ['s', 'symbols'], ['k', 'colors']]) {
      await restart(page, emptyState({ mode: 'free', types: only(type) }), '/practice/' + deck);
      await page.locator('.flash').waitFor();
      // The question side never gives the answer away: no audio, no tappable words.
      assert.equal(await page.locator('.flash [data-audio], .flash [data-echo], .flash .verse.can-tap').count(), 0, 'Question side of ' + type);
      await press(page, type === 'i' ? '[data-opt]' : 'button[data-act="flip"]');
      if (language === 'ar') {
        const answer = await page.locator('body').innerText();
        assert.ok(!/Show answer|Listen|Correct!|Not quite|This is|Which|What is|Lesson:/.test(answer), answer);
      }
      const audio = page.locator('[data-audio]').first();
      if (type === 'r' || type === 'i') assert.ok(await audio.count(), 'A recitation can be heard: ' + type);
      if (await audio.count()) { await audio.click(); await page.waitForTimeout(30); assert.ok(await page.locator('#player').evaluate(p => !!p.currentSrc)); }
      await press(page, type === 'i' ? '[data-act="continue"]' : '[data-grade="2"]');
      await page.locator('button[data-act="flip"], [data-opt]:not([disabled]), .done-screen').first().waitFor();
      assert.equal(Object.keys((await stored(page)).cards).length, 1, 'The grade is stored: ' + type);
    }
    // Filtered cards must never complete a lesson.
    await restart(page, { settings: { types: { c: false, r: false, i: false, s: false, k: false } } }, '/lesson/harakat/try');
    assert.ok(await page.locator('#app').innerText().then(t => /No cards match|لا تطابق/.test(t)));
    assert.ok(!(await stored(page)).lessons.harakat.done);
    // Completed course. CHANGED: the old home hero sent a finished learner back to #/path. Today's plan now
    // offers a review as its one primary button (#/practice/all?mine, which after the course is every
    // card the plain review has) and links to the course (#/learn).
    const all = emptyState({});
    for (const id of lessonIds) all.lessons[id] = { done: true };
    await restart(page, all, '/');
    assert.equal(await page.locator('#plan-title').innerText(), language === 'ar' ? 'أكملت المنهج' : 'Course complete');
    assert.ok(await page.locator('.today-plan a[href="#/learn"]').isVisible());
    assert.deepEqual(await page.locator('.today-plan ' + primary).evaluateAll(list => list.map(a => a.getAttribute('href'))), ['#/practice/all?mine']);
    // ... and switching language retains route and progress.
    await page.locator('#btn-language').click();
    await page.waitForLoadState('load');
    assert.equal(await page.locator('html').getAttribute('lang'), language === 'ar' ? 'en' : 'ar');
    assert.ok(['', '#/'].includes(await page.evaluate(() => location.hash)));
    assert.equal(Object.values((await stored(page)).lessons).filter(l => l.done).length, 52);
    if (language === 'en') {
      fs.mkdirSync(out, { recursive: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
      await page.screenshot({ path: path.join(out, 'arabic-mobile.png'), fullPage: true });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; location.hash = '/lesson/idhhar/learn'; });
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(out, 'arabic-lesson.png'), fullPage: true });
    }
    await context.close();
    env.log(`${language}: keys dead after a session, five card types, filtered lesson unfinished, course complete`);
  }
}

// ------------------------------------------------------------------ language switch and settings
/** Every settings click must act exactly once, however often the page was visited.
 *  CHANGED: the toggles moved from the practice page to #/settings; the due count stayed on #/practice. */
async function checkSettings(env, page) {
  await page.evaluate(id => {
    const state = JSON.parse(localStorage.getItem('tarteel.v1')) || { cards: {}, lessons: {}, days: {}, settings: {} };
    state.cards = { [id]: { due: 0, reps: 1 } };
    state.settings = { ...state.settings, types: { r: true, i: true, c: true, s: true, k: true } };
    localStorage.setItem('tarteel.v1', JSON.stringify(state));
  }, en.cards.find(c => c.t === 'c').id);
  await page.reload();
  for (let visit = 0; visit < 3; visit++) {
    await go(page, '/learn');
    await page.locator('#lesson-search').waitFor();
    await go(page, '/practice');
    await page.locator('#practice-due').waitFor();
    await go(page, '/settings');
    await page.locator('#practice-settings').waitFor();
  }
  const oneDue = await lang(page) === 'ar' ? 'بطاقة مستحقة واحدة' : '1 due';
  const toggle = page.locator('.toggle[data-type="c"]');
  assert.equal(await page.locator('#practice-decks, .deck').count(), 0);
  for (const expected of ['false', 'true', 'false', 'true', 'false', 'true']) {
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-pressed'), expected, 'A settings click must flip exactly once');
    assert.equal((await stored(page)).settings.types.c, expected === 'true');
  }
  assert.ok(await toggle.evaluate(b => b === document.activeElement), 'Focus stays on the setting');
  for (const expected of ['false', 'true']) {
    await toggle.click();
    await go(page, '/practice');
    assert.equal((await page.locator('#practice-due').innerText()).includes(oneDue), expected === 'true', 'The due count follows the card types');
    await go(page, '/settings');
  }
  const mode = page.locator('.toggle[data-mode="free"]'), smart = page.locator('.toggle[data-mode="smart"]');
  await mode.click();
  assert.equal(await mode.getAttribute('aria-pressed'), 'true');
  assert.equal(await smart.getAttribute('aria-pressed'), 'false');
  await smart.click();
  assert.equal(await smart.getAttribute('aria-pressed'), 'true');
  const autoplay = page.locator('.toggle[data-autoplay]');
  for (const expected of ['true', 'false', 'true', 'false']) {
    await autoplay.click();
    assert.equal(await autoplay.getAttribute('aria-pressed'), expected);
    assert.equal((await stored(page)).settings.autoplay, expected === 'true');
  }
  const elapsed = await toggle.evaluate(b => { const t = performance.now(); for (let i = 0; i < 20; i++) b.click(); return performance.now() - t; });
  assert.ok(elapsed < 2000, `20 settings clicks took ${Math.round(elapsed)}ms`);
  env.log(`Settings (${await lang(page)}): each click acts once; 20 clicks in ${Math.round(elapsed)} ms`);
}

/* The language switches in place: no reload, and nothing the learner was doing is lost.
 * CHANGED: in a lesson or a sitting the switch is in the top bar's "More" menu (the focus then
 * returns to that button); on the other pages it is the button #btn-language as before. */
async function checkSwitch(env) {
  const { context, page } = await open(env);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(env.base + '#/learn');
  const unversioned = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map(e => e.getAttribute('src') || e.getAttribute('href')).filter(u => !/\?v=[0-9a-f]{10}$/.test(u)));
  assert.deepEqual(unversioned, [], 'Every script and stylesheet must carry a content hash');
  await page.evaluate(() => { window.__sameDocument = true; });
  const historyBefore = await page.evaluate(() => history.length);
  const openLevels = () => page.locator('.level-item[data-state="open"]').evaluateAll(list => list.map(e => e.id));
  await page.locator('#level-1 [data-slot="accordion-trigger"]').click();
  const levelsBefore = await openLevels();
  assert.ok(levelsBefore.includes('level-1'));
  await page.locator('#lesson-search').fill('ikhfa');
  const foundBefore = await page.locator('.lesson-link:visible').count();
  await page.locator('#btn-language').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.ok(await page.evaluate(() => window.__sameDocument), 'Switching must not reload the page');
  assert.equal(await page.evaluate(() => history.length), historyBefore, 'Switching must not add history entries');
  assert.ok(page.url().includes('lang=ar') && page.url().endsWith('#/learn'));
  assert.equal(await page.locator('.nav a').first().innerText(), 'اليوم');
  assert.equal(await page.locator('#btn-language').innerText(), 'English');
  assert.equal(await page.locator('#lesson-search').inputValue(), 'ikhfa', 'The filter must survive');
  assert.equal(await page.locator('.lesson-link:visible').count(), foundBefore);
  assert.ok(await page.locator('#btn-language').evaluate(b => b === document.activeElement), 'Focus stays on the switch');
  await page.locator('#btn-language').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal((await page.locator('.nav a').first().innerText()).toLowerCase(), 'today');
  assert.ok(/Madinah Mushaf/.test(await page.locator('.foot').innerText()), 'Footer returns to English');
  await page.locator('#lesson-search').fill('');
  assert.deepEqual(await openLevels(), levelsBefore, 'The open levels must survive');
  assert.ok(await page.title().then(t => /Tarteel/.test(t)));
  // The choice persists, and a shared link wins and is remembered.
  await page.locator('#btn-language').click();
  await page.goto(env.base);
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.equal(await page.locator('html').getAttribute('data-booting'), null);
  await page.goto(env.base + '?lang=en');
  await page.goto(env.base);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  // Lesson search spans both editions.
  await go(page, '/learn');
  await page.locator('#lesson-search').fill('ikhfa');
  assert.ok(await page.locator('.lesson-link:visible').count() >= 2);
  await page.locator('#lesson-search').fill('إخفاء');
  assert.ok(await page.locator('.lesson-link:visible').count() >= 2);
  await page.locator('#lesson-search').fill('zzzz');
  assert.equal(await page.locator('.lesson-link:visible').count(), 0);
  assert.ok(await page.locator('#search-empty').isVisible());
  env.log('Language switch: in place, filter, open levels, focus and history kept; lesson search in both languages');
  await switchInSession(env, page);
  await checkSettings(env, page);
  // Slow playback applies to the clip and survives a language switch.
  await go(page, '/lesson/iqlab/see');
  await page.locator('[data-speed]').first().click();
  await page.locator('[data-audio]').first().click();
  assert.equal(await page.locator('#player').evaluate(p => p.playbackRate), 0.75);
  await viaMore(page, 'language');
  assert.equal(await page.locator('[data-speed]').first().innerText(), '0.75×');
  assert.ok(/سرعة/.test(await page.locator('[data-speed]').first().getAttribute('aria-label')));
  await checkSettings(env, page);
  await context.close();
}

/** In the middle of a sitting: the card, the queue, the answer and the progress all stay. */
async function switchInSession(env, page) {
  const state = () => page.evaluate(() => ({ count: document.querySelector('.session-top .count').innerText, frag: document.querySelector('.flash .verse')?.dataset.frag, stored: localStorage.getItem('tarteel.v1'), history: history.length, hash: location.hash }));
  const switched = async (label, holds) => {
    await page.evaluate(() => { window.__sameDocument = true; });
    const before = await state(), from = await lang(page);
    await viaMore(page, 'language');
    assert.equal(await lang(page), from === 'ar' ? 'en' : 'ar', label);
    assert.equal(await page.locator('html').getAttribute('dir'), from === 'ar' ? 'ltr' : 'rtl');
    assert.ok(await page.evaluate(() => window.__sameDocument), 'Switching must not reload the page');
    assert.ok(page.url().includes('lang=' + (from === 'ar' ? 'en' : 'ar')));
    assert.deepEqual(await state(), before, label + ': position, card, progress and history survive');
    assert.ok(await page.locator('.focus-more').evaluate(b => b === document.activeElement), 'Focus returns to the menu button');
    await holds();
    await viaMore(page, 'language');
    assert.deepEqual(await state(), before, label + ' and back');
    await holds();
    assert.ok(await page.title().then(t => /Tarteel|ترتيل/.test(t)));
  };
  await restart(page, emptyState({ mode: 'free', types: only('r') }), '/practice/drill/r?scope=all');
  await press(page, 'button[data-act="flip"]');
  await press(page, '[data-grade="2"]');
  await press(page, 'button[data-act="flip"]');
  await switched('Recite, answer shown', async () => assert.ok(await page.locator('.grades').isVisible(), 'The revealed answer must stay revealed'));
  await restart(page, emptyState({ mode: 'free' }), '/practice/drill/i?scope=all');
  await press(page, '[data-opt]');
  const order = await page.locator('[data-opt]').evaluateAll(list => list.map(b => b.dataset.opt + b.className.match(/right|wrong|$/)[0]));
  await switched('Identify, answered', async () => assert.deepEqual(await page.locator('[data-opt]').evaluateAll(list => list.map(b => b.dataset.opt + b.className.match(/right|wrong|$/)[0])), order, 'The same options, order and answer'));
  await restart(page, emptyState({}), '/lesson/iqlab/try');
  await press(page, 'button[data-act="flip"]');
  await switched('Lesson practice', async () => assert.ok(await page.locator('.grades').isVisible()));
  // Theme and search from the same menu.
  const theme = await page.locator('html').getAttribute('data-theme');
  await viaMore(page, 'theme');
  assert.notEqual(await page.locator('html').getAttribute('data-theme'), theme);
  await viaMore(page, 'theme');
  await viaMore(page, 'search');
  await page.locator('[role="dialog"] input').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
  assert.ok(await page.locator('.focus-more').evaluate(b => b === document.activeElement));
  assert.ok(await page.locator('.grades').isVisible(), 'The sitting is where it was');
  // Keys do nothing to the card while the menu is open.
  const held = await state();
  await page.locator('.focus-more').click();
  await page.locator('[role="menu"]').waitFor();
  await page.waitForTimeout(PAUSE);
  await page.keyboard.press('3');
  await page.keyboard.press('Escape');
  await page.locator('[role="menu"]').waitFor({ state: 'detached' });
  assert.deepEqual(await state(), held);
  env.log('Language switch inside a sitting (recite, identify, lesson): card, answer, order, progress and history kept');
}

// ------------------------------------------------------------------ readability, keyboard hints, shared controls
/** Contrast of every text in the matched controls, against what is really painted behind it.
 *  CHANGED: no special cases for glass or gradients any more: the layers are composited as drawn
 *  (a canvas, so any CSS color syntax works), and a gradient or image behind a control fails. */
const contrastOf = (page, selector) => page.evaluate(selector => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const paint = (color, alpha = 1) => {
    g.fillStyle = '#010203'; g.fillStyle = color;
    if (g.fillStyle === '#010203') throw new Error('Unreadable color ' + color);
    g.globalAlpha = alpha; g.fillRect(0, 0, 1, 1); g.globalAlpha = 1;
  };
  const pixel = () => [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
  const lum = rgb => { const [r, gr, b] = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * gr + .0722 * b; };
  const results = [], seen = new Set();
  for (const control of document.querySelectorAll(selector)) {
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const e = node.parentElement;
      if (seen.has(node) || !node.textContent.trim() || !e.getClientRects().length || e.closest('.sr-only')) continue;
      seen.add(node);
      const chain = [];
      for (let x = e; x; x = x.parentElement) chain.unshift(x);
      let opacity = 1;
      paint('#ffffff');
      for (const x of chain) {
        const style = getComputedStyle(x);
        opacity *= Number(style.opacity);
        if (style.backgroundImage !== 'none') results.push({ text: node.textContent.trim(), ratio: 0, why: 'background image on ' + x.tagName });
        paint(style.backgroundColor, opacity);
      }
      const bg = pixel();
      paint(getComputedStyle(e).color, opacity);
      const a = lum(pixel()), b = lum(bg);
      results.push({ text: node.textContent.trim().slice(0, 18), name: String(e.getAttribute('class') || e.tagName).slice(0, 60), size: parseFloat(getComputedStyle(e).fontSize), ratio: Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100 });
    }
  }
  return results;
}, selector);

async function checkContrast(env) {
  const { context, page } = await open(env, { reducedMotion: 'reduce' });
  await page.goto(env.base);
  const controls = 'button, a, summary, [role="tab"], [data-slot="button"], .toggle, .step, .grade, .options button, kbd, .kbd-hint, [role="menuitem"]';
  const failures = {};
  let checked = 0, kbd = 0, swatches = 0;
  const measure = async label => {
    for (const r of await contrastOf(page, controls)) {
      checked++;
      if (r.ratio < 4.5) failures[`${label} “${r.text}”`] = r;
    }
    for (const r of await contrastOf(page, 'kbd, .kbd-hint')) { kbd++; if (r.ratio < 4.5) failures[`${label} kbd “${r.text}”`] = r; }
  };
  const due = emptyState({});
  for (const id of lessonIds.slice(0, 3)) due.lessons[id] = { done: true };
  due.cards[en.cards.find(c => c.t === 'c').id] = { ef: 2.5, iv: 1, reps: 1, lapses: 0, due: 1 };
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['light', 'dark']) {
      for (const [state, route] of [[emptyState({ theme }), '/'], [{ ...due, settings: { theme } }, '/']]) {
        await restart(page, state, route);
        await measure(`${width} ${theme} ${route}`);
      }
      for (const route of ['/learn', '/practice', '/reference/rules', '/reference/signs', '/settings', '/about', '/lesson/iqlab', '/lesson/iqlab/see', '/lesson/iqlab/try', '/practice/lesson-idhhar']) {
        await restart(page, emptyState({ theme, mode: 'free' }), route);
        await measure(`${width} ${theme} ${route}`);
        // The answer side too: flip or choose, then measure the grades and the verdict.
        const option = page.locator('.options button').first(), flip = page.locator('button[data-act="flip"]');
        if (await option.count()) { await press(page, option); await settle(page); await measure(`${width} ${theme} ${route} answered`); }
        else if (await flip.count()) { await press(page, flip.first()); await settle(page); await measure(`${width} ${theme} ${route} answer`); }
        if (await page.locator('.focus-more').count()) {
          await page.locator('.focus-more').click();
          await page.locator('[role="menu"]').waitFor();
          await settle(page);
          await measure(`${width} ${theme} ${route} menu`);
          await page.keyboard.press('Escape');
          await page.locator('[role="menu"]').waitFor({ state: 'detached' });
        }
      }
      // The color samples are large Quran letters on a tajweed color, not labels: 3:1 applies.
      await restart(page, emptyState({ theme }), '/reference/colors');
      await measure(`${width} ${theme} /reference/colors`);
      for (const key of Object.keys(failures)) if (/\bsw\b/.test(failures[key].name || '') && failures[key].size >= 24 && failures[key].ratio >= 3) { delete failures[key]; swatches++; }
    }
  }
  env.log(`Text contrast in controls: ${checked} checks, ${kbd} of keyboard hints, ${Object.keys(failures).length} under 4.5:1 (${swatches} large color samples held to 3:1)`);
  assert.deepEqual(failures, {}, 'Text in controls must reach 4.5:1');
  assert.ok(checked > 100, 'Contrast check saw too few buttons');
  assert.ok(kbd > 10, 'Contrast check saw too few keyboard hints');
  await context.close();
}

/** Keyboard hints only with a keyboard; the sheet's close button; the color filter. */
async function checkControls(env) {
  const hints = 'kbd, .kbd-hint, .hint-keys';
  const visible = page => page.locator(hints).evaluateAll(list => list.filter(e => e.getClientRects().length).map(e => e.textContent.trim()));
  for (const [name, options] of [
    ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
    ['narrow window', { viewport: { width: 800, height: 900 } }],
    ['touch screen, wide', { viewport: { width: 1280, height: 900 }, isMobile: true, hasTouch: true }],
    ['desktop', { viewport: { width: 1280, height: 900 } }],
  ]) {
    const { context, page } = await open(env, { ...options, reducedMotion: 'reduce' });
    await page.goto(env.base);
    let shown = 0;
    for (const [route, mode] of [['/', 'smart'], ['/practice/lesson-welcome-colors', 'free'], ['/practice/lesson-idhhar', 'free']]) {
      await restart(page, emptyState({ mode }), route);
      shown += (await visible(page)).length;
      const flip = page.locator('button[data-act="flip"]');
      if (await flip.count()) { await press(page, flip); await settle(page); shown += (await visible(page)).length; }
    }
    await page.keyboard.press('Control+k');
    await page.locator('[role="dialog"] input').waitFor();
    shown += (await visible(page)).length;
    await page.keyboard.press('Escape');
    if (name === 'desktop') assert.ok(shown >= 8, 'A desktop shows the keyboard hints: ' + shown);
    else assert.equal(shown, 0, 'No keyboard hints on a ' + name);
    // The sheet's close button is a full-size target.
    await restart(page, emptyState({}), '/lesson/iqlab');
    await page.locator('.color-key-button').first().click();
    const close = page.locator('[data-slot="sheet-content"] > button');
    await close.waitFor();
    await settle(page);
    const box = await close.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44, 'Sheet close button is 44px: ' + JSON.stringify(box));
    await close.click();
    await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
    await context.close();
  }
  // The color tab's filter shows exactly the colors that match.
  const { context, page } = await open(env);
  await page.goto(env.base + '#/reference/colors');
  const rows = page.locator('#app .color-list li');
  assert.equal(await rows.count(), en.legend.length);
  await page.locator('#reference-filter').fill('qalqalah');
  await settle(page);
  assert.ok(await rows.count() >= 1 && await rows.count() < en.legend.length);
  assert.ok(/qalqalah/i.test(await rows.first().innerText()));
  await page.locator('#reference-filter').fill('');
  assert.equal(await rows.count(), en.legend.length);
  await context.close();
  env.log('Keyboard hints hidden on phone, narrow and touch screens, shown on desktop; 44px sheet close; color filter');
}

// ------------------------------------------------------------------ sittings, settings for the day, backup
async function checkSittings(env) {
  const { context, page } = await open(env);
  await page.goto(env.base + '?lang=en');
  // Sittings are capped, and the rest of the queue is offered afterwards.
  await restart(page, { settings: { newPerDay: 20, sessionSize: 2, types: { c: true, r: false, i: false, s: false, k: false } } }, '/practice/level-0');
  assert.equal(await page.locator('.session-top .count').innerText(), '0/2');
  for (let i = 0; i < 2; i++) { await press(page, 'button[data-act="flip"]'); await press(page, '[data-grade="2"]'); }
  assert.ok(/100%/.test(await page.locator('.summary').innerText()));
  await press(page, '[data-act="more"]');
  assert.equal(await page.locator('.session-top .count').innerText(), '0/2');
  // Daily settings, and the backup round trip.
  await go(page, '/settings');
  await page.locator('.toggle[data-goal="40"]').click();
  await page.locator('.toggle[data-new="5"]').click();
  assert.deepEqual(await stored(page).then(s => [s.settings.goal, s.settings.newPerDay]), [40, 5]);
  await go(page, '/practice');
  assert.ok(/\/40/.test(await page.locator('#practice-due').textContent()));
  await go(page, '/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#backup-export').click()]);
  const backup = path.join(out, 'backup.json');
  fs.mkdirSync(out, { recursive: true });
  await download.saveAs(backup);
  const exported = JSON.parse(fs.readFileSync(backup, 'utf8'));
  assert.deepEqual([exported.app, exported.version], ['tarteel', 1], 'The backup format is unchanged');
  await page.evaluate(() => localStorage.removeItem('tarteel.v1'));
  await page.locator('#backup-file').setInputFiles(backup);
  await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('tarteel.v1') || '{}'); return s.settings && s.settings.goal === 40 && Object.keys(s.cards).length === 2; });
  fs.writeFileSync(backup, '{"not":"a backup"}');
  await page.locator('#backup-file').setInputFiles(backup);
  await page.locator('.toast').waitFor();
  await page.waitForFunction(() => /not a Tarteel backup/.test(document.querySelector('.toast')?.textContent || ''));
  assert.equal((await stored(page)).settings.goal, 40, 'A bad file changes nothing');
  await context.close();
  env.log('Capped sittings and "continue", daily goal and new cards, backup export/import, bad file refused');
}

// ------------------------------------------------------------------ sound and text stay together
async function checkAudio(env) {
  const { context, page } = await open(env, { permissions: ['microphone'] });
  await page.goto(env.base + '?lang=en#/lesson/surah-1/see');
  await page.locator('.example .verse').nth(2).waitFor();
  // The page splits every fragment into exactly the words the timings describe.
  const shape = await page.evaluate(() => Object.values(window.TARTEEL.frags).filter(f => window.TarteelAudio.splitWords(f.html).length !== f.timing.words.length).map(f => f.id));
  assert.deepEqual(shape, [], 'Every fragment must split into its timed words');
  const marks = await page.evaluate(() => window.TARTEEL.cards.filter(c => c.t === 'i' && window.TarteelAudio.splitWords(c.m).length !== window.TARTEEL.frags[c.f].timing.words.length).map(c => c.id));
  assert.deepEqual(marks, [], 'Identify cards must split the same way');
  // Every clip is as long as its timings say (within an MP3 frame or two).
  const lengths = await page.evaluate(async () => {
    const bad = [];
    for (const f of Object.values(window.TARTEEL.frags)) {
      const a = new Audio(); a.preload = 'metadata'; a.src = f.audio;
      await new Promise(r => { a.onloadedmetadata = r; a.onerror = r; });
      if (!(Math.abs(a.duration * 1000 - f.timing.dur) < 80)) bad.push([f.id, a.duration, f.timing.dur]);
    }
    return bad;
  });
  assert.deepEqual(lengths, [], 'Clip length must match its word timings');
  // CHANGED: the speed button's label sits in a child element, so it is read with textContent.
  for (const speed of ['1×', '0.5×']) {
    const result = await page.evaluate(async speed => {
      const sp = () => document.querySelector('[data-speed]');
      for (let i = 0; i < 3 && sp().textContent !== speed; i++) { sp().click(); await new Promise(r => setTimeout(r, 30)); }
      const verse = document.querySelectorAll('.example .verse')[2], btn = verse.querySelector('.play'), p = document.getElementById('player');
      const f = window.TARTEEL.frags[verse.dataset.frag];
      btn.click();
      let frames = 0, wrong = 0, progress = 0;
      const lit = new Set(), t0 = performance.now();
      // right for this instant, or for the frame just drawn (the clock runs on between the two)
      const want = t => { let e = -1; f.timing.words.forEach((w, i) => { if (w[0] <= t + 40) e = i; }); return e; };
      while (performance.now() - t0 < 20000) {
        await new Promise(r => requestAnimationFrame(r));
        if (p.ended || (frames > 10 && p.paused)) break;
        if (p.paused) continue;
        const now = verse.querySelector('.w.now'), at = now ? +now.dataset.w : -1, ms = p.currentTime * 1000;
        if (at !== want(ms) && at !== want(ms - 34)) wrong++;
        if (at >= 0) lit.add(at);
        progress = Math.max(progress, +btn.style.getPropertyValue('--p') || 0);
        frames++;
      }
      await new Promise(r => setTimeout(r, 50));
      return { frames, wrong, lit: lit.size, words: f.timing.words.length, progress, rate: p.playbackRate, clean: !verse.querySelector('.w.now') && btn.getAttribute('aria-pressed') === 'false' };
    }, speed);
    assert.ok(result.frames > 30, 'The clip must actually play');
    assert.equal(result.wrong, 0, 'Highlight out of step at ' + speed + ': ' + JSON.stringify(result));
    assert.equal(result.lit, result.words, 'Every word lights up in turn');
    assert.ok(result.progress > 0.9 && result.clean, 'The button shows progress and resets: ' + JSON.stringify(result));
    assert.equal(result.rate, speed === '1×' ? 1 : 0.5);
    env.log('Word highlight at ' + speed + ': ' + result.frames + ' frames, none out of step');
  }
  // One word alone: starts at the word and stops after it, though this server cannot serve byte ranges.
  const word = await page.evaluate(async () => {
    const verse = document.querySelectorAll('.example .verse')[2], p = document.getElementById('player'), f = window.TARTEEL.frags[verse.dataset.frag];
    const sp = () => document.querySelector('[data-speed]');
    for (let i = 0; i < 3 && sp().textContent !== '1×'; i++) { sp().click(); await new Promise(r => setTimeout(r, 30)); }
    verse.querySelectorAll('.w')[1].click();
    const seen = [], t0 = performance.now();
    while (performance.now() - t0 < 8000) { await new Promise(r => requestAnimationFrame(r)); if (!p.paused) seen.push(p.currentTime * 1000); else if (seen.length) break; }
    return { span: f.timing.words[1], from: seen[0], to: seen[seen.length - 1] };
  });
  assert.ok(Math.abs(word.from - (word.span[0] - 30)) < 120 && word.to >= word.span[1] - 60 && word.to < word.span[1] + 200, 'A tapped word plays alone: ' + JSON.stringify(word));
  env.log('One word alone: ' + Math.round(word.from) + '–' + Math.round(word.to) + ' ms of a word at ' + word.span.join('–'));
  // Listen and repeat: the reciter, then a silent turn for the learner; a second click ends it.
  const echo = page.locator('.example [data-echo]').nth(2);
  await echo.click();
  assert.ok(/1\/3/.test(await echo.innerText()));
  await page.locator('.verse.is-turn').waitFor({ timeout: 15000 });
  assert.ok(await page.locator('#player').evaluate(p => p.paused), 'The learner recites into silence');
  await echo.click();
  assert.equal(await echo.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('.verse.is-turn').count(), 0);
  // Play all moves through the verses in order.
  await page.locator('[data-playall]').first().click();
  await page.locator('.example:nth-child(1) .verse.is-playing').waitFor();
  await page.locator('.example:nth-child(2) .verse.is-playing').waitFor({ timeout: 15000 });
  await page.locator('[data-playall]').first().click();
  assert.equal(await page.locator('.verse.is-playing').count(), 0);
  // The first Al-'Asr example gives its one-word opening the context of the next verse.
  await page.goto(env.base + '?lang=en#/lesson/surah-103/see');
  const pair = page.locator('.example .verse').first();
  assert.match(await pair.locator('.label').innerText(), /Verses 1–2/);
  assert.equal(await pair.locator('.w').count(), 5);
  await pair.locator('.play').click();
  await pair.locator('.w[data-w="0"].now').waitFor();
  await pair.locator('.w[data-w="1"].now').waitFor();
  await pair.locator('.w[data-w="4"].now').waitFor();
  // Supplementary examples have their own queue, and are there in both languages.
  await page.goto(env.base + '?lang=en#/lesson/harakat/see');
  const extra = page.locator('.example-extra');
  assert.match(await extra.locator('summary').innerText(), /More examples \(2\)/);
  assert.ok(!await extra.locator('.example').first().isVisible());
  await extra.locator('summary').click();
  assert.equal(await extra.locator('.example:visible').count(), 2);
  await extra.locator('[data-playall]').click();
  await extra.locator('.example').first().locator('.is-playing').waitFor();
  await extra.locator('summary').click();
  await extra.locator('.is-playing').waitFor({ state: 'detached' });
  // ... and stay open while the language changes (CHANGED: the switch is in the "More" menu).
  await extra.locator('summary').click();
  await viaMore(page, 'language');
  assert.match(await extra.locator('summary').innerText(), /أمثلة إضافية/);
  assert.match(await extra.locator('.note').first().innerText(), /كسرة اللام/);
  await viaMore(page, 'language');
  env.log('Listen and repeat, play all, verse pair, more examples');
  // A question side never gives the answer away: its words cannot be tapped.
  await restart(page, { settings: { mode: 'free', types: { r: true, i: false, c: false, s: false, k: false } } }, '/practice/lesson-surah-112');
  assert.equal(await page.locator('.flash .verse.can-tap').count(), 0);
  // Recording: start, flip (which ends the take), then the learner's own recitation is on offer.
  await page.locator('[data-act="rec-start"]').click();
  await page.locator('[data-act="rec-stop"]').waitFor();
  await page.waitForTimeout(700);
  await press(page, 'button[data-act="flip"]');
  await page.locator('[data-act="rec-play"]').waitFor();
  assert.equal(await page.locator('.flash .verse.can-tap').count(), 1);
  await page.locator('[data-act="rec-play"]').click();
  assert.equal(await page.locator('[data-act="rec-play"]').getAttribute('aria-pressed'), 'true');
  await press(page, '[data-grade="2"]');
  assert.equal(await page.locator('[data-act="rec-play"]').count(), 0, 'A take belongs to one card');
  env.log('Recording: start, stop on flip, playback beside the reciter, one take per card');
  await context.close();
}

// ------------------------------------------------------------------ old addresses
async function checkRedirects(env) {
  const { context, page } = await open(env);
  const moved = [
    ['/path', '/learn'], ...en.levels.map(l => ['/level/' + l.level, '/learn/' + l.level]), ['/level/99', '/learn'], ['/level', '/learn'],
    ['/symbols', '/reference/signs'], ...signIds.map(id => ['/symbols/' + id, '/reference/signs/' + id]), ['/symbols/nope', '/reference/signs'],
    ['/colors', '/reference/colors'],
    // addresses that never existed, or name something that does not
    ['/nope', '/'], ['/lesson/nope', '/learn'], ['/practice/nope', '/practice'], ['/practice/drill/z', '/practice'], ['/learn/99', '/learn'], ['/reference/nope', '/reference'],
    ['/path?x=1', '/learn?x=1'],
  ];
  const kept = ['/', '/about', '/practice', '/practice/all', '/practice/level-0', '/practice/lesson-idhhar', ...lessonIds.slice(0, 5).flatMap(id => [`/lesson/${id}`, `/lesson/${id}/see`, `/lesson/${id}/try`])];
  for (const language of ['en', 'ar']) {
    await page.goto(env.base + '?lang=' + language);
    for (const [from, to] of moved) {
      await go(page, from);
      assert.equal(await page.evaluate(() => location.hash), '#' + to, from);
      assert.ok((await page.locator('#app').textContent()).trim(), from + ' shows a page');
      if (/^\/reference\/signs\/./.test(to)) {
        const sign = edition[language].symbols.flatMap(g => g.items).find(i => '/reference/signs/' + i.id === to);
        await page.locator('[role="dialog"]').getByRole('heading', { name: sign.name, exact: true }).waitFor();
      }
    }
    for (const route of kept) {
      await go(page, route);
      assert.equal(await page.evaluate(() => location.hash), '#' + route, route + ' still leads there');
    }
  }
  // Opened cold, from a bookmark.
  for (const [from, to] of [['/path', '/learn'], ['/level/2', '/learn/2'], ['/symbols/' + signIds[0], '/reference/signs/' + signIds[0]], ['/colors', '/reference/colors']]) {
    const cold = await context.newPage();
    cold.on('pageerror', error => env.errors.push(error.message));
    await cold.goto(env.base + '?lang=en#' + from);
    assert.equal(await cold.evaluate(() => location.hash), '#' + to);
    assert.ok(cold.url().includes('lang=en'));
    await cold.close();
  }
  // A redirect replaces its entry: Back leads to where the learner came from.
  await page.goto(env.base + '#/about');
  await go(page, '/practice');
  await go(page, '/path');
  await page.goBack();
  await settle(page);
  assert.equal(await page.evaluate(() => location.hash), '#/practice');
  await context.close();
  env.log(`Redirects: ${moved.length} old or unknown addresses and ${kept.length} unchanged ones, in both languages; Back works`);
}

// ------------------------------------------------------------------ progress saved before the redesign
async function checkProgress(env) {
  const { context, page } = await open(env);
  await page.goto(env.base + '?lang=en');
  const now = Date.now(), DAY = 86400000;
  const recite = en.cards.filter(c => c.t === 'r'), concept = en.cards.filter(c => c.t === 'c');
  // The shape app.js wrote before the redesign, plus a field it never wrote (must be kept too).
  const old = {
    cards: {
      [concept[0].id]: { ef: 2.5, iv: 3, reps: 2, lapses: 0, due: now - DAY },
      [concept[1].id]: { ef: 2.35, iv: 12, reps: 4, lapses: 1, due: now + 9 * DAY },
      [recite[0].id]: { ef: 2.5, iv: 0, reps: 0, lapses: 2, due: now - 1000, extra: 'kept' },
    },
    lessons: Object.fromEntries(lessonIds.slice(0, 5).map((id, i) => [id, { seen: { learn: true, see: true, try: true }, done: true, at: now - (5 - i) * DAY }])),
    days: { [dayKey(0)]: { reviews: 7, fresh: 2, again: 1 }, [dayKey(1)]: { reviews: 11, fresh: 4 } },
    settings: { autoplay: true, newPerDay: 5, goal: 40, sessionSize: 20, mode: 'smart', types: { r: true, i: true, c: true, s: false, k: true }, theme: 'dark', speed: 0.75 },
    unknown: { kept: true },
  };
  const raw = JSON.stringify(old);
  for (const language of ['en', 'ar']) {
    await page.goto(env.base + '?lang=' + language);
    await restart(page, raw, '/');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.ok((await page.locator('.goal-panel').textContent()).includes('7/40'));
    await go(page, '/learn');
    assert.ok((await page.locator('#app').textContent()).includes(language === 'ar' ? '5 من 52 درسا' : '5 of 52 lessons'));
    assert.equal(await page.locator('.lesson-link.done').count(), 5);
    for (const route of ['/practice', '/reference/rules', '/about', '/settings']) await go(page, route);
    for (const selector of ['[data-goal="40"]', '[data-new="5"]', '[data-autoplay]', '[data-rate="0.75"]', '[data-theme-choice="dark"]', '[data-type="r"]', '[data-mode="smart"]']) {
      assert.equal(await page.locator('.toggle' + selector).getAttribute('aria-pressed'), 'true', selector);
    }
    assert.equal(await page.locator('.toggle[data-type="s"]').getAttribute('aria-pressed'), 'false');
    // A finished lesson, seen before: looking at it again changes nothing.
    await go(page, `/lesson/${lessonIds[0]}/learn`);
    assert.equal(await page.evaluate(() => localStorage.getItem('tarteel.v1')), raw, 'Browsing must not rewrite saved progress (' + language + ')');
  }
  // One grade changes that card and today's count, and nothing else.
  await page.goto(env.base + '?lang=en');
  await restart(page, raw, `/practice/lesson-${lessonIds[0]}`);
  if (!await page.locator('button[data-act="flip"], [data-opt]').count()) await go(page, '/practice/all');
  if (await page.locator('[data-opt]').count()) { await press(page, '[data-opt]'); await press(page, '[data-act="continue"]'); }
  else { await press(page, 'button[data-act="flip"]'); await press(page, '[data-grade="2"]'); }
  const after = await stored(page);
  const changed = Object.keys(after.cards).filter(id => JSON.stringify(after.cards[id]) !== JSON.stringify(old.cards[id]));
  assert.equal(changed.length, 1, 'One card changed');
  assert.deepEqual(after.lessons, old.lessons);
  assert.deepEqual(after.settings, old.settings);
  assert.deepEqual(after.unknown, old.unknown);
  assert.deepEqual(after.days[dayKey(1)], old.days[dayKey(1)]);
  assert.equal(after.days[dayKey(0)].reviews, 8);
  // Partial, damaged or odd values never stop the site.
  for (const value of ['{"cards":{}}', 'not json', '[1,2]', '{"settings":{"types":null},"lessons":5}', null]) {
    await restart(page, value, '/');
    assert.ok((await page.locator('#app').textContent()).trim(), 'Opens with ' + value);
    await go(page, '/practice');
    assert.ok(await page.locator('#practice-due').isVisible());
  }
  await context.close();
  env.log('Progress saved before the redesign: loads unchanged in both languages; one grade changes one card; damaged values tolerated');
}

// ------------------------------------------------------------------ a page missing a script, or from before
/* CHANGED: the old page had its own language button in index.html; it is now drawn by the script,
 * so "a stale page without that button" is replaced by pages without i18n.js, audio.js or ar.js,
 * and by the previous release's page skeleton (no #root) paired with this script. */
async function checkStale(env) {
  const index = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const drop = (html, src) => html.replace(new RegExp(`<script src="${src}[^>]*></script>`), '');
  const previous = index.replace('<div id="root"></div>', '<a class="skip" href="#app">Skip to content</a><header class="top"><nav class="nav">Home</nav></header><main id="app" tabindex="-1"></main><footer class="foot">Footer</footer><dialog id="colors-dialog"></dialog>');
  assert.notEqual(previous, index);
  const variants = {
    'without i18n.js': drop(index, 'js/i18n'),
    'without audio.js': drop(index, 'js/audio'),
    'without audio.js, i18n.js and ar.js': drop(drop(drop(index, 'js/audio'), 'js/i18n'), 'data/ar'),
    'the previous release’s page': previous,
  };
  for (const [name, html] of Object.entries(variants)) {
    for (const query of ['', '?lang=ar']) {
      const before = env.errors.length;
      const { context, page } = await open(env);
      await page.route(url => url.pathname === '/', route => route.fulfill({ contentType: 'text/html', body: html }));
      await page.goto(env.base + query);
      assert.ok(await page.locator('#app h1').isVisible(), name + query);
      await page.locator('#app .verse .play').first().click();
      await page.waitForFunction(() => !!document.getElementById('player').currentSrc);
      await go(page, '/lesson/iqlab/see');
      assert.ok(await page.locator('.example .verse').count(), name);
      await restart(page, emptyState({ mode: 'free', types: only('r') }), '/practice/lesson-surah-112');
      await press(page, 'button[data-act="flip"]');
      await press(page, '[data-grade="2"]');
      assert.equal(await page.locator('#app').count(), 1, 'One main area');
      assert.deepEqual(env.errors.slice(before), [], name + query);
      await context.close();
    }
    env.log('Degrades without crashing: ' + name);
  }
}

// ------------------------------------------------------------------ offline
async function checkOffline(env) {
  const { context, page } = await open(env, {}, { quietConsole: true });
  await page.goto(env.base);
  await page.evaluate(() => localStorage.setItem('tarteel.sw', '1'));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
  // Saved on install: every script and stylesheet the page names, and every font the styles ask for.
  const saved = await page.evaluate(async () => {
    const html = await (await fetch('index.html')).text();
    const assets = [...html.matchAll(/(?:href|src)="((?:css|js|data|img|fonts)\/[^"]+|manifest\.webmanifest)"/g)].map(m => m[1]);
    const fonts = new Set();
    for (const sheet of assets.filter(a => a.startsWith('css/'))) {
      const css = await (await fetch(sheet)).text();
      for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) if (!m[1].startsWith('data:')) fonts.add(new URL(m[1], new URL(sheet, location.href)).pathname.slice(1));
    }
    const missing = [];
    for (const url of [...new Set([...assets, ...fonts, 'index.html'])]) if (!await caches.match(new URL(url, location.href).href)) missing.push(url);
    return { assets: assets.length, fonts: fonts.size, missing };
  });
  assert.deepEqual(saved.missing, [], 'The service worker keeps every asset and font');
  assert.ok(saved.assets >= 10 && saved.fonts >= 5, JSON.stringify(saved));
  await go(page, '/settings');
  await page.locator('#offline-save').click();
  await page.waitForFunction(() => localStorage.getItem('tarteel.offline') === '1', null, { timeout: 60000 });
  await go(page, '/');
  await context.setOffline(true);
  await page.reload();
  assert.ok(await page.locator('#app h1').isVisible(), 'The page opens offline');
  await go(page, '/lesson/madd-lazim/see');
  await page.locator('.example .play').first().click();
  await page.locator('.verse.is-playing .w.now').first().waitFor({ timeout: 10000 });
  assert.ok(await page.evaluate(() => document.fonts.check('2rem "KFGQPC Hafs"')), 'The Mushaf font is available offline');
  assert.ok(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('KFGQPC') && f.status === 'loaded')));
  await context.close();
  env.log(`Offline: ${saved.assets} assets and ${saved.fonts} fonts precached; page, clip, highlight and Mushaf font work offline`);
}

// ------------------------------------------------------------------ straight from disk
async function checkFile(env) {
  // Console errors are not collected: a browser refuses the font *preload* (not the font) from file://.
  const { context, page } = await open(env, {}, { quietConsole: true });
  const address = pathToFileURL(path.join(site, 'index.html')).href;
  await page.goto(address + '?lang=en');
  assert.ok(await page.locator('#app h1').isVisible(), 'file:// opens');
  await page.locator('#app .verse .play').first().click();
  await page.locator('#app .verse.is-playing .w.now').first().waitFor({ timeout: 10000 });
  await go(page, '/lesson/iqlab/see');
  assert.ok(await page.locator('.example .verse').count());
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('KFGQPC') && f.status === 'loaded')), 'The Mushaf font loads from disk');
  await go(page, '/learn');
  await page.locator('#btn-language').click();
  await page.waitForFunction(() => document.documentElement.lang === 'ar');
  assert.equal(await page.evaluate(() => location.hash), '#/learn');
  await restart(page, emptyState({ mode: 'free', types: only('c') }), '/practice/lesson-welcome-colors');
  await press(page, 'button[data-act="flip"]');
  await press(page, '[data-grade="2"]');
  assert.equal(Object.keys((await stored(page)).cards).length, 1, 'Progress is kept');
  // Back closes the color key from disk too.
  await go(page, '/lesson/iqlab/see');
  await page.locator('.color-key-button').click();
  await page.locator('[role="dialog"]').waitFor();
  await page.goBack();
  await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => location.hash), '#/lesson/iqlab/see');
  await context.close();
  env.log('file://: opens, plays with highlight, Mushaf font, language switch, progress saved');
}

// ------------------------------------------------------------------ a double tap, a held key
const gradedCards = async page => Object.keys((await stored(page)).cards).length;
const showing = page => page.evaluate(() => ({ count: document.querySelector('.session-top .count')?.innerText ?? null, flip: !!document.querySelector('button[data-act="flip"]'), grades: document.querySelectorAll('[data-grade]').length, open: document.querySelectorAll('[data-opt]:not([disabled])').length, next: !!document.querySelector('[data-act="continue"]') }));

async function checkTaps(env) {
  for (const [name, options] of [['touch', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['mouse', { viewport: { width: 1280, height: 900 } }]]) {
    const { context, page } = await open(env, options);
    await page.goto(env.base);
    /** The second tap lands where the first did, 120 ms later, on whatever is there by then. */
    const twice = async selector => {
      await page.waitForTimeout(PAUSE);
      const target = page.locator(selector).first();
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
      const hit = () => name === 'touch' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
      await hit();
      await page.waitForTimeout(120);
      await hit();
      await page.waitForTimeout(80);
    };
    for (const type of ['r', 'c', 's', 'k']) {
      await restart(page, emptyState({ mode: 'free' }), `/practice/drill/${type}?scope=all`);
      await twice('button[data-act="flip"]');
      assert.equal(await gradedCards(page), 0, `${name} ${type}: a double tap on "Show answer" must not grade`);
      assert.equal((await showing(page)).grades, 4, 'The answer is shown');
      await twice('[data-grade="2"]');
      assert.equal(await gradedCards(page), 1, `${name} ${type}: one grade`);
      assert.deepEqual([(await showing(page)).flip, (await showing(page)).grades], [true, 0], `${name} ${type}: a double tap on a grade must not flip the next card`);
    }
    // Identify: choosing, then "Continue".
    await restart(page, emptyState({ mode: 'free' }), '/practice/drill/i?scope=all');
    await twice('[data-opt]');
    assert.equal(await gradedCards(page), 0, name + ': a double tap on an option must not continue');
    assert.ok((await showing(page)).next, 'The answer is shown');
    await twice('[data-act="continue"]');
    assert.equal(await gradedCards(page), 1);
    assert.ok((await showing(page)).open > 0 && !(await showing(page)).next, name + ': a double tap on "Continue" must not answer the next card');
    // The last grade of a sitting: the second tap must not press a button of the summary.
    await restart(page, emptyState({ mode: 'free', sessionSize: 1 }), '/practice/drill/c?scope=all');
    await press(page, 'button[data-act="flip"]');
    await twice('[data-grade="2"]');
    assert.equal(await page.locator('.done-screen').count(), 1);
    assert.equal(await page.evaluate(() => location.hash), '#/practice/drill/c?scope=all');
    assert.equal(await gradedCards(page), 1);
    // Into the lesson's practice from the step before it.
    await restart(page, emptyState({}), '/lesson/iqlab/see');
    await twice('.bottom-bar a[href="#/lesson/iqlab/try"]');
    assert.equal(await page.locator('[data-grade]').count(), 0, name + ': arriving by double tap must not flip');
    await context.close();
    env.log(name + ': a double tap never grades unseen, flips the next card or presses the summary');
  }
  const { context, page } = await open(env, { viewport: { width: 1280, height: 900 } });
  await page.goto(env.base);
  const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(40); };
  await restart(page, emptyState({ mode: 'free' }), '/practice/drill/c?scope=all');
  await page.waitForTimeout(PAUSE);
  await key(' '); await key('3');
  assert.deepEqual([await gradedCards(page), (await showing(page)).grades], [0, 4], 'Space then 3 at once: shown, not graded');
  await page.waitForTimeout(PAUSE);
  await key('3'); await key(' ');
  assert.deepEqual([await gradedCards(page), (await showing(page)).grades, (await showing(page)).flip], [1, 0, true], '3 then Space at once: graded, next card not flipped');
  // A key held down (the second keydown arrives marked as a repeat).
  await page.waitForTimeout(PAUSE);
  await page.locator('button[data-act="flip"]').focus();
  await page.keyboard.down('Enter');
  await page.waitForTimeout(PAUSE);
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.deepEqual([await gradedCards(page), (await showing(page)).grades], [1, 4], 'Holding Enter flips once');
  await restart(page, emptyState({ mode: 'free' }), '/practice/drill/i?scope=all');
  await page.waitForTimeout(PAUSE);
  await page.keyboard.down('1');
  await page.waitForTimeout(PAUSE);
  await page.keyboard.down('1'); await page.keyboard.down('1');
  await page.keyboard.up('1');
  assert.deepEqual([await gradedCards(page), (await showing(page)).next], [0, true], 'Holding 1 chooses, and does not go on to grade');
  await restart(page, emptyState({ mode: 'free' }), '/practice/drill/i?scope=all');
  await page.waitForTimeout(PAUSE);
  await key('1'); await key(' ');
  assert.equal(await gradedCards(page), 0, 'Choose then Space at once does not continue');
  await page.waitForTimeout(PAUSE);
  await key(' ');
  assert.equal(await gradedCards(page), 1, 'After the pause the keys work');
  await context.close();
  env.log('Keyboard: eager second keys and held keys are ignored; the same keys work after the pause');
}

// ------------------------------------------------------------------ a phone held sideways
/** How much room the verse has between the two bars, as the learner first sees it. */
const fit = page => page.evaluate(() => {
  const header = document.querySelector('header').getBoundingClientRect();
  const bar = document.querySelector('.bottom-bar')?.getBoundingClientRect();
  const verse = document.querySelector('.flash .verse .ar, .example .ar')?.getBoundingClientRect();
  const buttons = [...document.querySelectorAll('.bottom-bar button')].filter(b => b.getClientRects().length).map(b => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2));
  return { header: Math.round(header.height), bar: bar ? Math.round(bar.height) : 0, rows: buttons.length ? Math.max(...buttons) - Math.min(...buttons) : 0, above: verse ? Math.round(verse.top - header.bottom) : null, below: verse ? Math.round((bar ? bar.top : innerHeight) - verse.bottom) : null, scroll: Math.round(scrollY), wide: document.documentElement.scrollWidth > innerWidth };
});
const whole = f => f.above >= -1 && f.below >= -1;
const compact = f => f.header <= 58 && f.bar <= 66 && f.rows <= 6 && !f.wide;

async function checkLandscape(env, width, height) {
  const { context, page } = await open(env, { viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  // A clock that can be moved on, so hundreds of cards do not each wait out the input pause.
  await page.clock.install();
  const later = () => page.clock.fastForward(PAUSE);
  const failures = [];
  const expect = (ok, what, f) => { if (!ok) failures.push({ what, ...f }); };
  await page.goto(env.base);
  let fronts = 0, backs = 0, listens = 0;
  for (const [language, type, limit] of [['en', 'r', Infinity], ['en', 'i', Infinity], ['ar', 'r', 30], ['ar', 'i', Infinity]]) {
    await page.goto(env.base + '?lang=' + language);
    await restart(page, emptyState({ mode: 'free', sessionSize: 1000 }), `/practice/drill/${type}?scope=all`);
    const total = Math.min(limit, en.cards.filter(c => c.t === type).length);
    for (let i = 0; i < total; i++) {
      await later();
      const front = await fit(page);
      expect(whole(front) && front.scroll === 0 && compact(front), `${language} ${type} front ${i}`, front);
      fronts++;
      await page.locator(type === 'i' ? '[data-opt]' : 'button[data-act="flip"]').first().click();
      await page.locator(type === 'i' ? '[data-act="continue"]' : '[data-grade="2"]').waitFor();
      const back = await fit(page);
      expect(whole(back) && back.scroll === 0 && compact(back), `${language} ${type} back ${i}`, back);
      backs++;
      // From further down the answer, Listen brings the verse back.
      if (i % 12 === 0) {
        await page.evaluate(() => window.scrollTo(0, 10000));
        await page.locator('.bottom-bar [data-audio]').click();
        await page.waitForTimeout(60);
        const heard = await fit(page);
        expect(whole(heard), `${language} ${type} after Listen ${i}`, heard);
        listens++;
      }
      await later();
      await page.locator(type === 'i' ? '[data-act="continue"]' : '[data-grade="2"]').click();
    }
  }
  // Every lesson: the steps, and the first verse card of its practice (with the line naming the level).
  await page.goto(env.base + '?lang=en');
  let steps = 0;
  for (const id of lessonIds) {
    await restart(page, emptyState({ types: { r: true, i: true, c: false, s: false, k: false } }), `/lesson/${id}/learn`);
    for (const step of ['learn', 'see']) {
      await go(page, `/lesson/${id}/${step}`);
      const f = await fit(page);
      expect(compact(f), `${id} ${step} bars`, f);
      const listen = page.locator('.example .play').first();
      if (step === 'see' && await listen.count()) {
        await listen.click();
        await page.waitForTimeout(40);
        const heard = await fit(page);
        expect(whole(heard), `${id} after Listen`, heard);
        listens++;
      }
      steps++;
    }
    await go(page, `/lesson/${id}/try`);
    if (await page.locator('.flash .verse').count()) {
      const f = await fit(page);
      expect(whole(f) && compact(f), `${id} practice front`, f);
      fronts++;
    }
  }
  // A sign's answer has its example further down: Listen brings it up.
  await restart(page, emptyState({ mode: 'free' }), '/practice/drill/s');
  for (let i = 0; i < 6; i++) {
    await later();
    await page.locator('button[data-act="flip"]').click();
    if (await page.locator('.flash .verse').count()) break;
    await later();
    await page.locator('[data-grade="2"]').click();
  }
  await page.locator('.flash .verse .play').click();
  await page.waitForTimeout(60);
  expect(whole(await fit(page)), 'sign example after Listen', await fit(page));
  await context.close();
  env.log(`${width}×${height}: ${fronts} fronts, ${backs} answers, ${listens} presses of Listen, ${steps} lesson steps; ${failures.length} where the verse or the bars do not fit`);
  assert.deepEqual(failures.slice(0, 8), [], 'Short screens');
}

// ------------------------------------------------------------------ Today and Practice
/** A learner nine lessons in: fifteen cards due, the rest of those lessons' cards for later. */
function returningState(settings) {
  const state = emptyState(settings);
  let i = 0;
  for (const id of lessonIds.slice(0, 9)) {
    state.lessons[id] = { done: true, at: Date.now() - 3 * 86400000, seen: { learn: true, see: true, try: true } };
    for (const card of en.lessons[id].cards) { state.cards[card] = { ef: 2.5, iv: 2, reps: 2, lapses: 0, due: Date.now() + (i < 15 ? -3600000 * (i + 1) : 5 * 86400000) }; i++; }
  }
  return state;
}
const planOf = page => page.evaluate(() => ({
  steps: [...document.querySelectorAll('.plan-step')].map(li => ({ title: li.querySelector('span.block').innerText, detail: li.querySelector('p').innerText, button: li.querySelector('[data-slot="button"]')?.innerText.trim() ?? null, href: li.querySelector('[data-slot="button"]')?.getAttribute('href') ?? null })),
  text: document.querySelector('.today-plan').innerText,
}));
const hubOf = page => page.evaluate(() => ({ title: document.querySelector('.review-title').innerText, facts: document.querySelector('.review-facts').innerText, button: document.querySelector('#practice-due [data-slot="button"]').innerText.trim(), href: document.querySelector('#practice-due [data-slot="button"]').getAttribute('href'), links: [...document.querySelectorAll('.review-more a')].map(a => a.getAttribute('href') + ' ' + a.innerText) }));

async function checkToday(env) {
  const { context, page } = await open(env, { viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto(env.base);
  for (const language of ['en', 'ar']) {
    const course = edition[language];
    const arabic = language === 'ar';
    await page.goto(env.base + '?lang=' + language);
    // Due reviews, then the next lesson, then the goal; the same words and numbers on both pages.
    const returning = returningState({});
    await restart(page, returning, '/');
    const plan = await planOf(page);
    assert.equal(plan.steps.length, 3);
    assert.equal(plan.steps[0].href, '#/practice/all?mine');
    assert.equal(plan.steps[0].button, arabic ? 'ابدأ المراجعة' : 'Start review');
    assert.ok(plan.steps[1].title.includes(course.lessons[lessonIds[9]].title), 'The next lesson comes second');
    assert.deepEqual([plan.steps[1].button, plan.steps[2].button], [null, null], 'One primary button');
    await go(page, '/practice');
    const hub = await hubOf(page);
    assert.deepEqual([hub.title, hub.facts, hub.button, hub.href], [plan.steps[0].title, plan.steps[0].detail, plan.steps[0].button, '#/practice/all?mine'], 'Today and Practice speak of the same review');
    // That review holds no new card of a lesson still ahead.
    const size = Number(plan.steps[0].title.match(/\d+/)[0]);
    await go(page, '/practice/all?mine');
    assert.equal(await page.locator('.session-top .count').innerText(), '0/' + size);
    for (let i = 0; i < size; i++) {
      await page.clock.fastForward(PAUSE);
      await page.locator('button[data-act="flip"], [data-opt]').first().click();
      await page.clock.fastForward(PAUSE);
      await page.locator('[data-grade="2"], [data-act="continue"]').last().click();
    }
    const allowed = new Set([...Object.keys(returning.cards), ...lessonIds.slice(0, 9).flatMap(id => en.lessons[id].cards)]);
    assert.deepEqual(Object.keys((await stored(page)).cards).filter(id => !allowed.has(id)), [], 'Only met cards and those of finished lessons');
    // Cards learned, the course total and the level's figure.
    const learned = Object.values((await stored(page)).cards).filter(c => c.reps > 0).length;
    await go(page, '/');
    assert.equal(await page.locator('.cards-learned dd').innerText(), String(learned));
    await go(page, '/learn/1');
    const level = en.decks.find(d => d.id === 'level-1').cards;
    const state = await stored(page);
    assert.ok((await page.locator('#level-1 .level-cards').innerText()).includes(level.filter(id => state.cards[id]?.reps > 0).length + '/' + level.length));
    await go(page, '/practice');
    assert.ok((await page.locator('.course-total').innerText()).includes(String(en.cards.length)));
    // The goal is still open and everything else is done: "Practice more", which leads to Practice.
    const open = returningState({ goal: 40 });
    for (const id in open.cards) open.cards[id].due = Date.now() + 86400000;
    open.lessons[lessonIds[9]] = { done: true, at: Date.now() };
    await restart(page, open, '/');
    const done = await planOf(page);
    assert.deepEqual(done.steps.map(s => s.href), [null, '#/practice'], 'No review step, a finished lesson, the goal');
    assert.equal(done.steps[1].button, arabic ? 'تدرب أكثر' : 'Practice more');
    assert.doesNotMatch(done.text, /Reviews done|اكتملت المراجعة/);
    // Nothing due: the next lesson is the one button, and no new cards of lessons ahead are suggested.
    const first = emptyState({});
    first.lessons[lessonIds[0]] = { done: true, at: Date.now() - 86400000 };
    for (const card of en.lessons[lessonIds[0]].cards) first.cards[card] = { ef: 2.5, iv: 1, reps: 1, lapses: 0, due: Date.now() + 86400000 };
    await restart(page, first, '/');
    const next = await planOf(page);
    assert.deepEqual(next.steps.map(s => s.href), ['#/lesson/' + lessonIds[1], null]);
    await go(page, '/practice');
    const ahead = await hubOf(page);
    assert.equal(ahead.href, '#/practice/all', 'Cards of lessons ahead are offered on Practice, as such');
    assert.ok(ahead.links.some(l => l.startsWith('#/practice/all?all ') && l.includes(String(en.cards.length))), 'Practice all: ' + ahead.links);
    // Caught up (no new cards left today): anyway, or every card.
    const full = returningState({});
    for (const id in full.cards) full.cards[id].due = Date.now() + 86400000;
    full.days[dayKey(0)] = { reviews: 12, fresh: 12 };
    await restart(page, full, '/practice');
    const caught = await hubOf(page);
    assert.equal(caught.href, '#/practice/all?anyway');
    assert.ok(caught.links.some(l => l.startsWith('#/practice/all?all ') && l.includes(String(en.cards.length))));
    await page.locator('.review-more a[href="#/practice/all?all"]').click();
    assert.equal(await page.locator('.session-top .count').innerText(), '0/' + en.cards.length);
    // Free practice is called that, never "Review 527 cards".
    const free = returningState({ mode: 'free' });
    await restart(page, free, '/');
    const freePlan = await planOf(page);
    assert.equal(freePlan.steps[0].title, arabic ? 'تدريب حر' : 'Free practice');
    assert.equal(freePlan.steps[0].button, arabic ? 'ابدأ التدريب الحر' : 'Start free practice');
    await go(page, '/practice');
    const freeHub = await hubOf(page);
    assert.deepEqual([freeHub.title, freeHub.facts, freeHub.button], [freePlan.steps[0].title, freePlan.steps[0].detail, freePlan.steps[0].button]);
    assert.doesNotMatch(await page.locator('#practice-due').innerText(), /Review \d|راجع \d/);
    // Free practice before any lesson: the whole course is offered, not "all caught up".
    await restart(page, emptyState({ mode: 'free' }), '/practice');
    const fresh = await hubOf(page);
    assert.equal(fresh.title, freePlan.steps[0].title);
    assert.ok(fresh.href === '#/practice/all' && fresh.facts.includes(String(en.cards.length)), 'Free practice for a new learner: ' + JSON.stringify(fresh));
    await page.locator('#practice-due [data-slot="button"]').click();
    assert.equal(await page.locator('.session-top .count').innerText(), '0/' + en.cards.length);
    // A finished course: title and button use the same verb.
    const all = emptyState({});
    for (const id of lessonIds) all.lessons[id] = { done: true };
    await restart(page, all, '/');
    const finished = await planOf(page);
    assert.match(finished.steps[0].title, arabic ? /^تعلم / : /^Learn /);
    assert.match(finished.steps[0].button, arabic ? /التعلم/ : /learning/);
  }
  await context.close();
  env.log('Today: reviews, lesson, goal; same review on Practice (and only met or taught cards); free and finished wording; learned and total counts');
}

// ------------------------------------------------------------------ Back
async function checkBack(env) {
  for (const options of [{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, { viewport: { width: 1280, height: 900 } }]) {
    const { context, page } = await open(env, options);
    await page.goto(env.base);
    const hash = () => page.evaluate(() => location.hash);
    const dialogs = () => page.locator('[role="dialog"]').count();
    const gone = async () => { await page.locator('[role="dialog"]').waitFor({ state: 'detached' }); await settle(page); };
    const back = async () => { await page.goBack(); await settle(page); };
    const key = async () => { await page.locator('.color-key-button').first().click(); await page.locator('[role="dialog"] .color-row').first().waitFor(); await settle(page); };
    const search = async () => { await page.keyboard.press('Control+k'); await page.locator('[role="dialog"] input').waitFor(); await settle(page); };
    await restart(page, returningState({ mode: 'free' }), '/about');
    for (const [name, show] of [['color key', key], ['search', search]]) {
      // In a lesson and in the middle of a sitting: Back closes it and nothing else happens.
      for (const route of ['/lesson/iqlab/see', '/practice/drill/c?scope=all']) {
        await go(page, '/about');
        await go(page, route);
        const sitting = route.startsWith('/practice');
        if (sitting) { await press(page, 'button[data-act="flip"]'); await press(page, '[data-grade="2"]'); await press(page, 'button[data-act="flip"]'); }
        const before = sitting ? await page.locator('.session-top .count').innerText() : null;
        await show();
        await back();
        await gone();
        assert.equal(await hash(), '#' + route, `${name}: Back stays on the screen`);
        if (sitting) assert.deepEqual([await page.locator('.session-top .count').innerText(), await page.locator('[data-grade]').count()], [before, 4], 'The sitting survives');
        // Closed the ordinary way, no entry is left: one Back leaves the screen.
        await show();
        await page.keyboard.press('Escape');
        await gone();
        await show();
        await page.keyboard.press('Escape');
        await gone();
        await back();
        assert.equal(await hash(), '#/about', `${name}: no extra history entry after closing`);
      }
    }
    // Following something from inside leaves no entry either.
    for (const [name, show, follow] of [
      ['a color', key, () => page.locator('[role="dialog"] .color-row').first().click()],
      ['a search result', search, async () => { await page.locator('[role="dialog"] input').fill('iqlab'); await page.locator('[data-result="lesson:iqlab"]').click(); }],
    ]) {
      await go(page, '/about');
      await go(page, '/learn');
      await show();
      await follow();
      await gone();
      assert.match(await hash(), /^#\/lesson\//, name);
      await back();
      assert.deepEqual([await hash(), await dialogs()], ['#/learn', 0], name + ': Back returns to where it was opened');
      await back();
      assert.equal(await hash(), '#/about', name + ': nothing in between');
    }
    // The color of the lesson that is open: it just closes.
    const colour = en.legend.find(c => c.id === en.lessons.iqlab.colors[0]);
    await go(page, '/about');
    await go(page, `/lesson/${colour.lesson}`);
    await key();
    await page.locator(`[role="dialog"] a[href="#/lesson/${colour.lesson}"]`).first().click();
    await gone();
    await back();
    assert.equal(await hash(), '#/about');
    // Learn comes back as it was left: the open levels and the place in the page.
    await go(page, '/learn');
    await page.locator('#level-5 [data-slot="accordion-trigger"]').click();
    await page.locator('#level-6 [data-slot="accordion-trigger"]').click();
    await page.waitForTimeout(350);
    const view = () => page.evaluate(() => ({ open: [...document.querySelectorAll('.level-item[data-state="open"]')].map(e => e.id), y: Math.round(scrollY) }));
    const link = page.locator('#level-5 .lesson-link').nth(1);
    await link.evaluate(a => a.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(150);
    const left = await view();
    assert.ok(left.y > 100 && left.open.length >= 2, JSON.stringify(left));
    await link.click();
    await settle(page);
    await back();
    await page.waitForTimeout(400);
    const returned = await view();
    assert.deepEqual(returned.open, left.open);
    assert.ok(Math.abs(returned.y - left.y) <= 4, `Scroll position: ${left.y} then ${returned.y}`);
    // Also after leaving by the navigation; a fresh visit starts as usual.
    await page.locator('a[href="#/practice"]:visible').first().click();
    await settle(page);
    await back();
    await page.waitForTimeout(400);
    assert.deepEqual((await view()).open, left.open);
    await page.locator('a[href="#/practice"]:visible').first().click();
    await page.locator('a[href="#/learn"]:visible').first().click();
    await page.waitForTimeout(400);
    assert.equal((await view()).open.length, 1, 'A new visit opens the current level only');
    await context.close();
  }
  env.log('Back: closes the color key and search in place, no leftover entries; Learn returns as left');
}

// ------------------------------------------------------------------ the finer points
async function checkPolish(env) {
  const { context, page } = await open(env, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', permissions: ['microphone'] });
  await page.goto(env.base);
  // First visit: the start button comes before the verse's controls.
  const order = await page.evaluate(() => { const all = [...document.querySelectorAll('#app a[href], #app button')]; return [all.indexOf(document.querySelector('.today-welcome a[data-slot="button"]')), all.indexOf(document.querySelector('#app .verse .play'))]; });
  assert.ok(order[0] >= 0 && order[0] < order[1], 'Start the first lesson comes first: ' + order);
  // One name per card type, the drill's, in both languages.
  const names = { r: ['Recite', 'تلاوة'], i: ['Tell rules apart', 'ميز بين الأحكام'], c: ['Know the rules', 'اعرف الأحكام'], s: ['Read the signs', 'اقرأ العلامات'], k: ['Know the colors', 'اعرف الألوان'] };
  for (const [i, language] of ['en', 'ar'].entries()) {
    await page.goto(env.base + '?lang=' + language);
    for (const type of TYPES) {
      await restart(page, emptyState({ mode: 'free' }), `/practice/drill/${type}?scope=all`);
      assert.equal((await page.locator('.kind > span').first().innerText()).trim(), names[type][i]);
      assert.equal((await page.locator('header h1').innerText()).trim(), names[type][i]);
    }
    // Settings says what card types apply to; with all off, the drills still work.
    await restart(page, emptyState({ types: { r: false, i: false, c: false, s: false, k: false } }), '/settings');
    assert.match(await page.locator('#practice-settings').innerText(), i ? /على المراجعة والمستويات والدروس/ : /reviews, levels and lessons/);
    assert.match(await page.locator('.types-warning').innerText(), i ? /تدريب المهارات يعمل/ : /Skill drills still work/);
    await go(page, '/practice/drill/c?scope=all');
    assert.ok(await page.locator('button[data-act="flip"]').isVisible(), 'A drill serves its own type');
    // The tab panels show where the focus is.
    await go(page, '/reference/signs');
    await page.locator('[role="tab"][data-state="active"]').focus();
    await page.keyboard.press('Tab');
    const panel = await page.evaluate(() => ({ role: document.activeElement.getAttribute('role'), outline: getComputedStyle(document.activeElement).outlineStyle, width: parseFloat(getComputedStyle(document.activeElement).outlineWidth) }));
    if (panel.role === 'tabpanel') assert.ok(panel.outline === 'solid' && panel.width >= 2, 'Focus ring: ' + JSON.stringify(panel));
    // The color key buttons are named by what is written on them.
    await go(page, '/');
    assert.equal(await page.getByRole('button', { name: i ? 'الألوان' : 'Colors', exact: true }).count(), 1);
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await go(page, '/lesson/idgham-ghunnah');
      const button = page.locator('.color-key-button');
      assert.equal(await page.getByRole('button', { name: i ? 'دليل الألوان' : 'Color key', exact: true }).count(), 1, 'Name at ' + width);
      const box = await button.boundingBox(), label = await button.locator('span').boundingBox();
      if (width <= 360) assert.ok(box.width <= 46 && label.width <= 1, `Icon only at ${width}: ${box.width}`);
      else assert.ok(label.width > 40);
      const title = await page.locator('header h1').evaluate(h => h.clientWidth);
      assert.ok(title > (width === 320 ? 100 : 140), `Room for the title at ${width}: ${title}`);
      assert.ok(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    }
    // The narrowest phone: the grade buttons' intervals stay on one line.
    await page.setViewportSize({ width: 320, height: 640 });
    await restart(page, emptyState({ mode: 'free' }), '/practice/drill/c?scope=all');
    await press(page, 'button[data-act="flip"]');
    const lines = await page.locator('.grade > span:last-child').evaluateAll(list => list.map(e => ({ text: e.innerText.trim(), h: Math.round(e.getBoundingClientRect().height), over: e.scrollWidth > e.closest('button').clientWidth })));
    assert.ok(lines.every(l => l.h <= 20 && !l.over), JSON.stringify(lines));
    // Recording: tidy rows with words on them, before and after a take.
    await page.setViewportSize({ width: 390, height: 844 });
    await restart(page, emptyState({ mode: 'free' }), '/practice/drill/r?scope=all');
    await page.locator('[data-act="rec-start"]').click();
    await page.locator('[data-act="rec-stop"]').waitFor();
    await page.waitForTimeout(600);
    await page.locator('[data-act="rec-stop"]').click();
    await page.locator('[data-act="rec-play"]').waitFor();
    for (const side of ['front', 'back']) {
      if (side === 'back') await press(page, 'button[data-act="flip"]');
      const row = async selector => { const b = await page.locator(selector).boundingBox(); return Math.round(b.y); };
      assert.equal(await row('[data-act="rec-play"]'), await row('[data-act="rec-start"]'), side + ': my recitation and record again side by side');
      for (const selector of ['[data-act="rec-play"]', '[data-act="rec-start"]']) { const label = await page.locator(selector + ' span').first().boundingBox(); assert.ok(label.width > 20, `${language} ${side}: with its label: ${selector} ${label.width}`); }
      if (side === 'back') assert.equal(await row('.bottom-bar .play'), await row('.bottom-bar [data-speed]'));
    }
    // A wrong answer is not told to try again.
    await restart(page, emptyState({ mode: 'free' }), '/practice/drill/i?scope=all');
    const right = await page.evaluate(() => { const frag = document.querySelector('.flash .verse').dataset.frag, options = [...document.querySelectorAll('[data-opt]')].map(b => b.dataset.opt).sort().join(); return window.TARTEEL.cards.filter(c => c.t === 'i' && c.f === frag && [...c.opts].sort().join() === options).map(c => c.lesson); });
    await page.waitForTimeout(PAUSE);
    await page.locator('[data-opt]').evaluateAll((list, right) => list.find(b => !right.includes(b.dataset.opt)).click(), right);
    const verdict = await page.locator('.verdict').innerText();
    if (i) assert.ok(verdict.includes('ليست الإجابة الصحيحة') && !/حاول/.test(verdict), verdict);
    else assert.match(verdict, /Not quite/);
  }
  // The letters asked about: a tint and a line that stands out from the page, the letters unchanged.
  await page.goto(env.base + '?lang=en');
  for (const theme of ['light', 'dark']) {
    await restart(page, emptyState({ theme }), '/lesson/ikhfa/try');
    await restart(page, emptyState({ theme, mode: 'free' }), '/practice/drill/i?scope=all');
    const mark = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
      const g = canvas.getContext('2d', { willReadFrequently: true });
      const pixel = (...colors) => { for (const c of colors) { g.fillStyle = c; g.fillRect(0, 0, 1, 1); } return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = rgb => { const [r, gr, b] = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * gr + .0722 * b; };
      const root = getComputedStyle(document.documentElement);
      const page = getComputedStyle(document.body).backgroundColor;
      const a = lum(pixel(page, root.getPropertyValue('--mark-line'))), b = lum(pixel(page));
      const probe = document.createElement('div'); probe.className = 'ar'; probe.innerHTML = '<span class="tj-mark">ن</span>'; document.body.append(probe);
      const span = getComputedStyle(probe.firstChild);
      const result = { ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), images: (span.backgroundImage.match(/linear-gradient/g) || []).length, color: span.color === getComputedStyle(probe).color };
      probe.remove();
      return result;
    });
    assert.ok(mark.ratio >= 3 && mark.images === 2 && mark.color, theme + ' highlight: ' + JSON.stringify(mark));
  }
  await context.close();
  // Without JavaScript, on a dark system: the message is readable.
  for (const colorScheme of ['dark', 'light']) {
    const bare = await env.browser.newContext({ javaScriptEnabled: false, colorScheme });
    const p = await bare.newPage();
    await p.goto(env.base);
    const message = await p.locator('noscript p').evaluate(e => { const s = getComputedStyle(e); const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }; const a = lum(s.color), b = lum(s.backgroundColor); return { ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), background: s.backgroundColor }; });
    assert.ok(message.ratio >= 7, colorScheme + ' noscript: ' + JSON.stringify(message));
    await bare.close();
  }
  env.log('First-visit tab order, card type names, settings text, tab focus ring, color key names and ≤360px, 320px grades, recording rows, identify wording and highlight, noscript');
}

// ------------------------------------------------------------------ runner
// Order matters to the runner only: the slow parts and the timing-sensitive one start first.
const PARTS = {
  audio: checkAudio,
  'routes-en': env => checkRoutes(env, 'en'),
  'routes-ar': env => checkRoutes(env, 'ar'),
  content: checkContent,
  'landscape-844': env => checkLandscape(env, 844, 390),
  'landscape-667': env => checkLandscape(env, 667, 375),
  contrast: checkContrast,
  offline: checkOffline,
  taps: checkTaps,
  today: checkToday,
  back: checkBack,
  polish: checkPolish,
  cards: checkCards,
  switch: checkSwitch,
  controls: checkControls,
  sittings: checkSittings,
  redirects: checkRedirects,
  progress: checkProgress,
  stale: checkStale,
  file: checkFile,
  data: checkData,
};

async function runPart(name) {
  const started = Date.now();
  const env = { errors: [], results: null, log: text => console.log(`[${name}] ${text}`) };
  const resultFile = path.join(out, `results-${name}.json`);
  let server;
  fs.mkdirSync(out, { recursive: true });
  try {
    if (name !== 'data') {
      server = await serve();
      env.base = `http://127.0.0.1:${server.address().port}/`;
      env.browser = await launch();
    }
    await PARTS[name](env);
    assert.deepEqual(env.errors, [], 'Page, console or request errors');
    fs.writeFileSync(resultFile, JSON.stringify({ part: name, ok: true, seconds: (Date.now() - started) / 1000, ...env.results, errors: env.errors }, null, 2));
    console.log(`[${name}] PASSED in ${((Date.now() - started) / 1000).toFixed(1)} s`);
    return true;
  } catch (error) {
    fs.writeFileSync(resultFile, JSON.stringify({ part: name, ok: false, message: String(error.message), ...env.results, errors: env.errors }, null, 2));
    console.log(`[${name}] FAILED after ${((Date.now() - started) / 1000).toFixed(1)} s\n${error.stack || error}`);
    if (env.errors.length) console.log(env.errors.slice(0, 10).join('\n'));
    return false;
  } finally {
    if (env.browser) await env.browser.close();
    if (server) { server.closeAllConnections(); server.close(); }
  }
}

async function runAll() {
  const started = Date.now();
  const queue = Object.keys(PARTS), failed = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const ok = await new Promise(resolve => {
        const child = spawn(process.execPath, [__filename, '--part=' + name], { env: process.env });
        let text = '';
        child.stdout.on('data', d => { text += d; });
        child.stderr.on('data', d => { text += d; });
        child.on('close', code => { process.stdout.write(text); resolve(code === 0); });
      });
      if (!ok) failed.push(name);
    }
  }));
  console.log(`\n${Object.keys(PARTS).length - failed.length}/${Object.keys(PARTS).length} parts passed in ${((Date.now() - started) / 1000).toFixed(0)} s` + (failed.length ? ': FAILED ' + failed.join(', ') : ''));
  process.exitCode = failed.length ? 1 : 0;
}

const asked = process.argv.slice(2).find(a => a.startsWith('--part='));
if (!asked) runAll();
else {
  const names = asked.slice('--part='.length).split(',').filter(Boolean);
  const unknown = names.filter(n => !PARTS[n]);
  if (unknown.length || !names.length) { console.error('Unknown part. Parts: ' + Object.keys(PARTS).join(', ')); process.exit(1); }
  (async () => {
    for (const name of names) if (!await runPart(name)) process.exitCode = 1;
  })();
}
