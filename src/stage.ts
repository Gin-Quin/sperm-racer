// Runs the frame loop: camera, particles, pop-ups and the in-race display.
import type { Clade } from '../shared/genes';
import { hash } from '../shared/rng';
import * as audio from './audio';
import { hold } from './back';
import { CLADE_COLOR, emblem } from './draw/clades';
import { INK, Pen, setSpriteRes, sprite, type C2 } from './draw/ink';
import { enterWorld, newFrame } from './draw/ink';
import { BODY, DISPLAY, helix, NUC, nucSprite, project, renderRace, rushColor, type View } from './draw/world';
import { LAYER_COL } from './draw/egg';
import { beams, giftIcon, parcel } from './draw/gifts';
import { alarm, dial, pulse, standings, type Board } from './draw/siege';
import { baby, shieldIcon } from './draw/things';
import { bi, ordinal, tr, type Bi } from './i18n';
import { Thumb } from './input';
import { at, type Fork } from './level';
import { BROOD, gust, layerOf, Race, standing, WARN, waveY, wavesPast, type Ev, type Input, type Racer } from './race';
import { BOSS_CARD, geneName, geneShort, GIFT_TXT, LANE_TXT, LEAD, PASS, PASSED } from './text';
import { GIFT_TIME, type Gift } from '../shared/gifts';

interface Part { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; r: number; k: number; c: string; rot: number; world: boolean }
interface Pop { s: string; t: number; c: string; big: boolean }
export type Guide = 'wiggle' | 'steer' | 'dash' | 'back' | 'tap' | null;

export const EMOTES = ['😂', '😱', '😭', '👋', '💀'];
const OUCH: Record<string, Bi> = {
  spike: ['Aïe, ça pique !', 'Ouch, prickly!'], bact: ['Bactérie vexée', 'Offended germ'], worm: ['Ver 1, toi 0', 'Worm 1, you 0'], boulder: ['Strike !', 'Strike!'], gate: ['La porte !', 'Mind the gate!'], rotor: ['Tour de mixeur', 'Through the blender'],
};
const HEARTS = ['#ff7aa8', '#ff4f6d'], CONF = ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a', '#b78bff'];

export class Stage {
  c: C2; thumb: Thumb; W = 400; H = 800;
  race: Race | null = null; mode: 'attract' | 'race' = 'attract';
  /** Finish this high to win something. */
  podium = 0;
  paused = false; guide: Guide = null; guideDone = 0; banner = '';
  /** A full page hides the track: no need to run it. */
  covered = false;
  onTick: ((r: Race, dt: number) => void) | null = null;
  onEvent: ((e: Ev) => void) | null = null;
  clock: (() => number) | null = null;
  private parts: Part[] = []; private pops: Pop[] = []; private toast = { s: '', t: 0, cd: 0 };
  private cam = { x: 0, y: 0, z: 1 }; private low = 0.62; private shake = 0; private flash = 0; private flashC = '#fff';
  private last = 0; private t = 0; private dpr = 1; private q = 1; private slowN = 0; private rankSeen = 0; private rankPop = 0; private count = 9; private auto = 0;
  private hudHot: Record<string, number> = {}; private rel: Racer | null = null;
  topSpeed = 0;
  /** When the alarm went off, and what the Egg was doing a moment ago. */
  private warned = -9; private lungs = 0;
  private letters = [0, 0, 0, 0]; private chain = 0; private path: [number, number][] = []; private streak = 0; private speedSeen = 0;
  private zaps: { x0: number; y0: number; x1: number; y1: number; t: number }[] = [];
  /** Room taken by the notch and the home bar. */
  safeTop = 0; safeBot = 0;
  /** The power on show at the very top: how far the banner has come down, what it says, since when it can be used, and where its icon flies from. */
  private drop = 0; private dropSet = 0; private card: { key: string; since: number; from: [number, number] | null } = { key: '', since: 0, from: null };
  /** The choice being offered, and which way the player is leaning. */
  private fork: { f: Fork; at: number; lane: number; gone: number } | null = null;

  constructor(public cv: HTMLCanvasElement) {
    this.c = cv.getContext('2d', { alpha: false })!;
    this.thumb = new Thumb(cv, () => { const b = cv.getBoundingClientRect(); return { k: 400 / b.width, left: b.left, top: b.top }; });
    const fit = () => this.resize(); window.addEventListener('resize', fit); window.visualViewport?.addEventListener('resize', fit); fit();
    requestAnimationFrame((t) => this.frame(t));
  }
  private resize() {
    const b = this.cv.parentElement!.getBoundingClientRect(); this.W = Math.max(200, b.width); this.H = Math.max(300, b.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2) * this.q;
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    setSpriteRes(Math.min(3, (this.W / 400) * this.dpr));
    const cs = getComputedStyle(document.documentElement); this.safeTop = parseFloat(cs.getPropertyValue('--sat')) || 0; this.safeBot = parseFloat(cs.getPropertyValue('--sab')) || 0;
  }

  // ---------------------------------------------------------------- setup
  attract(race: Race) { this.begin(race); this.mode = 'attract'; race.t = 0; this.thumb.enabled = false; hold(false); }
  begin(race: Race) {
    this.race = race; this.mode = 'race'; this.paused = false; this.parts = []; this.pops = []; this.bubbles = []; this.toast = { s: '', t: 0, cd: 3 }; this.rankSeen = 0; this.count = 9; this.guide = null; this.banner = ''; this.podium = 0; this.rel = null; this.fork = null; enterWorld(race.level.world.look.id); this.clock = null; this.path = []; this.zaps = []; this.chain = 0; this.speedSeen = this.topSpeed = 0; this.hudHot = {}; this.warned = -9; this.lungs = 0; this.drop = 0; this.card = { key: '', since: 0, from: null };
    this.cam = { x: race.level.cx(race.me.y), y: race.me.y, z: 1 }; this.shake = this.flash = 0; this.thumb.clear(); this.thumb.enabled = true; this.last = 0; hold(true);
  }
  spectate(r: Racer | null) { this.rel = r; }

  // ---------------------------------------------------------------- race feedback
  handle = (e: Ev) => {
    const me = !!e.r && e.r === this.race?.me, live = this.mode === 'race', f = audio.fx;
    this.onEvent?.(e);
    if (!live) return;
    const r = this.race!.me, on = me || (Math.abs(e.y - r.y) < 700 && Math.abs(e.x - r.x) < 420);
    const accent = this.race!.level.world.look;
    switch (e.k) {
      case 'stroke': if (me) { if (e.r!.dig <= 0) f.stroke(); if (e.r!.skin.trail) this.trailPuff(e.r!); } break;
      case 'nuc': { const n = (e.r!.letters - 1) % 4; f.letter(n); this.letters[n] = e.a ?? 0; this.hot('letter' + n); if (n === 3) break; this.shake = 5; this.flashIt(NUC[(e.a ?? 0) % 4], 0.3); this.burst(e.x, e.y, 18, [NUC[(e.a ?? 0) % 4], '#fff'], 330, 7, 1); break; }
      case 'sequence': f.sequence(); this.shake = 12; this.flashIt('#ffe45c', 0.65); this.burst(e.x, e.y, 40, CONF, 480, 8, 1); this.pop(tr('GÉANT !', 'GIANT!'), '#ffe45c', true); break;
      case 'gene': f.gene(); this.shake = 6; this.burst(e.x, e.y, 30, CONF, 330, 6, 1); this.pop(tr('Capsule rare !', 'Rare capsule!'), '#ffc93c', true); break;
      case 'shieldgot': f.shield(); this.burst(e.x, e.y, 14, ['#8fe3ff', '#fff'], 260, 5, 1); this.pop(tr('Bouclier !', 'Shield!'), '#8fe3ff'); break;
      case 'unwrap': if (on) this.burst(e.x, e.y, me ? 16 : 5, CONF, me ? 360 : 200, 6, 3); break;
      case 'pocket': if (me) { f.gift(); this.shake = Math.max(this.shake, 4); this.flashIt('#ffe45c', 0.3); } break;
      case 'gift': { const g = e.s as Gift; if (!me) break; f.unleash(); this.shake = Math.max(this.shake, 9); this.flashIt('#fff', 0.35); this.burst(e.x, e.y, 18, ['#ffe45c', '#fff', '#ff7aa8'], 400, 7, 1); this.pop(bi(GIFT_TXT[g].n), '#ffe45c', true); if (g === 'rocket') { f.pipe(); this.shake = 12; } break; }
      case 'giftend': if (me && e.s === 'rocket') { f.pipeout(); this.burst(e.x, e.y, 16, ['#fff6f8', '#ffb3d0'], 340, 6); } break;
      case 'toot': if (on) { f.toot(e.a ?? 1, me); for (let i = 0; i < (me ? 9 : 4); i++) this.parts.push({ x: e.x + (Math.random() - 0.5) * 26, y: e.y - 40, vx: (Math.random() - 0.5) * 120, vy: -90 - Math.random() * 160, g: 60, t: 0, life: 0.7 + Math.random() * 0.4, r: 9 + Math.random() * 10, k: 0, c: ['#b9d94a', '#d8ee8a', '#8fae2e'][i % 3], rot: 0, world: true }); if (me) this.shake = Math.max(this.shake, 6); } break;
      case 'quack': if (on) { f.quack(me); this.burst(e.x, e.y, 6, ['#ffd23c', '#fff'], 220, 5); } break;
      case 'boing': if (on) { f.boing(e.a ?? 1, me); this.burst(e.x, e.y - 30, 6, ['#fff', '#dfe6f5'], 200, 5); } break;
      case 'honk': if (on) { f.honk(); if (me) this.shake = Math.max(this.shake, 6); } break;
      case 'missed': if (me) this.pop(tr('Raté !', 'Missed!'), '#d0b8ff'); break;
      case 'rail': f.ring(); break;
      case 'baby': f.baby(e.a ?? 1); this.burst(e.x, e.y, 5, ['#fff6e6', '#ff9eb5'], 170, 4); if ((e.a ?? 0) === BROOD) this.pop(tr('Famille au complet !', 'Whole family aboard!'), '#ff9eb5', true); break;
      case 'scatter': f.scatter(); for (let i = 0; i < Math.min(10, e.a ?? 0); i++) this.burst(e.x, e.y - 30 - i * 14, 2, ['#fff6e6', '#ff9eb5'], 420, 6); break;
      case 'railend': f.perfect(); this.burst(e.x, e.y, 16, NUC, 330, 5, 1); this.pop(tr('Rail complet !', 'Full rail!'), '#ffe45c'); break;
      case 'pipe': if (me) { f.pipe(); this.shake = 8; } break;
      case 'pipeout': if (me) { f.pipeout(); this.shake = 9; this.burst(e.x, e.y, 20, [accent.accent, '#fff'], 380, 6, 1); } break;
      case 'surf': if (me) { f.surf(); this.burst(e.x, e.y - 20, 18, ['#fff', '#8fe3ff'], 330, 6); this.pop(tr('Tu surfes !', 'Surfing!'), '#8fe3ff', true); } break;
      case 'splash': if (me) { f.splash(); this.burst(e.x, e.y, 14, ['#fff', '#8fe3ff'], 260, 6); if (r.v > 200) this.pop(tr('Glouglou…', 'Glug glug…'), '#8fe3ff'); } break;
      case 'burst': f.burst(); this.shake = 13; this.flashIt('#fff', 0.5); this.burst(e.x, e.y, 34, [accent.soft, accent.accent, '#fff'], 460, 8, 1); this.pop(tr('Passage secret !', 'Secret passage!'), '#ffe45c', true); break;
      case 'skin': if (this.t - (this.hudHot.skin ?? -9) > 2) { this.hot('skin'); f.bump(); this.pop(tr('Plus vite pour casser !', 'Go faster to burst it!'), '#fff'); } break;
      case 'bumper': if (on) { f.bumper(me); this.burst(e.x, e.y, me ? 10 : 4, [accent.accent, '#fff'], 300, 5, 1); if (me) this.shake = Math.max(this.shake, 5); } break;
      case 'whirl': f.whirl(); break;
      case 'dizzy': if (me) { f.goo(); this.shake = 7; this.pop(tr('Tournis…', 'Dizzy…'), '#d0b8ff'); } break;
      case 'roll': f.roll(); break;
      case 'ring': f.ring(); this.burst(e.x, e.y, 6, [accent.accent], 190, 4); break;
      case 'hit': if (me) { const had = e.a ?? 0; f.hit(had); this.shake = 9 + had * 5; this.flashIt('#ff4f6d', 0.35 + had * 0.1); this.burst(e.x, e.y, 10 + Math.round(had * 6), ['#ff4f6d', '#fff'], 240 + had * 90, 6); if (had > 0.6) this.pop(bi(OUCH[e.s ?? ''] ?? OUCH.spike), '#ff8fa3'); } else if (on) this.burst(e.x, e.y, 5, ['#fff'], 150, 4); break;
      case 'bump': f.bump(); this.shake = Math.max(this.shake, 5); this.burst(e.x, e.y, 5, ['#fff'], 140, 4); break;
      case 'touch': f.touch(); break;
      case 'pop': if (on) { f.pop(); this.burst(e.x, e.y, 10, [accent.danger, '#fff'], 280, 6); } break;
      case 'dash': if (me) { f.dash(); this.shake = 5; } break;
      case 'reverse': if (me) { f.spin(); if (e.r!.v > 380) { f.brake(); this.shake = Math.max(this.shake, 3); } } break;
      case 'slap': if (me) f.slap(); if (on) this.burst(e.x, e.y - 40, 10, ['#fff', '#ffe45c'], 260, 4); break;
      case 'power': if (on || me) { f.power(e.s ?? ''); this.powerFx(e); if (me) this.pop(geneName(e.s as Clade, 'power') + tr(' !', '!'), '#ffe45c', true); } break;
      case 'zapring': case 'bolt': if (on) { f.pop(); this.burst(e.x, e.y, 14, ['#ffe94a', '#fff', '#3d9bf5'], 320, 5, 1); } break;
      case 'zap': f.pop(); this.zaps.push({ x0: e.r!.x, y0: e.r!.y, x1: e.x, y1: e.y, t: 0 }); this.burst(e.x, e.y, 10, ['#ffe94a', '#fff'], 260, 5, 1); break;
      case 'strike': { const n = e.a ?? 1; f.strike(n); this.shake = Math.min(14, 7 + n * 1.5); this.burst(e.x, e.y, 14 + n * 3, ['#fff', '#ffe45c', '#ff7aa8'], 380 + n * 30, 6, 1); this.chain = n; this.hot('chain'); if (n === 1 && e.s === 'racer') this.pop(tr('Ricochet !', 'Ricochet!'), '#ffc93c'); break; }
      case 'dethrone': this.pop(tr('Couronne volée !', 'Crown stolen!'), '#ffc93c', true); f.perfect(); break;
      case 'near': f.near(); this.burst(e.x, e.y, 3, ['#fff'], 200, 3); break;
      case 'perfect': f.perfect(); this.pop(tr('Esquive parfaite !', 'Perfect dodge!'), '#8ee06a', true); this.burst(e.x, e.y, 14, ['#8ee06a', '#fff'], 260, 5, 1); break;
      case 'transe': if (me) { f.transe(); this.pop(tr('IVRESSE !', 'SPEED HIGH!'), '#ff7aa8', true); this.flashIt('#ffc93c', 0.35); } break;
      case 'cannon': f.ring(); this.pop(tr('Départ canon !', 'Rocket start!'), '#ffc93c', true); break;
      case 'relaunch': if (me) { f.relaunch(); this.shake = Math.max(this.shake, 3); this.burst(e.x, e.y - 30, 8, ['#ffe45c', '#ff8a3c', '#fff'], 260, 5); } break;
      case 'stretch': f.stretch(); this.pop(tr('Dernière ligne droite !', 'Final stretch!'), '#ffe45c', true); break;
      case 'free': f.shield(); this.pop(tr('Même pas mal !', 'Didn’t feel a thing!'), '#d9a08a'); break;
      case 'shieldpop': if (on) { f.shield(); this.burst(e.x, e.y, 14, ['#fff'], 200, 5); } break;
      case 'shieldup': if (me) f.near(); break;
      case 'stunned': if (me) { f.bump(); this.shake = 8; this.pop(e.s ? tr(`Coup d’épaule de ${e.s} !`, `Shoved by ${e.s}!`) : tr('Aïe !', 'Ouch!'), '#ff8a3c'); } break;
      case 'inked': if (me) { f.goo(); this.pop(e.s ? tr(`${e.s} t’a encré !`, `${e.s} inked you!`) : tr('Plein d’encre !', 'Inked!'), '#b78bff'); } break;
      case 'knock': f.pop(); this.burst(e.x, e.y, 12, ['#fff', '#ffe45c'], 330, 6, 1); break;
      case 'splat': if (on) { f.goo(); this.burst(e.x, e.y, 14, ['#fffaf0', '#ffc338'], 200, 6); } break;
      case 'goo': f.goo(); break;
      case 'bounce': f.ring(); this.burst(e.x, e.y, 8, ['#7ed957'], 160, 4); break;
      case 'noenergy': this.hot('noenergy'); f.bump(); break;
      case 'warn': f.siren(); audio.boss(); this.warned = this.t; break;
      case 'egg': if (me) { f.impact(); audio.boss(); audio.bossCrash(); this.shake = 20; this.flashIt('#fff', 0.7); this.burst(e.x, e.y + 20, 44, ['#ff9ec4', '#ffb3d0', '#fff'], 520, 9); this.pop(tr('FRÉTILLE À FOND !', 'WIGGLE LIKE MAD!'), '#ffe45c', true); } else { f.touch(); this.burst(e.x, e.y + 20, 10, ['#ff9ec4', '#fff'], 280, 6); } break;
      case 'dig': { const n = layerOf(e.a ?? 0), rate = e.r!.rate; if (me) { f.dig(e.a ?? 0, rate); this.shake = Math.max(this.shake, 2 + rate * 0.45); this.burst(e.x, e.y + 22, 2 + Math.round(rate / 2.5), [LAYER_COL[n], '#fff'], 170 + rate * 28, 6, n ? 3 : 0); } else if (Math.random() < 0.3) this.burst(e.x, e.y + 16, 1, [LAYER_COL[n]], 170, 5, n ? 3 : 0); break; }
      case 'layer': { const n = e.a ?? 1; if (!me) { this.burst(e.x, e.y, 9, [LAYER_COL[n - 1], '#fff'], 330, 6, 3); break; } f.layer(n); audio.bossCrash(); this.shake = 22; this.flashIt(LAYER_COL[n - 1], 0.75); this.burst(e.x, e.y, 34, [LAYER_COL[n - 1], '#fff'], 620, 11, 3); this.burst(e.x, e.y, 16, ['#ffe45c', '#fff'], 480, 9, 1); this.pop(n === 1 ? tr('Première couche !', 'First layer down!') : tr('Plus qu’une couche !', 'One layer left!'), LAYER_COL[n], true); break; }
      case 'held': f.perfect(); this.pop(tr('Même pas décoiffé !', 'Not a hair out of place!'), '#8ee06a', true); break;
      case 'swept': this.pop(tr('Reviens vite !', 'Hurry back!'), '#ff8fa3'); break;
      case 'finish': if (me) { f.win(); audio.bossEnd(!this.podium || r.rank <= this.podium); this.shake = 24; this.flashIt('#fff', 0.95); this.burst(e.x, e.y, 60, CONF, 700, 10, 1); for (let i = 0; i < 60; i++) this.confetti(); } else if (r.fin === null) { f.through(); this.burst(e.x, e.y, 20, CONF, 420, 7, 1); const left = this.podium - this.race!.racers.filter((x) => x.fin !== null).length, who = e.r!.name; this.say(left > 0 ? tr(`${who} est passé ! Reste ${left} place${left > 1 ? 's' : ''}.`, `${who} is in! ${left} place${left > 1 ? 's' : ''} left.`) : tr(`${who} est passé !`, `${who} is in!`), true); } break;
      case 'emote': if (e.r) this.bubble(e.r, e.a ?? 0); break;
    }
  };
  bubble(r: Racer, i: number) { this.bubbles = this.bubbles.filter((b) => b.r !== r); this.bubbles.push({ r, s: EMOTES[Math.max(0, Math.min(EMOTES.length - 1, Math.floor(i)))], t: 0 }); audio.fx.near(); }
  private bubbles: { r: Racer; s: string; t: number }[] = [];
  private hot(k: string) { this.hudHot[k] = this.t; }
  pop(s: string, c = '#fff', big = false) { this.pops = this.pops.filter((p) => p.s !== s && (!big || p.big)).slice(-1); this.pops.push({ s, t: 0, c, big }); }
  say(s: string, force = false) { if (this.toast.cd > 0 && !force) return; this.toast = { s, t: 2.4, cd: 9 }; }
  flashIt(c: string, a: number) { this.flash = a; this.flashC = c; }
  private burst(x: number, y: number, n: number, cols: string[], sp: number, r: number, k = 0) {
    if (this.parts.length > 260) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.35 + Math.random() * 0.65); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, g: -120, t: 0, life: 0.45 + Math.random() * 0.35, r: r * (0.6 + Math.random() * 0.7), k, c: cols[i % cols.length], rot: a, world: true }); }
  }
  confetti() { this.parts.push({ x: Math.random() * this.W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 90, vy: 160 + Math.random() * 160, g: 40, t: 0, life: 3.4, r: 5 + Math.random() * 4, k: 3, c: CONF[Math.floor(Math.random() * 5)], rot: Math.random() * 6, world: false }); }
  private trailPuff(r: Racer) {
    const k = r.skin.trail % 6, cols = [['#ffffff'], ['#ffe45c', '#fff'], HEARTS, CONF, ['#5fd3f3', '#b78bff'], ['#ff8a3c', '#ffe45c']][k];
    for (let i = 0; i < 2; i++) this.parts.push({ x: r.x + (Math.random() - 0.5) * 16, y: r.y - 56, vx: (Math.random() - 0.5) * 70, vy: -40, g: 0, t: 0, life: 0.55, r: k ? 5 : 3.4, k: [0, 1, 2, 3, 4, 0][k], c: cols[Math.floor(Math.random() * cols.length)], rot: Math.random() * 6, world: true });
  }
  private powerFx(e: Ev) {
    const c = e.s && e.s in CLADE_COLOR ? CLADE_COLOR[e.s as keyof typeof CLADE_COLOR] : null; if (!c) return;
    if (e.s === 'octo') for (let i = 0; i < 26; i++) this.parts.push({ x: e.x + (Math.random() - 0.5) * 90, y: e.y - 30 - Math.random() * 90, vx: (Math.random() - 0.5) * 130, vy: -160 * Math.random(), g: 0, t: 0, life: 1.3 + Math.random() * 0.7, r: 13 + Math.random() * 15, k: 0, c: '#1b0f3a', rot: 0, world: true });
    else this.burst(e.x, e.y, 22, [c.a, c.b, c.c], 330, 7, e.s === 'eel' ? 1 : 0);
  }

  // ---------------------------------------------------------------- loop
  private frame(ts: number) {
    requestAnimationFrame((t) => this.frame(t));
    const raw = this.last ? (ts - this.last) / 1000 : 0.016; this.last = ts; if (this.covered) return; newFrame();
    const dt = Math.min(0.05, raw); this.t += dt;
    // Drop resolution on slow phones rather than dropping frames
    if (raw > 0.024 && raw < 0.2) this.slowN++; else this.slowN = Math.max(0, this.slowN - 0.5);
    if (this.slowN > 70 && this.q > 0.55) { this.q *= 0.8; this.slowN = 0; this.resize(); }
    const r = this.race; if (!r) { this.c.fillStyle = '#ffe3c9'; this.c.fillRect(0, 0, 9999, 9999); return; }
    if (this.clock) r.t = this.clock();
    if (!this.paused) {
      const inp = this.mode === 'attract' ? this.autopilot(r, dt) : this.taps(r, this.thumb.read(dt)), reach = Math.pow(0.95 / this.cam.z, 0.7);
      // Zoomed out, the same flick of the thumb must still cross the same share of the screen.
      if (this.mode === 'race') { inp.dx *= reach; inp.k = reach; }
      r.step(this.mode === 'race' ? r.pace(dt) : dt, inp); this.camera(r, dt); this.commentary(r, dt);
      if (this.mode === 'race') { this.listen(r, dt); this.watchForks(r); }
      if (this.mode === 'race' && r.me.fin === null) audio.siege(r.me.dig > 0 ? r.me.dig * 3 : -1, r.me.rate);
      if (this.mode === 'race') audio.setGroove(Math.min(1, r.me.groove), r.t > 0 && r.me.fin === null ? r.me.rush : 0, r.t > 0 ? r.me.v : 0);
      this.onTick?.(r, dt);
    }
    this.draw(r, dt);
  }
  private autopilot(r: Race, dt: number): Input {
    const m = r.me, L = r.level; m.inv = 1; m.rush = Math.min(m.rush, 0.8); this.auto -= dt;
    if (m.y > L.len - 1500) { for (const o of r.racers) { o.y -= L.len - 3000; o.x = o.tx = o.px = L.cx(o.y); } this.cam.y = m.y; this.cam.x = m.x; }
    const strokes = this.auto <= 0 ? [{ amp: 60, dt: 0.27 }] : []; if (this.auto <= 0) this.auto = 0.27;
    const [a, b] = L.span(m.x, m.y + 140);
    return { dx: (a + (b - a) * (0.5 + 0.26 * Math.sin(this.t * 0.7)) - m.tx) * dt * 2, strokes, moves: m.pocket && Math.random() < dt * 0.7 ? ['power'] : [], still: this.t % 11 > 10.3 ? 1 : 0 };
  }
  /** A tap on the creature sets its power off. Anywhere else, the creature waves to say where. */
  private taps(r: Race, inp: Input): Input {
    const l = this.thumb.taps.splice(0), k = this.W / 400; if (!l.length || !r.ready(r.me)) return inp;
    const v = this.view(), [x, y] = project(v, r.me.x, r.me.y), Z = v.S * v.fat;
    if (l.some((p) => Math.hypot(p.x * k - x, p.y * k - y - 12 * Z) < Math.max(66 * k, 74 * Z))) inp.moves.push('power'); else { this.hot('here'); audio.fx.touch(); }
    return inp;
  }
  /** Backs off when the water widens or the speed climbs, and closes in on a single path. */
  private camera(r: Race, dt: number) {
    this.shake = Math.max(0, this.shake - 32 * dt); this.flash = Math.max(0, this.flash - 1.9 * dt); const f = this.rel ?? r.me, L = r.level;
    if (this.mode === 'race' && f.dig > 0) { // face to face with the Egg: everybody in the picture, closer and closer
      const q = (s: number) => 1 - Math.exp(-s * dt), z = f.fin !== null ? 0.68 : 0.6 + 0.05 * f.dig; this.cam.z += (z - this.cam.z) * q(3.2); this.low += (0.655 - this.low) * q(3.5); this.cam.y += (L.len - this.cam.y) * q(5); this.cam.x += (L.cx(L.len) - this.cam.x) * q(4); return;
    }
    const far = f.y + Math.min(560, 170 + f.v * 0.45); let a = 1e9, b = -1e9;
    if (f.pipe) { a = f.x - 230; b = f.x + 230; } else for (const y of [f.y - 30, (f.y + far) / 2, far]) { const [p, q] = L.span(f.x, y); a = Math.min(a, p); b = Math.max(b, q); }
    const need = Math.max(420, Math.min(740, b - a + 90)), want = Math.max(0.54, Math.min(400 / need, 0.96 - Math.min(0.28, Math.max(0, f.v - 380) / 2300)));
    this.cam.z += (want - this.cam.z) * (1 - Math.exp(-(want < this.cam.z ? 2.4 : 1.3) * dt)); this.low += (0.62 + (this.mode === 'race' ? Math.min(0.1, Math.max(0, f.v - 420) / 5000) : -0.02) - this.low) * (1 - Math.exp(-1.8 * dt));
    this.cam.y += (f.y + Math.min(60, f.v * 0.09) - this.cam.y) * (1 - Math.exp(-(this.rel ? 4 : 13) * dt)); if (!this.rel) this.cam.y = Math.max(this.cam.y, f.y - 40);
    const free = Math.max(0, (b - a + 90 - 400 / this.cam.z) / 2), mid = (a + b) / 2, off = f.x - mid, cx = mid + Math.max(-free, Math.min(free, off)) + Math.max(-34, Math.min(34, off * 0.18));
    this.cam.x += (cx - this.cam.x) * (1 - Math.exp(-(f.pipe ? 9 : 5.2) * dt));
  }
  private tick = 0; private windy = 0;
  /** Sounds that follow the track rather than a single event. */
  private listen(r: Race, dt: number) {
    const a = r.me.dig > 0 && r.me.fin === null ? Math.sign(r.air) : 0; if (a !== this.lungs) { this.lungs = a; if (a > 0) { audio.fx.inhale(); this.pop(tr('Il prend son souffle…', 'It takes a deep breath…'), '#8fe3ff'); } if (a < 0) { audio.fx.blow(); this.shake = 14; } } if (a < 0) this.shake = Math.max(this.shake, 6);
    if (r.me.rail && (this.tick -= dt) <= 0) { this.tick = 0.085; audio.fx.tick(Math.min(1, r.me.rail.got)); }
    if (r.wind && !this.windy) audio.fx.gust(gust(r.t + 1.5)); this.windy = r.wind;
  }
  /** Which fork comes next, and which of its paths the player is heading for. */
  private watchForks(r: Race) {
    const m = r.me, L = r.level; if (this.fork && (m.y > this.fork.f.gate || m.fin !== null)) { this.fork.gone ||= this.t; if (this.t - this.fork.gone > 0.5) this.fork = null; }
    for (const f of L.forks) {
      if (m.y < f.y - 1500 || m.y > f.gate) continue;
      if (this.fork?.f !== f) this.fork = { f, at: this.t, lane: -1, gone: 0 };
      const K = f.lanes.length; let lane = 0; if (m.y < f.y) lane = Math.floor(Math.max(0, Math.min(0.999, (m.x - at(L.lo, m.y)) / Math.max(1, at(L.hi, m.y) - at(L.lo, m.y)))) * K);
      else for (const h of L.holesNear(m.y)) if (h.y0 === f.y && (at(h.lo, m.y - h.y0) + at(h.hi, m.y - h.y0)) / 2 < m.x) lane++;
      if (lane !== this.fork.lane && this.fork.lane >= 0) audio.fx.touch(); this.fork.lane = Math.min(K - 1, lane);
    }
  }
  private commentary(r: Race, dt: number) {
    this.toast.t -= dt; this.toast.cd -= dt;
    const c = Math.ceil(-r.t);
    if (this.mode === 'race' && r.t < 0.05 && c !== this.count && c <= 3) { this.count = c; if (!r.tuto) audio.fx.count(c <= 0); }
    if (this.mode !== 'race' || r.tuto || r.t < 2 || r.me.fin !== null) { this.rankSeen = r.me.rank; return; }
    const k = r.me.rank;
    if (k !== this.rankSeen) {
      const up = k < this.rankSeen, other = r.order[up ? k : k - 2]; this.rankPop = this.t; this.rankSeen = k;
      if (other) { const l: Bi[] = up ? (k === 1 ? LEAD : PASS) : PASSED; this.say(bi(l[hash(other.name + k + Math.floor(r.t)) % l.length]).replace('{n}', other.name)); }
    }
  }

  // ---------------------------------------------------------------- drawing
  private view(boil = 0): View { return { W: this.W, H: this.H, S: (this.W / 400) * this.cam.z, camX: this.cam.x, camY: this.cam.y, boil, t: this.t, anchor: this.low, fat: Math.max(1, Math.pow(0.8 / this.cam.z, 0.55)) }; }
  private draw(r: Race, dt: number) {
    const c = this.c, W = this.W, H = this.H, boil = Math.floor(this.t * 7) % 3, sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    c.setTransform(this.dpr, 0, 0, this.dpr, Math.round(sx * this.dpr), Math.round(sy * this.dpr));
    const v = this.view(boil); v.hush = this.pops.length > 0 || this.toast.t > 0 || !!this.banner;
    renderRace(c, r, v, () => { if (this.mode === 'race') { this.speedFx(r, v); this.brood(r, v); } }); if (this.mode === 'race') this.streaks(r, dt); this.particles(v, dt);
    for (const z of this.zaps) { z.t += dt; const [x0, y0] = project(v, z.x0, z.y0), [x1, y1] = project(v, z.x1, z.y1); for (const [w, col] of [[9, INK], [5, '#ffe94a'], [2, '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * v.S; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(x0 + ((x1 - x0) * i) / 6 + (i % 6 ? Math.sin(i * 47 + Math.floor(z.t * 30) * 9) * 13 : 0), y0 + ((y1 - y0) * i) / 6); c.stroke(); } }
    this.zaps = this.zaps.filter((z) => z.t < 0.22);
    if (this.mode === 'race') this.meGauges(r, v);
    for (const b of this.bubbles) {
      b.t += dt; const [x, y0] = project(v, ...this.where(r, b.r)), y = Math.max(120, Math.min(H - 120, y0)) - 58 * v.S, z = v.S * Math.min(1, b.t * 7);
      c.save(); c.translate(x, y); c.scale(z, z); new Pen(c, 4, boil).shape([[-24, -20], [0, -25], [24, -20], [25, 12], [8, 17], [0, 28], [-6, 17], [-25, 12]], { f: '#fff6e6', lw: 3 }); c.font = '26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(b.s, 0, -2); c.restore();
    }
    this.bubbles = this.bubbles.filter((b) => b.t < 2.4);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.flash > 0) { c.globalAlpha = this.flash; c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.mode === 'race') { if (r.me.ink > 0) this.inkScreen(Math.min(1, r.me.ink)); this.thumbTrail(); this.hud(r, boil, dt); }
  }

  private particles(v: View, dt: number) {
    const c = this.c;
    for (const p of this.parts) {
      p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const [x, y] = p.world ? project(v, p.x, p.y) : [p.x, p.y], a = Math.max(0, 1 - p.t / p.life), s = (p.world ? v.S : 1) * p.r * (p.k === 0 ? 0.5 + a * 0.5 : 1);
      c.globalAlpha = Math.min(1, a * 2); c.fillStyle = p.c;
      if (p.k === 0) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
      else { c.save(); c.translate(x, y); c.rotate(p.rot + p.t * 5); c.beginPath();
        if (p.k === 1) for (let i = 0; i < 8; i++) { const q = i % 2 ? s * 0.4 : s * 1.3, b = (i * Math.PI) / 4; c.lineTo(Math.cos(b) * q, Math.sin(b) * q); }
        else if (p.k === 2) { c.rotate(-p.rot - p.t * 5); c.moveTo(0, s); c.bezierCurveTo(-s * 1.8, -s * 0.4, -s * 0.7, -s * 1.5, 0, -s * 0.4); c.bezierCurveTo(s * 0.7, -s * 1.5, s * 1.8, -s * 0.4, 0, s); }
        else if (p.k === 4) { c.rotate(-p.rot - p.t * 5); c.ellipse(0, s * 0.6, s * 0.7, s * 0.5, -0.3, 0, 7); c.rect(s * 0.45, -s * 1.5, s * 0.3, s * 2); }
        else c.rect(-s * 0.7, -s * 0.35, s * 1.4, s * 0.7 * Math.abs(Math.cos(p.t * 7)) + 1);
        c.fill(); c.restore(); }
    }
    c.globalAlpha = 1; this.parts = this.parts.filter((p) => p.t < p.life);
  }

  /** Rush and energy hug the player, where the eyes already are. */
  private meGauges(r: Race, v: View) {
    const m = r.me; if (m.dig > 0 || (r.t < 0 && !r.tuto)) return;
    const c = this.c, Z = v.S * v.fat, [x, y] = project(v, m.x, m.y), big = 1 + (m.mega > 0 ? 0.7 : 0), R = 46 * Z * big, no = this.t - (this.hudHot.noenergy ?? -9) < 0.45;
    c.lineCap = 'round';
    const arc = (a0: number, a1: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * Z; c.beginPath(); c.arc(x, y, R, a0, a1); c.stroke(); };
    // Rush on the right
    arc(-0.8, 0.8, 10, INK); const g = Math.min(1, m.rush / m.st.rushMax); if (g > 0.02) arc(0.8 - 1.6 * g, 0.8, 5.6, m.rush > 2.6 ? CONF[Math.floor(this.t * 12) % 5] : rushColor(m.rush + 0.75));
    // Energy pips on the left
    const n = m.st.energy, gap = 1.4 / n;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + 0.7 - gap * (i + 0.5), f = Math.max(0, Math.min(1, m.energy - i)), px = x + Math.cos(a) * R, py = y + Math.sin(a) * R, q = 6.4 * Z;
      c.fillStyle = no ? '#ff4f6d' : INK; c.beginPath(); c.arc(px, py, q, 0, 7); c.fill();
      c.fillStyle = f >= 1 ? '#ffe45c' : '#ff8a3c'; c.beginPath(); c.arc(px, py, q * 0.68 * (f >= 1 ? 1 : f * 0.8), 0, 7); c.fill();
    }
    // A power is waiting: rings call for a tap, and a word says so now and then
    if (r.ready(m)) {
      const since = this.t - this.card.since, asked = this.t - (this.hudHot.here ?? -9), call = asked < 1.6 || since < 2.6 || since % 6 < 1.4;
      for (let i = 0; i < 2; i++) { const f = (this.t * 1.15 + i / 2) % 1, q = R * (0.75 + f * 1.05); c.globalAlpha = (1 - f) * 0.95; c.strokeStyle = INK; c.lineWidth = 8 * Z * (1 - f * 0.6); c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke(); c.strokeStyle = i ? '#fff' : '#ffe45c'; c.lineWidth = 4.6 * Z * (1 - f * 0.6); c.stroke(); } c.globalAlpha = 1;
      if (call) this.text(tr('TAPE !', 'TAP!'), x, y + 84 * Z * big, (24 + Math.sin(this.t * 13) * 2 + (asked < 1.6 ? 9 : 0)) * (this.W / 400), { f: '#ffe45c' });
    }
    // Reversing: a spring being wound up
    if (m.brake > 0) { const q = Math.min(1, m.brake / 0.6); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11 * Z; c.beginPath(); c.arc(x, y, R + 16 * Z, Math.PI * 0.5 - 0.8 * q, Math.PI * 0.5 + 0.8 * q); c.stroke(); c.strokeStyle = q >= 1 ? '#ffe45c' : '#fff'; c.lineWidth = 6 * Z; c.stroke(); }
    // What a flick would hit
    if (m.energy >= 1 && !m.strike && m.stun <= 0) { const t = r.aimAt(null); if (t) {
      const [tx, ty] = r.posOf(t), [px, py] = project(v, tx, ty), q = (30 + Math.sin(this.t * 12) * 3) * Z, hot = r.rico > 0; c.save(); c.translate(px, py); c.rotate(this.t * (hot ? 4 : 1.6)); c.lineCap = 'round';
      for (const [w, col] of [[8, INK], [4, hot ? '#ffe45c' : '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * Z; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, q, i * 2.094, i * 2.094 + 1.1); c.stroke(); } } c.restore();
    } }
  }

  /** Ribbon of light behind the player, longer and hotter with the rush. */
  private speedFx(r: Race, v: View) {
    const m = r.me, c = this.c, f = Math.max(0, Math.min(1, (m.v - 480) / 560)); if (r.t <= 0 || !r.started || m.dig > 0) return; this.topSpeed = Math.max(this.topSpeed, Math.round(m.v / 4));
    if (!this.paused) { this.path.push([m.x, m.y - 30]); while (this.path.length > 60) this.path.shift(); }
    const n = Math.round(6 + 20 * f), p = this.path.slice(-n);
    if (m.rush > 0.5 && p.length > 3) {
      const col = m.mega > 0 ? CONF[Math.floor(this.t * 10) % 5] : rushColor(m.rush), L: number[][] = [], q: number[][] = [];
      p.forEach(([x, y], i) => { const [sx, sy] = project(v, x, y), w = (i / p.length) * (7 + 9 * f) * v.S * (m.mega > 0 ? 1.8 : 1); L.push([sx - w, sy]); q.push([sx + w, sy]); });
      c.globalAlpha = 0.3 + 0.35 * f; c.fillStyle = col; c.beginPath(); for (const [x, y] of L) c.lineTo(x, y); for (const [x, y] of q.reverse()) c.lineTo(x, y); c.fill(); c.globalAlpha = 1;
    }
  }
  /** The little ones follow in the player's wake. */
  private brood(r: Race, v: View) {
    const m = r.me; if (!m.babies || this.path.length < 2 || m.pipe) return; const c = this.c;
    if (m.dig > 0) { const [x, y] = project(v, ...this.where(r, m)); for (let i = 0; i < m.babies; i++) { const a = (i - (m.babies - 1) / 2) * 0.3, z = v.S * v.fat * 0.85, d = 74 * v.S * v.fat + Math.abs(Math.sin(this.t * 9 + i)) * 7; c.save(); c.translate(x + Math.sin(a) * d, y + Math.cos(a) * d); c.scale(z, z); c.rotate(-a + Math.sin(this.t * 15 + i) * 0.25); baby(c, Math.floor(this.t * 7) + i); c.restore(); } return; }
    let k = this.path.length - 1, gone = 0, want = 46;
    for (let i = 0; i < m.babies; i++) {
      while (k > 0 && gone < want) { const [ax, ay] = this.path[k], [bx, by] = this.path[k - 1]; gone += Math.hypot(ax - bx, ay - by); k--; } if (gone < want && i) break;
      const [px, py] = this.path[k], [x, y] = project(v, px + Math.sin(this.t * 13 - i * 1.1) * 7, py + 20), z = v.S * v.fat * 0.92; c.save(); c.translate(x, y); c.scale(z, z); c.rotate(Math.sin(this.t * 13 - i * 1.1 + 1) * 0.3); baby(c, Math.floor(this.t * 7) + i); c.restore(); want += 27;
    }
  }
  /** Air streaks along the edges of the screen. */
  private streaks(r: Race, dt: number) {
    const m = r.me, c = this.c, f = Math.max(0, Math.min(1, (m.v - 480) / 560)); if (r.t <= 0 || f <= 0.05 || m.dig > 0) return;
    this.streak += dt * (900 + 2600 * f); c.strokeStyle = '#fff'; c.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, d = 0.5 + side * (0.36 + 0.15 * (((i * 37) % 10) / 10)), H = this.H + 400, y = (this.streak * (0.75 + ((i * 13) % 7) / 14) + i * 271) % H - 200, l = (60 + 260 * f) * (0.6 + ((i * 7) % 5) / 6);
      c.globalAlpha = 0.5 * f * (0.5 + ((i * 11) % 5) / 8); c.lineWidth = 2 + 2.5 * f; c.beginPath(); c.moveTo(d * this.W, y); c.lineTo(d * this.W + side * l * 0.05, y + l); c.stroke();
    }
    c.globalAlpha = 1;
  }

  private inkScreen(a: number) {
    const c = this.c, W = this.W, H = this.H; c.globalAlpha = Math.min(0.82, a * 1.4); c.fillStyle = '#1b0f3a';
    for (const [x, y, r] of [[0.28, 0.3, 0.17], [0.72, 0.4, 0.15], [0.55, 0.17, 0.12]]) {
      c.beginPath(); for (let i = 0; i <= 60; i++) { const b = (i / 60) * 6.283, q = r * W * (1 + 0.16 * Math.sin(b * 5 + x * 9) + 0.07 * Math.sin(b * 9)); c.lineTo(x * W + Math.cos(b) * q, y * H + Math.sin(b) * q); } c.fill();
      c.beginPath(); c.roundRect(x * W - 6, y * H, 12, r * W * (1.3 + (1 - a) * 0.8), 6); c.fill();
    }
    c.globalAlpha = 1;
  }

  private thumbTrail() {
    const tr2 = this.thumb.trail, c = this.c, k = this.W / 400, now = performance.now(); if (tr2.length < 2) return;
    c.lineCap = 'round';
    for (let i = 1; i < tr2.length; i++) { const a = 1 - (now - tr2[i].t) / 420; if (a <= 0) continue; c.globalAlpha = a * 0.5; c.strokeStyle = '#fff'; c.lineWidth = 14 * a * k; c.beginPath(); c.moveTo(tr2[i - 1].x * k, tr2[i - 1].y * k); c.lineTo(tr2[i].x * k, tr2[i].y * k); c.stroke(); }
    c.globalAlpha = 1;
  }

  text(s: string, x: number, y: number, size: number, o: { f?: string; a?: CanvasTextAlign; font?: string; lw?: number; s?: string; w?: number } = {}) {
    const c = this.c; c.font = `${o.font ? '800 ' : ''}${size}px ${o.font ?? DISPLAY}`; c.textAlign = o.a ?? 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (o.w) { const w = c.measureText(s).width; if (w > o.w) c.font = `${o.font ? '800 ' : ''}${(size * o.w) / w}px ${o.font ?? DISPLAY}`; }
    if (o.lw !== 0) { c.lineWidth = o.lw ?? size * 0.24; c.strokeStyle = o.s ?? INK; c.strokeText(s, x, y); }
    c.fillStyle = o.f ?? '#fff'; c.fillText(s, x, y);
  }

  private where(r: Race, x: Racer): [number, number] { const [a, b] = standing(r.level, x); return [a, b]; }
  /** The power, at the very top: flashing while it waits for a tap, then emptying as it works. Pushes the rest of the display down, and returns by how much. */
  private powerCard(r: Race, k: number, dt: number, boil: number): number {
    const c = this.c, W = this.W, m = r.me, t = this.t, w = r.ready(m), g = w ? ('gift' in w ? w.gift : null) : m.gift, clade = w && 'clade' in w ? w.clade : null, key = m.dig > 0 || m.fin !== null || r.t < 0 ? '' : (w ? 'tap ' : m.gift ? 'on ' : '') + (g ?? clade ?? '');
    if (key !== this.card.key) { const fresh = !!w && this.mode === 'race'; if (key) this.card = { key, since: t, from: fresh && 'gift' in w! ? project(this.view(), m.x, m.y) : null }; else this.card.key = ''; if (fresh && clade) audio.fx.near(); }
    this.drop += ((key ? 1 : 0) - this.drop) * (1 - Math.exp(-(key ? 16 : 9) * dt)); if (this.drop < 0.004) this.drop = 0;
    const down = Math.round(66 * k * this.drop); if (down !== this.dropSet) { this.dropSet = down; document.documentElement.style.setProperty('--drop', down + 'px'); } if (!key) return down;
    const age = t - this.card.since, x0 = 9 * k, w0 = W - 18 * k, h = 56 * k, y0 = 8 * k + this.safeTop - (1 - Math.min(1, this.drop * 1.15)) * 90 * k, beat = w ? 1 + Math.max(0, 0.3 - age) * 0.5 + Math.sin(t * 9) * 0.012 : 1, late = !!w && m.y > r.level.len - WARN, ix = x0 + 33 * k, iy = y0 + h / 2;
    c.save(); c.translate(W / 2, iy); c.scale(beat, beat); c.translate(-W / 2, -iy);
    c.fillStyle = INK; c.beginPath(); c.roundRect(x0 + 1 * k, y0 + 5 * k, w0, h, 19 * k); c.fill(); c.beginPath(); c.roundRect(x0, y0, w0, h, 19 * k); c.fillStyle = w ? (Math.floor(t * 5) % 2 ? '#ffe45c' : '#ffd02e') : '#fff3df'; c.fill();
    c.save(); c.clip();
    if (w) { c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = -1; i < 7; i++) { const x = x0 + ((i * 74 + t * 96) % 518) * k - 60 * k; c.beginPath(); c.moveTo(x, y0 + h); c.lineTo(x + 30 * k, y0 + h); c.lineTo(x + 58 * k, y0); c.lineTo(x + 28 * k, y0); c.fill(); } }
    else { const f = Math.max(0, m.giftT / GIFT_TIME[g!]); c.fillStyle = f < 0.25 && Math.floor(t * 8) % 2 ? '#ff8fa3' : '#8ee06a'; c.fillRect(x0, y0, w0 * f, h); }
    c.restore(); c.beginPath(); c.roundRect(x0, y0, w0, h, 19 * k); c.strokeStyle = INK; c.lineWidth = 3.4 * k; c.stroke();
    const tx = x0 + 66 * k, room = w0 - (w ? 128 : 80) * k; this.text(g ? bi(GIFT_TXT[g].n) : geneName(clade!, 'power') + tr(' !', '!'), tx, y0 + 20 * k, 22 * k, { a: 'left', lw: 0, f: INK, w: room });
    this.text(w ? (late ? tr('Vite, avant l’Ovule !', 'Quick, before the Egg!') : tr('Tape sur ta créature !', 'Tap your creature!')) : g ? bi(GIFT_TXT[g].d) : geneShort(clade!, 'power'), tx, y0 + 41 * k, 16.5 * k, { a: 'left', lw: 0, f: INK, font: BODY, w: room });
    if (w) { c.save(); c.translate(x0 + w0 - 33 * k, iy + 5 * k); this.finger(k * 0.42, t); c.restore(); }
    c.restore();
    // The icon leaves the creature and lands in the banner.
    const f = this.card.from ? Math.min(1, age / 0.45) : 1, e = f * f * (3 - 2 * f), [fx, fy] = this.card.from ?? [ix, iy], x = fx + (ix - fx) * e, y = fy + (iy - fy) * e, z = k * (1 + Math.sin(f * Math.PI) * 0.9 + (w ? Math.sin(t * 9) * 0.05 : 0));
    c.save(); c.translate(x, y); c.scale(z, z); if (w) { c.save(); c.rotate(t * 1.4); c.scale(0.5, 0.5); beams(c, '#ffffff'); c.restore(); } c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 24.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 21.5, 0, 7); c.fill();
    if (g) { c.scale(0.8, 0.8); sprite(c, 'gift' + g, 60, 66, boil, (p) => giftIcon(p, g)); } else { c.fillStyle = CLADE_COLOR[clade!].c; c.beginPath(); c.arc(0, 0, 21.5, 0, 7); c.fill(); c.scale(0.78, 0.78); sprite(c, 'emb' + clade, 54, 54, boil, (p) => emblem(p, clade!)); } c.restore();
    return down;
  }
  /** A thumb tapping away, and the ripple it makes. */
  private finger(k: number, t: number) {
    const c = this.c, f = (t * 1.5) % 1, on = f < 0.3 ? 0.94 : 1, wave = 1 - f / 0.75; c.save(); c.scale(k, k);
    if (wave > 0) { c.save(); c.globalAlpha *= wave; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(0, -24, 14 + f * 50, 0, 7); c.stroke(); c.restore(); }
    c.translate(0, on < 1 ? 0 : 10); c.scale(on, on); this.thumbSprite(); c.restore();
  }
  private thumbSprite() { sprite(this.c, 'thumb', 90, 130, Math.floor(this.t * 7) % 3, (q) => { q.shape([[-17, 58], [-20, 10], [-17, -18], [0, -30], [17, -18], [20, 10], [17, 58]], { f: '#ffd0b0', lw: 3.6 }); q.shape([[-10, -8], [-8, -20], [0, -23], [8, -20], [10, -8], [0, -3]], { f: '#fff0e4', lw: 2.4 }); q.line([[-9, 16], [0, 19], [9, 16]], 2.4); }); }
  private hud(r: Race, boil: number, dt: number) {
    const c = this.c, W = this.W, H = this.H, k = W / 400, m = r.me, top = 12 + this.safeTop + this.powerCard(r, k, dt, boil), bot = H - 14 - this.safeBot, siege = m.dig > 0, board: Board = { c, W, H, k, top, t: this.t, boil, text: (...a) => this.text(...a) }; if (siege && m.fin === null) pulse(board, r);
    if (!r.tuto) {
      const ok = !this.podium || m.rank <= this.podium, z = 1 + Math.max(0, 0.35 - (this.t - this.rankPop)) * 0.9;
      this.text(ordinal(m.rank), 16 * k, top + 26 * k, 44 * k * z, { a: 'left', f: ok ? '#ffe45c' : '#ff8fa3' });
      this.text(tr(`sur ${r.racers.length}`, `of ${r.racers.length}`), 18 * k, top + 58 * k, 13 * k, { a: 'left', font: BODY, f: ok ? '#fff' : '#ffc0cc' });
      if (siege) { standings(board, r); if (m.fin === null) { this.text(r.level.world.gold ? tr('L’OVULE EN OR', 'THE GOLDEN EGG') : tr('L’OVULE', 'THE EGG'), W - 14 * k, top + 26 * k, 27 * k, { a: 'right', f: '#ff7aa8', w: 142 * k }); this.text(tr(`couche ${layerOf(m.dig) + 1} sur 3`, `layer ${layerOf(m.dig) + 1} of 3`), W - 14 * k, top + 51 * k, 13 * k, { a: 'right', font: BODY }); } } else this.progress(r, k, top);
    }
    // The four letters of the current sequence
    if (!siege && (!r.tuto || m.letters > 0)) {
      const done = m.mega > 0 && m.letters && m.letters % 4 === 0 ? 4 : m.letters % 4;
      for (let i = 0; i < 4; i++) { const x = W - (122 - i * 34) * k, y = top + 24 * k, age = this.t - (this.hudHot['letter' + i] ?? -9), full = i < done; c.fillStyle = INK; c.globalAlpha = full ? 1 : 0.4; c.beginPath(); c.arc(x, y, 16 * k, 0, 7); c.fill(); c.globalAlpha = 1; if (!full) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2 * k; c.stroke(); }
        if (full) { c.save(); c.translate(x, y + (m.mega > 0 ? Math.sin(this.t * 14 + i) * 4 * k : 0)); const q = k * (1.12 + Math.max(0, 0.4 - age) * 2.4); c.scale(q, q); nucSprite(c, this.letters[i], boil); c.restore(); } }
      if (m.mega > 0) { const w = 134 * k * Math.min(1, m.mega / 3.4); c.fillStyle = INK; c.beginPath(); c.roundRect(W - 141 * k, top + 45 * k, 138 * k, 9 * k, 5 * k); c.fill(); c.fillStyle = '#ffe45c'; c.beginPath(); c.roundRect(W - 139 * k, top + 47 * k, Math.max(5 * k, w), 5 * k, 3 * k); c.fill(); }
    }
    // Speed, growing with the rush
    if (r.t > 0 && !siege) { const q = Math.min(1, m.rush / 3), v = Math.round(m.v / 4); this.speedSeen += (v - this.speedSeen) * 0.2; const j = q > 0.6 ? (q - 0.6) * 6 : 0; this.text(`${Math.round(this.speedSeen)} km/h`, (r.tuto ? 18 * k : W / 2) + (Math.random() - 0.5) * j, (r.tuto ? bot - 24 * k : top + 84 * k) + (Math.random() - 0.5) * j, (21 + 19 * q) * k, { a: r.tuto ? 'left' : 'center', f: m.brake > 0 ? '#a8c8ff' : rushColor(m.rush + 0.25) }); }
    if (this.fork && r.t > 0 && !siege) this.choices(this.fork, k, top, boil);
    this.waveCall(r, k, bot);
    // Ricochet chain
    const ca = this.t - (this.hudHot.chain ?? -9); if (this.chain > 1 && ca < 1.1) { c.globalAlpha = Math.min(1, (1.1 - ca) * 3); this.text(`×${this.chain}`, W / 2, H * 0.42, (62 + this.chain * 6) * k * (1 + Math.max(0, 0.16 - ca) * 3), { f: ['#fff', '#ffe45c', '#ff8a3c', '#ff4fa0'][Math.min(3, this.chain - 2)] }); c.globalAlpha = 1; }
    // Pop-ups
    if (siege && m.fin === null) { const [px, py] = project(this.view(), ...this.where(r, { ...m, dig: 0.001, slip: 0 })); dial(board, r, px, py); if (r.t - m.docked > 0.9 && m.rate < 1.8) this.ghost('wiggle', W / 2, H * 0.87, k); } alarm(board, this.t - this.warned, r.level.world.gold, bi(BOSS_CARD[r.level.seed % BOSS_CARD.length]));
    let py = H * (siege ? 0.31 : r.tuto ? 0.43 : 0.3); const busy = this.t - this.warned < 2.4; for (const q of this.pops) { q.t += 1 / 60; const a = Math.min(1, (1.25 - q.t) * 3.4), s = (q.big ? 32 : 21) * k * (1 + Math.max(0, 0.14 - q.t) * 2.6); if (a > 0 && !busy) { c.globalAlpha = a; this.text(q.s, W / 2, py - q.t * 24, s, { f: q.c, w: W - 40 * k }); } py -= (q.big ? 52 : 40) * k; }
    c.globalAlpha = 1; this.pops = this.pops.filter((q) => q.t < 1.25);
    if (this.toast.t > 0 && this.toast.s && !this.fork && !busy) { c.globalAlpha = Math.min(1, this.toast.t * 2.4); c.font = `700 ${13.5 * k}px ${BODY}`; const w = Math.min(W - 24, c.measureText(this.toast.s).width + 26 * k), y = top + (siege ? 172 : 124) * k; c.fillStyle = INK; c.beginPath(); c.roundRect(W / 2 - w / 2, y - 14 * k, w, 28 * k, 14 * k); c.fill(); this.text(this.toast.s, W / 2, y + 1, 13.5 * k, { font: BODY, lw: 0, f: '#ffe9d2', w: w - 20 * k }); c.globalAlpha = 1; }
    // Countdown
    if (r.t < 0.6 && !r.tuto) {
      const n = Math.ceil(-r.t), f = r.t < 0 ? -r.t - Math.floor(-r.t) : 0.9;
      if (n <= 3) this.text(n > 0 ? String(n) : tr('FRÉTILLE !', 'WIGGLE!'), W / 2, H * 0.36, (n > 0 ? 110 + f * 40 : 62) * k, { f: n > 0 ? '#fff' : '#ffe45c', w: W - 30 });
      if (n > 0) this.text(tr('Frétille déjà pour un départ canon', 'Start wiggling now for a rocket start'), W / 2, H * 0.36 + 88 * k, 15 * k, { font: BODY });
    }
    if (this.banner) this.text(this.banner, W / 2, H * (siege ? 0.31 : 0.4), 46 * k, { f: '#ffe45c', w: W - 40 });
    if (this.guide === 'tap') { const [x, y] = project(this.view(), m.x, m.y); this.ghost('tap', x + 6 * k, y + 46 * k, k); } else if (this.guide) this.ghost(this.guide, W / 2, H * 0.8, k);
  }

  /** Signs above a fork: what each path has to give. The one ahead of the player lights up. */
  private choices(q: { f: Fork; at: number; lane: number; gone: number }, k: number, top: number, boil: number) {
    const c = this.c, W = this.W, K = q.f.lanes.length, w = (K === 2 ? 118 : 104) * k, h = 62 * k, gap = (W - 16 * k) / K, age = this.t - q.at, out = q.gone ? Math.min(1, (this.t - q.gone) / 0.35) : 0, y = top + 142 * k;
    q.f.lanes.forEach((l, i) => {
      const on = i === q.lane, x = 8 * k + gap * (i + 0.5), z = Math.min(1, age * 5 - i * 0.35) * (on ? 1.06 + Math.sin(this.t * 9) * 0.015 : 0.95) * (q.gone && on ? 1 + out * 0.3 : 1); if (z <= 0) return;
      c.save(); c.translate(x, y); c.scale(z, z); c.rotate((i % 2 ? 1 : -1) * 0.012 + (on ? Math.sin(this.t * 7) * 0.012 : 0)); c.globalAlpha = (on ? 1 : 0.82) * (1 - out);
      c.fillStyle = INK; c.beginPath(); c.roundRect(-w / 2 + 3 * k, -h / 2 + 5 * k, w, h, 15 * k); c.fill(); c.fillStyle = on ? '#ffe45c' : '#fff3df'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 15 * k); c.fill(); c.strokeStyle = INK; c.lineWidth = 3 * k; c.stroke();
      // Arrow towards the path
      const t = K === 1 ? 0 : i / (K - 1) - 0.5; c.save(); c.translate(t * w * 0.5, h / 2 + 15 * k); c.rotate(t * 1.3); c.fillStyle = on ? '#ffe45c' : '#fff3df'; c.beginPath(); c.moveTo(0, -11 * k); c.lineTo(12 * k, 7 * k); c.lineTo(-12 * k, 7 * k); c.closePath(); c.lineWidth = 6 * k; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
      c.save(); c.translate(0, -10 * k); c.scale(k, k); this.laneIcon(l.k, boil); c.restore(); this.text(bi(LANE_TXT[l.k]), 0, 19 * k, 14.5 * k, { lw: 0, f: INK, w: w - 12 * k });
      c.restore();
    });
    c.globalAlpha = 1;
  }
  private laneIcon(id: Fork['lanes'][number]['k'], boil: number) {
    const c = this.c; if (id === 'letters') { for (const i of [-1, 0, 1]) { c.save(); c.translate(i * 21, Math.sin(this.t * 6 + i) * 2); nucSprite(c, i + 1, boil); c.restore(); } return; }
    if (id === 'gifts') { for (const i of [-1, 1, 0]) { c.save(); c.translate(i * 21, Math.sin(this.t * 6 + i) * 2); c.scale(0.6, 0.6); parcel(c, i + 1, boil); c.restore(); } return; }
    sprite(c, 'lane' + id, 70, 50, boil, (p) => {
      if (id === 'turbo') for (const x of [-13, 0, 13]) p.poly([[x - 9, -12], [x + 1, -12], [x + 10, 0], [x + 1, 12], [x - 9, 12], [x, 0]], { f: '#ff8a3c', lw: 2.6 });
      else if (id === 'capsule') { p.blob(0, 0, 13, 19, { f: '#fff', lw: 2.6 }); helix(p, 0.62); } else if (id === 'shield') shieldIcon(p, 1);
      else if (id === 'pinball') { p.blob(0, 0, 18, 18, { f: '#ff7aa8', lw: 2.8 }); p.blob(0, 0, 10, 10, { f: '#fff', lw: 2.4 }); for (const s of [-1, 1]) p.line([[s * 22, -8], [s * 27, 0], [s * 22, 8]], 2.6); }
      else if (id === 'pipe') { p.limb([[-20, 12], [-4, 10], [2, -4], [20, -8]], 13, '#7fd8d4', 2.8); p.blob(22, -8, 5, 9, { f: INK, lw: 2.4 }); }
      else if (id === 'sealed') { p.shape([[-24, 14], [-20, -10], [0, -19], [20, -10], [24, 14], [0, 18]], { f: '#b78bff', lw: 2.8 }); p.c.fillStyle = '#fff'; p.c.font = `26px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.fillText('?', 0, 0); }
      else { p.shape([[-20, 10], [-14, -6], [0, -12], [16, -5], [20, 10], [0, 14]], { f: '#c8f0d8', lw: 2.6 }); p.line([[-9, 1], [-4, 4], [0, 1]], 2.4); p.line([[5, 1], [10, 4], [14, 1]], 2.4); }
    });
  }
  /** Tidal worlds: a wave is about to catch up. */
  private waveCall(r: Race, k: number, bot: number) {
    if (r.level.world.twist !== 'tide' || r.t < 0 || r.me.fin !== null || r.me.surf > 0 || r.me.pipe) return; const y = waveY(r.t, wavesPast(r.t, r.me.y)), d = r.me.y - y; if (d > 1000 || y < -200) return;
    const f = 1 - d / 1000, x = this.W / 2; this.text(tr('Vague !', 'Wave!'), x, bot - 70 * k, (22 + 16 * f) * k, { f: '#8fe3ff' }); this.text(tr('Frétille pour la surfer', 'Wiggle to surf it'), x, bot - 42 * k, 14 * k, { font: BODY });
  }

  private progress(r: Race, k: number, top: number) {
    const c = this.c, x = 15 * k, y0 = top + 92 * k, h = this.H * 0.36, f = (y: number) => y0 + h - Math.max(0, Math.min(1, y / r.level.len)) * h;
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h); c.stroke(); c.strokeStyle = '#fff6e6'; c.lineWidth = 4 * k; c.stroke();
    c.save(); c.translate(x, y0 - 6 * k); c.scale(k, k); sprite(c, 'progegg', 34, 34, 0, (p: Pen) => p.blob(0, 0, 11, 11, { f: '#ffe08a', lw: 2.6 })); c.restore();
    for (let i = r.order.length - 1; i >= 0; i--) { const q = r.order[i]; if (q === r.me || (q.bot && i > 0)) continue; c.fillStyle = INK; c.beginPath(); c.arc(x, f(q.y), (q.bot ? 5 : 6) * k, 0, 7); c.fill(); c.fillStyle = q.bot ? '#ff8a3c' : '#5fd3f3'; c.beginPath(); c.arc(x, f(q.y), (q.bot ? 3 : 4) * k, 0, 7); c.fill(); }
    c.fillStyle = INK; c.beginPath(); c.arc(x, f(r.me.y), 8.5 * k, 0, 7); c.fill(); c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(x, f(r.me.y), 5.6 * k, 0, 7); c.fill();
  }

  /** Little drawn symbols for each thumb figure. */
  glyph(id: string, x: number, y: number, k: number, c = this.c) {
    if (id === 'nuc') { c.save(); c.translate(x, y); c.scale(k * 1.5, k * 1.5); nucSprite(c, 0, 0); c.restore(); return; }
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
    const path = () => { c.beginPath();
      if (id === 'dash') { c.moveTo(0, 11); c.lineTo(0, -11); c.moveTo(-7, -4); c.lineTo(0, -11.5); c.lineTo(7, -4); }
      if (id === 'back') { c.moveTo(0, -4); c.lineTo(0, 12.5); c.moveTo(-6, 6.5); c.lineTo(0, 13); c.lineTo(6, 6.5); c.moveTo(-11, -1); c.arc(0, -4, 11.4, 2.88, 6.7); }
      if (id === 'wiggle' || id === 'steer') { c.moveTo(-15, 0); c.quadraticCurveTo(-10, -13, -5, 0); c.quadraticCurveTo(0, 13, 5, 0); c.quadraticCurveTo(10, -13, 15, 0); }
      if (id === 'tap') { c.moveTo(4, 0); c.arc(0, 0, 4, 0, 6.3); c.moveTo(12, 0); c.arc(0, 0, 12, 0, 6.3); }
    };
    path(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); path(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.restore();
  }

  /** A ghost thumb showing the gesture to copy. */
  private ghost(g: Guide, x: number, y: number, k: number) {
    const at = (t: number): [number, number, number] => {
      switch (g) {
        case 'wiggle': return [Math.sin(t * 8) * 62, Math.sin(t * 16) * 5, 1];
        case 'steer': return [Math.sin(t * 8) * 40 + Math.sin(t * 1.3) * 90, 0, 1];
        case 'dash': { const f = (t % 1.1) / 1.1; return [0, 60 - Math.min(1, f * 3) * 150, f < 0.45 ? 1 : 0]; }
        case 'back': { const f = (t % 1.9) / 1.9; return [0, -70 + Math.min(1, f * 5) * 120, f < 0.72 ? 1 : 0]; }
        case 'tap': { const f = (t % 0.8) / 0.8; return [0, 0, f < 0.3 ? 1 : 0.25]; }
        default: return [0, 0, 1];
      }
    };
    const c = this.c; c.lineCap = 'round';
    for (let i = 14; i > 0; i--) { const a = at(this.t - i * 0.022), b = at(this.t - (i - 1) * 0.022); if (a[2] < 1 || b[2] < 1 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) continue; c.globalAlpha = (1 - i / 14) * 0.7; c.strokeStyle = '#ffe45c'; c.lineWidth = 13 * k * (1 - i / 16); c.beginPath(); c.moveTo(x + a[0] * k, y + a[1] * k); c.lineTo(x + b[0] * k, y + b[1] * k); c.stroke(); }
    const p = at(this.t); c.globalAlpha = 0.35 + p[2] * 0.65; c.save(); c.translate(x + p[0] * k, y + p[1] * k); c.scale(k, k);
    if (g === 'back' && p[2] === 1) { c.strokeStyle = '#ffe45c'; c.lineWidth = 6; c.beginPath(); c.arc(0, -6, 40, -1.57, -1.57 + Math.min(1, ((this.t % 1.9) / 1.9) / 0.72) * 6.28); c.stroke(); }
    this.thumbSprite();
    c.restore(); c.globalAlpha = 1;
  }
}
