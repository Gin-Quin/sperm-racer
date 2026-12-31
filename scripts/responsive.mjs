// Run against pnpm dev:test. Use the actual fonts and measure the game frame, which can be narrower than the viewport.
import assert from 'node:assert/strict';
import { boot, finishedLevels, launch, phone, player, zoo } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:8787/';
const browser = await launch();
const sizes = [[390, 844], [320, 568], [320, 480], [280, 653], [360, 640], [375, 812], [430, 932], [768, 1024], [1366, 768]];

function check(name) {
  const screen = document.querySelector('#ui .screen');
  const rect = el => el.getBoundingClientRect();
  const frame = rect(document.querySelector('#app'));
  const fail = (what, el) => { throw Error(name + ' / ' + what + ' / ' + el.textContent.slice(0, 60)); };
  const outside = (a, b) => a.left < b.left - 1 || a.right > b.right + 1;
  for (const box of [screen, ...screen.querySelectorAll('.panel, .trips, .grid2, .foot, .foeline span')]) {
    if (box.scrollWidth > box.clientWidth + 1) fail('horizontal overflow', box);
  }
  // The colour and part strips scroll horizontally. Other buttons must fit, including the text inside them.
  for (const button of screen.querySelectorAll('button')) {
    if (button.closest('.strip, .swatches, .page:not(.front)')) continue;
    const bounds = rect(button);
    if (outside(bounds, frame)) fail('button outside game', button);
    const nodes = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    for (let text; (text = nodes.nextNode());) {
      if (text.parentElement.closest('.num, .mini i')) continue; // badges straddle the border
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const line of range.getClientRects()) if (line.width && outside(line, bounds)) fail('label outside button', button);
    }
  }
  if (screen.matches('.home')) {
    if (screen.scrollHeight > screen.clientHeight + 1) fail('menu too tall', screen);
    const toggle = rect(screen.querySelector('.forms'));
    for (const el of screen.querySelectorAll('.plate, .window, .round')) {
      const r = rect(el);
      if (r.right > toggle.left && r.left < toggle.right && r.bottom > toggle.top && r.top < toggle.bottom) fail('form switch overlaps', el);
    }
  }
  if (screen.matches('.levels')) {
    const reel = rect(screen.querySelector('.reel')), card = rect(screen.querySelector('.front .level'));
    if (outside(card, reel) || card.top < reel.top - 1 || card.bottom > reel.bottom + 1) fail('clipped level', screen);
  }
  if (screen.querySelector('.cases')) {
    const labels = [...screen.querySelectorAll('.cases .plate b')];
    const label = name => labels.find(el => el.textContent === name);
    const short = label('Gustave'), long = label('Monique du Placard');
    const size = el => parseFloat(getComputedStyle(el).fontSize);
    if (size(long) >= size(short)) fail('long name not scaled', long);
    for (const [el, lines] of [[short, 1], [long, 2], [label('Raymonde'), 1], [label('Pamplemousse du Frigo'), 2]]) {
      if (el.offsetHeight > lines * parseFloat(getComputedStyle(el).lineHeight) + 1) fail('too many lines', el);
      const word = document.createRange();
      word.setStart(el.firstChild, 0);
      word.setEnd(el.firstChild, el.textContent.split(' ')[0].length);
      if (word.getClientRects().length > 1) fail('split first name', el);
    }
    if (Math.abs(rect(short.nextElementSibling).top - rect(long.nextElementSibling).top) > 1) fail('levels misaligned', long);
  }
}

async function exercise(lang) {
  const p = await phone(browser, { lang, dpr: 1 });
  const beasts = zoo();
  beasts[2].name = 'W'.repeat(22);
  beasts[3].name = 'Raymonde';
  beasts[4].name = 'Pamplemousse du Frigo';
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await boot(p, player({ lang, beasts, feats: finishedLevels(13), sound: false, music: false }), url);
  await p.evaluate(() => document.fonts.ready);
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  };
  for (const [width, height] of sizes) {
    await resize(width, height);
    const prefix = lang + ' ' + width + '×' + height + ' ';
    await p.evaluate(check, prefix + 'home');
    await p.evaluate(() => G.chapters());
    await p.evaluate(check, prefix + 'bonus');
    if (width === 390) {
      await resize(320, 568);
      await p.evaluate(check, lang + ' resized bonus');
      await resize(width, height);
    }
    const screens = {
      settings: () => G.settings(G.home), showcase: () => G.showcase(),
      sheet: () => G.sheet(G.current()), long: () => G.sheet(G.save.beasts[2]),
      training: () => G.training(), multiplayer: () => G.multi(),
      edit: () => { G.retouch(G.save.beasts[2], G.home); document.querySelectorAll('.tabs button')[2].click(); },
    };
    for (const [name, show] of Object.entries(screens)) {
      await p.evaluate(show);
      await p.evaluate(check, prefix + name);
    }
    await p.evaluate(() => G.home());
    await p.evaluate(check, prefix + 'fresh home');
  }
  await resize(320, 568);
  // Supply a local visitor's view even when a service worker handles navigation.
  await p.addInitScript(beasts => {
    const fetch = window.fetch.bind(window);
    window.fetch = (input, init) => input === '/api/shelf/abcdefghij'
      ? Promise.resolve(Response.json({ owner: 'Charlotte', beasts }))
      : fetch(input, init);
  }, beasts);
  await p.goto(url + 'v/abcdefghij');
  await p.locator('.foot .row').waitFor();
  await p.evaluate(check, lang + ' shared showcase');
  assert.deepEqual(p.errs, []);
  await p.context().close();
  console.log('ok  ' + lang + ' · ' + sizes.length + ' sizes, resizing and shared showcase');
}

try {
  for (const lang of ['fr', 'en']) await exercise(lang);
} finally { await browser.close(); }
