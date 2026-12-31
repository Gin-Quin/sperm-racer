// Runs the frame loop: camera, particles, pop-ups and the in-race display.
import { hash } from '../shared/rng';
import * as audio from './audio';
import { hold } from './back';
import { INK, Pen, setSpriteRes, sprite, type C2 } from './draw/ink';
import { enterWorld, newFrame } from './draw/ink';
import { BODY, DISPLAY, helix, NUC, nucSprite, project, renderRace, rushColor, type View } from './draw/world';
import { LAYER_COL } from './draw/egg';
import { LIFT } from './draw/circuit';
import { artOf } from './draw/acts';
import { alarm, dial, lid, meter, pimples, pulse, standings, streak, strip, type Board } from './draw/siege';
import type { MoveKind } from './boss';
import { baby, shieldIcon } from './draw/things';
import { puffCols, ribbonCol, shapeOf } from './draw/trail';
import { bi, ordinal, tr, type Bi } from './i18n';
import { Thumb } from './input';
import { at, type Fork } from './level';
import { motifOf } from './world';
import { BROOD, calm, gust, layerOf, onward, Race, standing, WARN, waveY, wavesPast, type Ev, type Input, type Racer, KM } from './race';
import { hostOf, howOf, LANE_TXT, LEAD, PASS, PASSED } from './text';

interface Part { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; r: number; k: number; c: string; rot: number; world: boolean }
interface Pop { s: string; t: number; c: string; big: boolean }
export type Guide = 'wiggle' | 'steer' | 'dash' | 'back' | 'turn' | 'hold' | 'goL' | 'goR' | 'tap' | null;
/** The gesture that answers each move of a fight, shown until the thumb knows it. */
const GHOST: Record<MoveKind, Guide> = { pop: null, beat: null, back: 'back', charge: 'back', turn: 'turn', freeze: null, up: 'dash', mash: 'wiggle', goL: 'goL', goR: 'goR' };
/** Moves that sound like the Egg they come from. */
const VOICE: Partial<Record<string, string>> = { pop: 'spots', back: 'urchin', turn: 'jar', freeze: 'guard' };

export const EMOTES = ['😂', '😱', '😭', '👋', '💀'];
const OUCH: Record<string, Bi> = {
  spike: ['Aïe, ça pique !', 'Ouch, prickly!'], picket: ['Un piquet, ça pique !', 'Never cross a picket line!'], bact: ['Bactérie vexée', 'Offended germ'], worm: ['Ver 1, toi 0', 'Worm 1, you 0'], boulder: ['Strike !', 'Strike!'], gate: ['La porte !', 'Mind the gate!'], folk: ['Regarde devant !', 'Look where you’re going!'], juggle: ['Ballon !', 'Ball!'], valve: ['Pincé !', 'Pinched!'], rotor: ['Tour de mixeur', 'Into the blender!'],
};
/** A combo answered to the end, by its last move, and a move missed. */
const WON: Record<string, Bi> = { pop: ['Peau de bébé !', 'Smooth as silk!'], beat: ['Quel rythme !', 'What rhythm!'], back: ['Esquivé ! Fonce !', 'Dodged! Charge!'], charge: ['BÉLIER !', 'BATTERING RAM!'], turn: ['Dévissé !', 'Unscrewed!'], freeze: ['Ni vu ni connu !', 'It didn’t see a thing!'], up: ['En plein front !', 'Right on the forehead!'], mash: ['Quelle énergie !', 'What energy!'], goL: ['Dans le vide !', 'Swing and a miss!'], goR: ['Dans le vide !', 'Swing and a miss!'] };
const LOST: Record<string, Bi> = { pop: ['SPLOTCH !', 'SPLAT!'], beat: ['Trop tard !', 'Too late!'], back: ['Aïe, ça pique !', 'Ouch, prickly!'], charge: ['Trop tard !', 'Too late!'], turn: ['Bien fermé !', 'Tightly shut!'], freeze: ['JE T’AI VU !', 'I SAW THAT!'], up: ['Trop tard !', 'Too late!'], mash: ['Plus vite que ça !', 'Faster than that!'], goL: ['PAF !', 'WHAM!'], goR: ['PAF !', 'WHAM!'] };
const SQUEEZED: Bi[] = [['On pousse pas !', 'No pushing!'], ['L’Ovule ? Tout droit !', 'The Egg? Straight on!'], ['Pardon, pardon…', 'Sorry, sorry…'], ['Ces jeunes…', 'Kids these days…'], ['Tu me chatouilles !', 'That tickles!']];
const ESCAPED: Bi[] = [['Elle boude.', 'She’s sulking.'], ['Semée !', 'Lost her!'], ['Elle fait une pause.', 'She’s taking a break.']];
const SPAT: Bi[] = [['Beurk, trop salé !', 'Yuck, too salty!'], ['Ptouh !', 'Ptooey!'], ['Pas assez cuit !', 'Undercooked!']];
const CONF = ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a', '#b78bff'];

const clampTo = (d: number, m: number) => Math.max(-m, Math.min(m, d));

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
  private parts: Part[] = []; private pops: Pop[] = []; private toast = { s: '', t: 0, cd: 0, top: false };
  private cam = { x: 0, y: 0, z: 1 }; private low = 0.62; /** How much the picture shakes. */ shake = 0; private flash = 0; private flashC = '#fff';
  private last = 0; private t = 0; private dpr = 1; private q = 1; private slowN = 0; private rankSeen = 0; private rankPop = 0; private count = 9; private auto = 0;
  private hudHot: Record<string, number> = {}; private rel: Racer | null = null;
  topSpeed = 0; /** No letters on this track: nothing to collect, nothing to show. */ private lettered = true;
  /** When the alarm went off, and what the Egg was doing a moment ago. */
  private warned = -9; /** When the word for the speed high was last shown: once in a while is enough. */ private high = -99; /** The same for a shove. */ private shoved = -99; private lungs = 0;
  /** Moves answered since the page was opened: the ghost thumb stops showing what is known. */
  private known: Partial<Record<MoveKind, number>> = {};
  private letters = [0, 0, 0, 0]; private chain = 0; private path: [number, number][] = []; private streak = 0; private speedSeen = 0;
  private zaps: { x0: number; y0: number; x1: number; y1: number; t: number }[] = [];
  /** Room taken by the notch and the home bar. */
  safeTop = 0; safeBot = 0;
  /** Circuits: how far the picture has turned over, from 0 to 1, and which part of the tune is on. */
  private turned = 0; private part = 1; private mirror = false; private heart = 0;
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
  attract(race: Race) { this.begin(race); audio.egg(null); this.mode = 'attract'; race.t = 0; this.thumb.enabled = false; hold(false); }
  begin(race: Race) {
    this.race = race; this.lettered = race.tuto || !race.level.world.story || race.level.ents.some((e) => e.k === 'nuc'); this.mode = 'race'; this.paused = false; this.parts = []; this.pops = []; this.bubbles = []; this.toast = { s: '', t: 0, cd: 3, top: false }; this.rankSeen = 0; this.count = 9; this.guide = null; this.banner = ''; this.podium = 0; this.rel = null; this.fork = null; enterWorld(race.level.world.look.id); this.clock = null; this.path = []; this.wakes.clear(); this.zaps = []; this.chain = 0; this.speedSeen = this.topSpeed = 0; this.hudHot = {}; this.warned = -9; this.high = this.shoved = -99; this.lungs = 0; this.turned = 0; this.part = 1; this.mirror = false;
    this.cam = { x: race.level.cx(race.me.y), y: race.me.y, z: 1 }; this.shake = this.flash = 0; this.thumb.clear(); this.thumb.enabled = true; this.last = 0; hold(true);
    const { story, circuit, egg } = race.level.world;
    audio.egg(race.tuto || circuit !== undefined || story?.bare || story?.score === null ? null : story?.score ?? egg);
  }
  spectate(r: Racer | null) { this.rel = r; }

  // ---------------------------------------------------------------- race feedback
  handle = (e: Ev) => {
    const me = !!e.r && e.r === this.race?.me, live = this.mode === 'race', f = audio.fx;
    this.onEvent?.(e);
    if (live && me && (e.k === 'bossstep' || e.k === 'bosswin')) {
      const move = e.s as MoveKind;
      this.known[move] = (this.known[move] ?? 0) + 1;
    }
    // Going straight to the Egg skips the track’s transitions, including the cutscene at the wall.
    const seek = e.k === 'mood' && this.race?.eggPractice;
    if (live && !seek && artOf(this.race)?.event?.(e, this)) return;
    // Circuits change colours along the way.
    if (e.k === 'mood') { const L = this.race!.level, z = this.race!.stunts?.moods[e.a ?? 0]; if (z?.n) this.part = z.n; if (z?.look && z.look.id !== L.world.look.id) { L.world.look = z.look; enterWorld(z.look.id); if (live && !seek) this.flashIt('#fff', 0.7); } }
    if (!live) return;
    const r = this.race!.me, on = me || (Math.abs(e.y - r.y) < 700 && Math.abs(e.x - r.x) < 420);
    const world = this.race!.level.world, { look: accent, story } = world, motif = motifOf(world), banter = !story && !motif;
    switch (e.k) {
      case 'stroke': if (me) { if (e.r!.dig <= 0) f.stroke(); if (shapeOf(e.r!.skin.trail)) this.trailPuff(e.r!); } break;
      case 'nuc': { const n = (e.r!.letters - 1) % 4; f.letter(n); this.letters[n] = e.a ?? 0; this.hot('letter' + n); if (n === 3) break; this.shake = 5; this.flashIt(NUC[(e.a ?? 0) % 4], 0.3); this.burst(e.x, e.y, 18, [NUC[(e.a ?? 0) % 4], '#fff'], 330, 7, 1); break; }
      case 'sequence': f.sequence(); this.shake = 12; this.flashIt('#ffe45c', 0.65); this.burst(e.x, e.y, 40, CONF, 480, 8, 1); this.pop(tr('GÉANT !', 'GIANT!'), '#ffe45c', true); break;
      case 'gene': f.gene(); this.shake = 6; this.burst(e.x, e.y, 30, CONF, 330, 6, 1); this.pop(tr('Capsule rare !', 'Rare capsule!'), '#ffc93c', true); break;
      case 'shieldgot': f.shield(); this.burst(e.x, e.y, 14, ['#8fe3ff', '#fff'], 260, 5, 1); this.pop(tr('Bouclier !', 'Shield!'), '#8fe3ff'); break;
      case 'missed': if (me) this.pop(tr('Raté !', 'Missed!'), '#d0b8ff'); break;
      case 'rail': f.ring(); break;
      case 'baby': f.baby(e.a ?? 1); this.burst(e.x, e.y, 5, ['#fff6e6', '#ff9eb5'], 170, 4); if ((e.a ?? 0) === BROOD) this.pop(tr('Famille au complet !', 'Whole family aboard!'), '#ff9eb5', true); break;
      case 'scatter': f.scatter(); for (let i = 0; i < Math.min(10, e.a ?? 0); i++) this.burst(e.x, e.y - 30 - i * 14, 2, ['#fff6e6', '#ff9eb5'], 420, 6); break;
      case 'railend': f.perfect(); this.burst(e.x, e.y, 16, NUC, 330, 5, 1); this.pop(tr('Rail complet !', 'Rode the whole rail!'), '#ffe45c'); break;
      case 'pipe': if (me) { f.pipe(); this.shake = 8; } break;
      case 'pipeout': if (me) { f.pipeout(); this.shake = 9; this.burst(e.x, e.y, 20, [accent.accent, '#fff'], 380, 6, 1); } break;
      case 'surf': if (me) { f.surf(); this.burst(e.x, e.y - 20, 18, ['#fff', '#8fe3ff'], 330, 6); this.pop(tr('Tu surfes !', 'Surfing!'), '#8fe3ff', true); } break;
      case 'splash': if (me) { f.splash(); this.burst(e.x, e.y, 14, ['#fff', '#8fe3ff'], 260, 6); if (!story && r.v > 200) this.pop(tr('Glouglou…', 'Glug glug…'), '#8fe3ff'); } break;
      case 'burst': f.burst(); this.shake = 13; this.flashIt('#fff', 0.5); this.burst(e.x, e.y, 34, [accent.soft, accent.accent, '#fff'], 460, 8, 1); this.pop(tr('Passage secret !', 'Secret passage!'), '#ffe45c', true); break;
      case 'skin': if (this.t - (this.hudHot.skin ?? -9) > 2) { this.hot('skin'); f.bump(); this.pop(tr('Plus vite pour casser !', 'Go faster to burst it!'), '#fff'); } break;
      case 'bumper': if (on) { f.bumper(me); this.burst(e.x, e.y, me ? 10 : 4, [accent.accent, '#fff'], 300, 5, 1); if (me) this.shake = Math.max(this.shake, 5); } break;
      case 'whirl': f.whirl(); break;
      case 'dizzy': if (me) { f.goo(); this.shake = 7; this.pop(tr('Tournis…', 'Dizzy…'), '#d0b8ff'); } break;
      case 'roll': f.roll(); break;
      case 'ring': f.ring(); this.burst(e.x, e.y, 6, [accent.accent], 190, 4); break;
      case 'hit': if (me) { const had = e.a ?? 0; f.hit(had); this.shake = 9 + had * 5; this.flashIt('#ff4f6d', 0.35 + had * 0.1); this.burst(e.x, e.y, 10 + Math.round(had * 6), ['#ff4f6d', '#fff'], 240 + had * 90, 6); if (banter && had > 0.6) this.pop(bi(OUCH[e.s ?? ''] ?? OUCH.spike), '#ff8fa3'); } else if (on) this.burst(e.x, e.y, 5, ['#fff'], 150, 4); break;
      case 'bump': f.bump(); this.shake = Math.max(this.shake, 5); this.burst(e.x, e.y, 5, ['#fff'], 140, 4); break;
      case 'touch': f.touch(); break;
      case 'pop': if (on) { f.pop(); this.burst(e.x, e.y, 10, [accent.danger, '#fff'], 280, 6); } break;
      case 'dash': if (me) { f.dash(); this.shake = 5; } break;
      case 'reverse': if (me) { f.spin(); if (e.r!.v > 380) { f.brake(); this.shake = Math.max(this.shake, 3); } } break;
      case 'slap': if (me) f.slap(); if (on) this.burst(e.x, e.y - 40, 10, ['#fff', '#ffe45c'], 260, 4); break;
      case 'zapring': case 'bolt': if (on) { f.pop(); this.burst(e.x, e.y, 14, ['#ffe94a', '#fff', '#3d9bf5'], 320, 5, 1); } break;
      case 'zap': f.pop(); this.zaps.push({ x0: e.r!.x, y0: e.r!.y, x1: e.x, y1: e.y, t: 0 }); this.burst(e.x, e.y, 10, ['#ffe94a', '#fff'], 260, 5, 1); break;
      case 'strike': { const n = e.a ?? 1; f.strike(n); this.shake = Math.min(14, 7 + n * 1.5); this.burst(e.x, e.y, 14 + n * 3, ['#fff', '#ffe45c', '#ff7aa8'], 380 + n * 30, 6, 1); this.chain = n; this.hot('chain'); if (n === 1 && e.s === 'racer') this.pop(tr('Ricochet !', 'Ricochet!'), '#ffc93c'); break; }
      case 'dethrone': this.pop(tr('Couronne volée !', 'Crown stolen!'), '#ffc93c', true); f.perfect(); break;
      case 'picket': f.whistle(); break;
      case 'slipped': if (!e.a) { f.near(); this.pop(tr('Passé !', 'Slipped through!'), '#8ee06a'); } break;
      case 'near': f.near(); this.burst(e.x, e.y, 3, ['#fff'], 200, 3); break;
      case 'perfect': f.perfect(); this.pop(tr('Esquive parfaite !', 'Perfect dodge!'), '#8ee06a', true); this.burst(e.x, e.y, 14, ['#8ee06a', '#fff'], 260, 5, 1); break;
      case 'transe': if (me) { f.transe(); if (this.t - this.high > 25 && e.r!.dig <= 0) { this.high = this.t; this.pop(tr('IVRESSE !', 'TOP SPEED!'), '#ff7aa8', true); } this.flashIt('#ffc93c', 0.35); } break;
      case 'cannon': f.ring(); this.pop(tr('Départ canon !', 'Rocket start!'), '#ffc93c', true); break;
      case 'relaunch': if (me) { f.relaunch(); this.shake = Math.max(this.shake, 3); this.burst(e.x, e.y - 30, 8, ['#ffe45c', '#ff8a3c', '#fff'], 260, 5); } break;
      case 'stretch': f.stretch(); this.pop(tr('Dernière ligne droite !', 'Final stretch!'), '#ffe45c', true); break;
      case 'free': f.shield(); if (banter) this.pop(tr('Même pas mal !', 'Didn’t feel a thing!'), '#d9a08a'); break;
      case 'shieldpop': if (on) { f.unshield(me); this.burst(e.x, e.y, me ? 16 : 8, ['#5fe0ff', '#fff'], 340, 5, 1); if (me) { this.shake = Math.max(this.shake, 8); this.pop(tr('Bouclier brisé !', 'Shield broken!'), '#8fe3ff'); } } break;
      case 'shieldup': if (me) f.near(); break;
      case 'stunned': if (me) { f.bump(); this.shake = 8; if (this.t - this.shoved > 7) { this.shoved = this.t; this.pop(e.s ? tr(`Coup d’épaule de ${e.s} !`, `Shoved by ${e.s}!`) : tr('Aïe !', 'Ouch!'), '#ff8a3c'); } } break;
      case 'knock': f.pop(); this.burst(e.x, e.y, 12, ['#fff', '#ffe45c'], 330, 6, 1); break;
      case 'splat': if (on) { f.goo(); this.burst(e.x, e.y, 14, ['#fffaf0', '#ffc338'], 200, 6); } break;
      case 'goo': f.goo(); break;
      case 'bounce': f.ring(); this.burst(e.x, e.y, 8, ['#7ed957'], 160, 4); break;
      case 'notyet': this.hot('notyet'); f.bump(); break;
      case 'warn': f.siren(); audio.boss(); this.warned = this.t; if (this.lazy) this.say(tr('Frétille pour percer l’Ovule !', 'Wiggle to break through the Egg!'), true, true); break;
      case 'egg': if (me) { f.impact(); audio.boss(); this.shake = 20; this.flashIt('#fff', 0.7); this.burst(e.x, e.y + 20, 44, ['#ff9ec4', '#ffb3d0', '#fff'], 520, 9); this.pop(tr('FRÉTILLE À FOND !', 'WIGGLE LIKE MAD!'), '#ffe45c', true); } else { f.touch(); this.burst(e.x, e.y + 20, 10, ['#ff9ec4', '#fff'], 280, 6); const l = this.race!; if (l.stunts && r.fin === null && l.racers.every((x) => x === e.r || (x.dig <= 0 && x.fin === null))) this.say(tr(`${e.r!.name} attaque l’Ovule !`, `${e.r!.name} is at the Egg!`), true, true); /* what the tune leaps for */ } break;
      case 'dig': { const n = layerOf(e.a ?? 0), rate = calm(e.r!.rate); if (me) { f.dig(e.a ?? 0, rate); this.shake = Math.max(this.shake, 2 + rate * 0.45); this.burst(e.x, e.y + 22, 2 + Math.round(rate / 2.5), [LAYER_COL[n], '#fff'], 170 + rate * 28, 6, n ? 3 : 0); } else if (Math.random() < 0.3) this.burst(e.x, e.y + 16, 1, [LAYER_COL[n]], 170, 5, n ? 3 : 0); break; }
      case 'layer': { const n = e.a ?? 1; if (!me) { this.burst(e.x, e.y, 9, [LAYER_COL[n - 1], '#fff'], 330, 6, 3); break; } f.layer(n); this.shake = 22; this.flashIt(LAYER_COL[n - 1], 0.75); this.burst(e.x, e.y, 34, [LAYER_COL[n - 1], '#fff'], 620, 11, 3); this.burst(e.x, e.y, 16, ['#ffe45c', '#fff'], 480, 9, 1); this.pop(n === 1 ? tr('Première couche !', 'First layer down!') : tr('Plus qu’une couche !', 'One layer left!'), LAYER_COL[n], true); break; }
      case 'held': f.perfect(); if (banter) this.pop(tr('Même pas décoiffé !', 'Not a hair out of place!'), '#8ee06a', true); break;
      case 'swept': this.pop(tr('Reviens vite !', 'Hurry back!'), '#ff8fa3'); break;
      case 'bosswarn': if (me && this.race!.duel.on) { const v = VOICE[e.s ?? '']; if (v && !e.a) f.menace(v); else f.cue(e.a ?? 0); this.shake = Math.max(this.shake, e.a ? 3 : 6); } break;
      case 'bossact': if (me && this.race!.duel.on) { const v = VOICE[e.s ?? '']; if (v) f.attack(v); else if (e.s === 'goL' || e.s === 'goR') f.growl(); this.shake = Math.max(this.shake, e.s === 'freeze' ? 8 : v ? 15 : 5); if (e.s === 'freeze') this.flashIt('#ff4f6d', 0.3); } break;
      case 'bossstep': if (me) { f.step(e.a ?? 1); this.hit(e); this.burst(e.x, e.y, 12, ['#8ee06a', '#fff'], 340, 6, 1); } break;
      case 'bosspop': { const s = this.race!.duel.spots[e.a ?? 0]; f.squish(e.a ?? 0); this.shake = Math.max(this.shake, 7); if (s) for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, v = 120 + Math.random() * 330; this.parts.push({ x: s.u * this.W, y: s.v * this.H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 700, t: 0, life: 0.6 + Math.random() * 0.3, r: 4 + Math.random() * 9, k: 0, c: ['#fff6c8', '#ffe45c', '#ff8fa3'][i % 3], rot: 0, world: false }); } break; }
      case 'bosswin': { if (!me) { if (on) this.burst(e.x, e.y, 5, ['#8ee06a', '#fff'], 220, 5); break; } const n = e.a ?? 0; f.bosswin(); this.hit(e); this.shake = 14 + Math.min(4, n) * 2; this.flashIt('#fff', 0.4); this.burst(e.x, e.y, 26 + Math.min(4, n) * 8, ['#8ee06a', '#ffe45c', '#fff'], 460 + Math.min(4, n) * 60, 8, 1);
        if (banter || n > 1) this.pop(n > 1 ? tr(`ENCHAÎNÉ ×${n} !`, `COMBO ×${n}!`) : bi(WON[e.s ?? ''] ?? ['Bien joué !', 'Nice one!']), '#8ee06a', true); break; }
      case 'bosslose': if (!me) { if (on) this.burst(e.x, e.y, 6, ['#ff8fa3', '#fff'], 240, 5); break; } f.hit(1.2); f.laugh(); if (e.s === 'goL' || e.s === 'goR') f.thud(); this.shake = 22; this.flashIt(e.s === 'pop' ? '#e8f06a' : '#ff4f6d', 0.6); this.burst(e.x, e.y, 24, e.s === 'pop' ? ['#fff6c8', '#e8f06a'] : ['#ff4f6d', '#fff'], 440, 8); this.pop(!banter ? tr('Raté !', 'Missed!') : bi(LOST[e.s ?? ''] ?? ['Raté !', 'Missed!']), '#ff8fa3', true); break;
      case 'bossoff': if (me && banter) this.pop(tr('Il s’est ouvert tout seul…', 'It came off by itself…'), '#fff'); break;
      case 'finish': if (me) { if (r.dig > 0) this.flash = 0; else this.flashIt('#fff', 0.95); f.win(); audio.bossEnd(!this.podium || r.rank <= this.podium, !!story); this.shake = 24; this.burst(e.x, e.y, 60, CONF, 700, 10, 1); for (let i = 0; i < 60; i++) this.confetti(); } else if (r.fin === null) { f.through(); this.burst(e.x, e.y, 20, CONF, 420, 7, 1); const left = this.podium - this.race!.racers.filter((x) => x.fin !== null).length, who = e.r!.name; this.say(left > 0 ? tr(`${who} est passé ! Reste ${left} place${left > 1 ? 's' : ''}.`, `${who} is in! ${left} place${left > 1 ? 's' : ''} left.`) : tr(`${who} est passé !`, `${who} is in!`), true); } break;
      // ---- circuits
      case 'zone': if (e.s === 'flip') { this.mirror = true; f.flip(); this.pop(tr('Image inversée !', 'Flipped!'), '#ff9ad0', true); } else if (e.s === 'mirror') { f.twin(true); if (motif === 'lab') this.pop(tr('Clone actif', 'Clone active'), '#7dffe0', true); } else if (e.s === 'dark') { f.gust(1); if (!story) this.pop(tr('Qui a éteint ?', 'Who turned off the lights?'), '#8fe3ff', true); } else if (e.s === 'belly') { f.gulp(); this.shake = 12; this.pop(tr('Dans la gelée de Josiane', 'Inside Josie’s jelly'), '#d8c8ff', true); } break;
      case 'zoneout': if (e.s === 'flip') { this.mirror = false; f.flip(); } break;
      case 'boing': if (me) { const n = e.a ?? 1; f.boing(n); this.shake = Math.max(this.shake, 4); this.burst(e.x, e.y, 10, [accent.accent, '#fff'], 300, 5, 1); if (n > 1) this.pop(motif ? tr(`Rebond ×${n}`, `Bounce ×${n}`) : tr(`Boing ×${n} !`, `Boing ×${n}!`), '#ffe45c', n > 2); } else if (on) this.burst(e.x, e.y, 3, ['#fff'], 160, 4); break;
      case 'land': if (me) { const n = e.a ?? 0; f.land(n); this.shake = Math.max(this.shake, n ? 9 : 6); this.burst(e.x, e.y, 12 + n * 9, n > 1 ? CONF : ['#fff', accent.accent], 320 + n * 90, 6, n ? 1 : 0); if (n > 1) this.pop(motif === 'stadium' ? tr('Réception parfaite !', 'Perfect landing!') : tr('En plein dans le mille !', 'Bullseye!'), '#ffe45c', true); else if (n) this.pop(tr('Joli !', 'Nice landing!'), '#fff'); } else if (on) this.burst(e.x, e.y, 4, ['#fff'], 170, 4); break;
      case 'load': if (me) f.load(); break;
      case 'shoot': if (me) { f.shoot(); this.shake = 17; this.flashIt('#ffe45c', 0.35); this.burst(e.x, e.y + 60, 34, ['#fff', '#ffe45c', '#ff8a3c'], 480, 9); } else if (on) { f.pop(); this.burst(e.x, e.y + 50, 10, ['#fff', '#ff8a3c'], 330, 7); } break;
      case 'hoop': f.hoop(); this.burst(e.x, e.y + 60, 16, ['#ff8a3c', '#ffe45c', '#fff'], 330, 6, 1); break;
      case 'leap': if (me) { f.leap(); this.shake = 10; this.pop(motif === 'stadium' ? tr('GRAND PLONGEON !', 'BIG DIVE!') : tr('LE GRAND SAUT !', 'THE GREAT LEAP!'), '#ffe45c', true); } break;
      case 'coin': { f.coin(); this.shake = 7; this.flashIt('#ffc93c', 0.4); this.burst(e.x, e.y, 30, ['#ffc93c', '#ffe88a', '#fff'], 420, 7, 1); const s = this.race!.stunts!, n = [0, 1, 2].filter((i) => (s.coins | s.had) & (1 << i)).length; this.pop(tr(`Pièce ${n} sur 3 !`, `Coin ${n} of 3!`), '#ffc93c', true); break; }
      case 'squeeze': f.squeeze(e.s ?? ''); this.burst(r.x + (e.a ?? 1) * -16, r.y, 4, ['#fff'], 210, 3); if (!story && Math.random() < 0.3) this.pop(bi(SQUEEZED[Math.floor(Math.random() * SQUEEZED.length)]), '#fff'); break;
      case 'ramp': if (me) { f.boing(3); f.relaunch(); this.shake = 8; this.pop(tr('Mastodonte-tremplin !', 'Belly launch!'), '#ffe45c'); } break;
      case 'crash': if (on) { f.crash(); this.shake = Math.max(this.shake, me ? 14 : 3); this.burst(e.x, e.y, 24, ['#ffe45c', '#ffb0bb', '#fff'], 480, 8); if (me) this.pop(tr('Laissez passer !', 'Coming through!'), '#ffc93c'); } break;
      case 'timed': f.timer(); this.flashIt('#ffe45c', 0.4); this.shake = 6; this.pop(tr(`Chrono : ${e.a} km/h !`, `Clocked: ${e.a} km/h!`), '#ffe45c', true); break;
      case 'late': f.bump(); this.pop(story ? `${e.a} km/h` : tr(`${e.a} km/h : il s’endort.`, `${e.a} km/h: it dozes off.`), '#a8c8ff'); break;
      case 'pass': f.door(); this.pop(tr('La bonne porte !', 'Right door!'), '#8ee06a'); break;
      case 'snap': if (on) { f.snap(); this.burst(e.x, e.y, 14, ['#ffb0bb', '#ff5d6c'], 380, 6); if (me) this.shake = 9; } break;
      case 'door': f.door(); this.burst(e.x, e.y, 6, ['#ffd45c', '#fff'], 220, 4, 1); break;
      case 'glass': if (on) { f.glass(); this.burst(e.x, e.y, me ? 30 : 10, ['#d6f4ff', '#fff', '#8fc8ff'], 460, 8, 3); if (me) { this.shake = 11; if (motif === 'lab') this.pop(tr('Cuve brisée', 'Tank shattered'), '#bfe4ff'); } } break;
      case 'twinon': f.twin(true); this.burst(e.x, e.y, 14, ['#7dffe0', '#fff'], 260, 6, 1); break;
      case 'twinoff': f.twin(false); f.glass(); this.burst(e.x, e.y, 26, ['#7dffe0', '#fff', '#c4fff0'], 400, 8, 3); if (motif === 'lab') this.pop(tr('Clone perdu', 'Clone lost'), '#ff9ad0'); break;
      case 'fusion': f.fusion(); this.shake = 13; this.flashIt('#7dffe0', 0.6); this.burst(e.x, e.y, 40, ['#7dffe0', '#ffe45c', '#fff'], 520, 8, 1); this.pop(tr('FUSION !', 'FUSION!'), '#7dffe0', true); break;
      case 'tile': f.tile(e.a ?? 1); this.burst(e.x, e.y, 3, ['#fff'], 170, 4, 1); break;
      case 'disco': f.disco(); this.flashIt('#ff3d8f', 0.35); this.burst(e.x, e.y, 30, ['#ff3d8f', '#3ff0ff', '#ffe14a', '#fff'], 460, 7, 1); this.pop(tr(`PULSATION ×${e.a}`, `PULSE ×${e.a}`), '#ffe14a', true); break;
      case 'offbeat': if ((e.a ?? 0) > 5) this.pop(tr('Série interrompue', 'Streak broken'), '#d0b8ff'); break;
      case 'hunt': f.roar(); this.shake = 14; this.pop(tr('JOSIANE ARRIVE !', 'HERE COMES JOSIANE!'), '#ff5f8a', true); break;
      case 'lost': f.twin(false); this.pop(bi(ESCAPED[Math.floor(Math.random() * ESCAPED.length)]), '#8ee06a', true); break;
      case 'breath': this.pop(tr('Elle sent le désinfectant…', 'She smells of disinfectant…'), '#ff9fb0'); break;
      case 'windup': f.growl(); break;
      case 'lunge': f.gust(1); this.shake = Math.max(this.shake, 6); break;
      case 'clack': f.clack(); this.shake = 13; if ((e.a ?? 999) < 330) this.pop(tr('CLAC !', 'SNAP!'), '#fff', true); break;
      case 'gulp': if (me) { f.gulp(); this.shake = 18; this.flashIt('#3a1f80', 0.8); if (!story) this.pop(tr('Miam ?', 'Yum?'), '#ff9fb0', true); } else if (on) { f.gulp(); this.burst(e.x, e.y, 6, ['#ff9fb0'], 200, 5); } break;
      case 'spit': if (me) { f.burp(false); this.shake = 14; this.burst(e.x, e.y, 26, ['#c4fff0', '#7dffd0', '#fff'], 460, 8); if (!story) this.pop(bi(SPAT[Math.floor(Math.random() * SPAT.length)]), '#7dffd0', true); } else if (on) this.burst(e.x, e.y, 10, ['#7dffd0', '#fff'], 330, 6); break;
      case 'punch': if (me) { f.strike(4); this.shake = 16; if (!story) this.pop(tr('Dans les dents !', 'Right in the teeth!'), '#ffe45c', true); } break;
      case 'hiccup': f.hiccup(); this.shake = 13; this.pop(tr('HIPS !', 'HIC!'), '#ffe45c', true); break;
      case 'burped': if (me) { f.burp(true); this.shake = 24; this.flashIt('#c4fff0', 0.6); this.burst(e.x, e.y - 40, 40, ['#c4fff0', '#8ee06a', '#fff'], 620, 10); if (!story) this.pop(tr('BUUURP !', 'BUUURP!'), '#8ee06a', true); } break;
      case 'emote': if (e.r) this.bubble(e.r, e.a ?? 0); break;
    }
  };
  /** What a good answer sounds like: a dodge is not a headbutt. */
  private hit(e: Ev) { const f = audio.fx, m = e.s; if (m === 'goL' || m === 'goR' || m === 'back') f.whoosh(); else if (m === 'up' || m === 'charge') { f.thud(); this.shake = Math.max(this.shake, m === 'charge' ? 20 : 12); } }
  bubble(r: Racer, i: number) { this.bubbles = this.bubbles.filter((b) => b.r !== r); this.bubbles.push({ r, s: EMOTES[Math.max(0, Math.min(EMOTES.length - 1, Math.floor(i)))], t: 0 }); audio.fx.near(); }
  private bubbles: { r: Racer; s: string; t: number }[] = [];
  private hot(k: string) { this.hudHot[k] = this.t; }
  pop(s: string, c = '#fff', big = false) { this.pops = this.pops.filter((p) => p.s !== s && (!big || p.big)).slice(-1); this.pops.push({ s, t: 0, c, big }); }
  /** `top`: worth reading even during the alarm, right under it. */
  say(s: string, force = false, top = false) { if (this.toast.cd > 0 && !force) return; this.toast = { s, t: 2.4, cd: 9, top }; }
  flashIt(c: string, a: number) { this.flash = a; this.flashC = c; }
  /** Sparks: `k` is their shape, from 0 (dot) to 4. */
  burst(x: number, y: number, n: number, cols: string[], sp: number, r: number, k = 0) {
    if (this.parts.length > 260) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.35 + Math.random() * 0.65); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, g: -120, t: 0, life: 0.45 + Math.random() * 0.35, r: r * (0.6 + Math.random() * 0.7), k, c: cols[i % cols.length], rot: a, world: true }); }
  }
  confetti() { this.parts.push({ x: Math.random() * this.W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 90, vy: 160 + Math.random() * 160, g: 40, t: 0, life: 3.4, r: 5 + Math.random() * 4, k: 3, c: CONF[Math.floor(Math.random() * 5)], rot: Math.random() * 6, world: false }); }
  private trailPuff(r: Racer) {
    const k = shapeOf(r.skin.trail), cols = puffCols(r.skin.trail);
    for (let i = 0; i < 2; i++) this.parts.push({ x: r.x + (Math.random() - 0.5) * 16, y: r.y - 56, vx: (Math.random() - 0.5) * 70, vy: -40, g: 0, t: 0, life: 0.55, r: 5, k: [0, 1, 2, 3, 4, 0][k], c: cols[Math.floor(Math.random() * cols.length)], rot: Math.random() * 6, world: true });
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
      const inp = this.mode === 'attract' ? this.autopilot(r, dt) : this.touch(r, this.thumb.read(dt, this.lazy)), reach = Math.pow(0.95 / this.cam.z, 0.7);
      // Zoomed out, the same flick of the thumb must still cross the same share of the screen.
      if (this.mode === 'race') { inp.dx *= reach; inp.k = reach; if (this.mirror) { inp.dx = -inp.dx; if (inp.aim) inp.aim = -inp.aim; } }
      r.step(this.mode === 'race' ? r.pace(dt) : dt, inp); this.camera(r, dt); this.commentary(r, dt);
      if (this.mode === 'race') { this.listen(r, dt); this.watchForks(r); }
      if (this.mode === 'race' && r.me.fin === null) audio.siege(r.me.dig > 0 ? layerOf(r.me.dig) : -1, r.me.rate, r.me.stun > 0 || (r.duel.move === 'freeze' && r.duel.asks)); // under the gaze of the Egg, even the band freezes
      if (this.mode === 'race') audio.setGroove(Math.min(1, r.me.groove), r.t > 0 && r.me.fin === null ? r.me.rush : 0, r.t > 0 ? r.me.v : 0);
      if (this.mode === 'race') artOf(r)?.tick?.(r, this, dt);
      this.onTick?.(r, dt); if (this.mode === 'race') audio.beat(r.t, this.part, r.woke !== null);
    }
    this.turned += clampTo((this.mirror && r.me.dig <= 0 ? 1 : 0) - this.turned, dt / 0.32);
    this.draw(r, dt);
  }
  /** Easy mode stops at the Egg: there, everybody wiggles. */
  private get lazy() { return this.thumb.lazy && !(this.race && (this.race.me.dig > 0 || this.race.act?.brawl)); }
  private autopilot(r: Race, dt: number): Input {
    const m = r.me, L = r.level; m.inv = 1; m.rush = Math.min(m.rush, 0.8); this.auto -= dt;
    if (m.y > L.len - 1500) { for (const o of r.racers) { o.y -= L.len - 3000; o.x = o.tx = o.px = L.cx(o.y); } this.cam.y = m.y; this.cam.x = m.x; }
    const strokes = this.auto <= 0 ? [{ amp: 60, dt: 0.27 }] : []; if (this.auto <= 0) this.auto = 0.27;
    const [a, b] = L.span(m.x, m.y + 140);
    return { dx: (a + (b - a) * (0.5 + 0.26 * Math.sin(this.t * 0.7)) - m.tx) * dt * 2, strokes, moves: [], still: this.t % 11 > 10.3 ? 1 : 0 };
  }
  /** A thumb has just landed: in easy mode it fires the cannon, and it bursts whatever pimple is under it. */
  private touch(r: Race, inp: Input): Input {
    const l = this.thumb.downs.splice(0); if (!l.length) return inp; inp.tap = true; const d = r.duel; if (!d.asks || !d.spots.length) return inp;
    const hy = this.H / (this.W / 400); inp.pokes = [];
    for (const p of l) { let best = p.x < 0 ? -1 : -2, near = 62; if (p.x >= 0) d.spots.forEach((s, i) => { const q = Math.hypot(p.x - s.u * 400, p.y - s.v * hy); if (!s.hit && (s.at === undefined || d.t >= s.at) && q < near) { near = q; best = i; } }); if (best > -2) inp.pokes.push(best); }
    return inp;
  }
  /** Backs off when the water widens or the speed climbs, and closes in on a single path. */
  private camera(r: Race, dt: number) {
    this.shake = Math.max(0, this.shake - 32 * dt); this.flash = Math.max(0, this.flash - 1.9 * dt); const f = this.rel ?? r.me, L = r.level;
    if (this.mode === 'race') { const q = { ...this.cam, low: this.low }; if (artOf(r)?.camera?.(r, q, dt)) { this.cam = { x: q.x, y: q.y, z: q.z }; this.low = q.low; return; } }
    if (this.mode === 'race' && f.dig > 0) { // face to face with the Egg: everybody in the picture, closer and closer
      // Keep the eyes below the standings and leave room for the controls under the player.
      const low = 0.655;
      const q = (s: number) => 1 - Math.exp(-s * dt), z = f.fin !== null ? 0.68 : 0.6 + 0.05 * f.dig; this.cam.z += (z - this.cam.z) * q(3.2); this.low += (low - this.low) * q(3.5); this.cam.y += (L.len - this.cam.y) * q(5); this.cam.x += (L.cx(L.len) - this.cam.x) * q(4); return;
    }
    const far = f.y + Math.min(560, 170 + f.v * 0.45); let a = 1e9, b = -1e9;
    const S = r.stunts, fish = S?.fish, chased = fish && !fish.gone && this.mode === 'race' ? Math.max(0, Math.min(1, 1 - (f.y - fish.y - 420) / 420)) : 0;
    if (f.pipe) { a = f.x - 230; b = f.x + 230; } else for (const y of [f.y - 30, (f.y + far) / 2, far]) { const [p, q] = L.span(f.x, y); a = Math.min(a, p); b = Math.max(b, q); }
    const need = Math.max(420, Math.min(740, b - a + 90)), want = Math.max(0.54, Math.min(400 / need, 0.96 - Math.min(0.28, Math.max(0, f.v - 380) / 2300)) - (f.z / 260) * 0.12 - chased * 0.04) + (f.pipe ? 0 : 0.14 * Math.max(0, Math.min(1, (230 - b + a) / 90)));
    this.cam.z += (want - this.cam.z) * (1 - Math.exp(-(want < this.cam.z ? 2.4 : 1.3) * dt)); this.low += (0.62 - 0.11 * chased + (this.mode === 'race' ? Math.min(0.1, Math.max(0, f.v - 420) / 5000) * (1 - chased) : -0.02) - this.low) * (1 - Math.exp(-1.8 * dt));
    this.cam.y += (f.y + Math.min(60, f.v * 0.09) - this.cam.y) * (1 - Math.exp(-(this.rel ? 4 : 13) * dt)); if (!this.rel) this.cam.y = Math.max(this.cam.y, f.y - 40);
    const free = Math.max(0, (b - a + 90 - 400 / this.cam.z) / 2), mid = (a + b) / 2, off = f.x - mid, cx = mid + Math.max(-free, Math.min(free, off)) + Math.max(-34, Math.min(34, off * 0.18));
    this.cam.x += (cx - this.cam.x) * (1 - Math.exp(-(f.pipe ? 9 : 5.2) * dt));
  }
  private tick = 0; private windy = 0;
  /** Sounds that follow the track rather than a single event. */
  private listen(r: Race, dt: number) {
    const a = r.me.dig > 0 && r.me.fin === null ? Math.sign(r.air) : 0; if (a !== this.lungs) { this.lungs = a; if (a > 0) { audio.fx.inhale(); this.pop(tr('Il prend son souffle…', 'It’s breathing in…'), '#8fe3ff'); } if (a < 0) { audio.fx.blow(); this.shake = 14; } } if (a < 0) this.shake = Math.max(this.shake, 6);
    if (r.me.rail && (this.tick -= dt) <= 0) { this.tick = 0.085; audio.fx.tick(Math.min(1, r.me.rail.got)); }
    const fish = r.stunts?.fish; if (fish && !fish.gone && r.me.gulp <= 0) { const lead = r.me.y - fish.y; if (lead < 620 && (this.heart -= dt) <= 0) { this.heart = 0.34 + (lead / 620) * 0.6; audio.fx.heart(); } }
    if (r.wind && !this.windy) audio.fx.gust(gust(r.t + 1.5)); this.windy = r.wind;
  }
  /** Which fork comes next, and which of its paths the player is heading for. */
  private watchForks(r: Race) {
    const m = r.me, L = r.level; if (this.fork && (m.y > this.fork.f.gate || m.fin !== null)) { if (!this.fork.gone) { this.fork.gone = this.t; const bit = L.way(this.fork.f, Math.max(0, this.fork.lane)); if (m.fin === null && !(r.ways & bit)) { r.ways |= bit; if (this.fork.f.secret && this.mode === 'race') { audio.fx.touch(); this.say(tr('Nouveau chemin découvert !', 'New path discovered!'), true); } } } if (this.t - this.fork.gone > 0.5) this.fork = null; }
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
    if (this.mode !== 'race' || r.tuto || r.t < 2 || r.me.fin !== null || artOf(r)?.quiet?.(r)) { this.rankSeen = r.me.rank; return; }
    const k = r.me.rank;
    if (k !== this.rankSeen) {
      const up = k < this.rankSeen, other = r.order[up ? k : k - 2]; this.rankPop = this.t; this.rankSeen = k;
      if (other && !motifOf(r.level.world)) { const l: Bi[] = up ? (k === 1 ? LEAD : PASS) : PASSED; this.say(bi(l[hash(other.name + k + Math.floor(r.t)) % l.length]).replace('{n}', other.name)); }
    }
  }

  // ---------------------------------------------------------------- drawing
  private view(boil = 0): View { return { W: this.W, H: this.H, S: (this.W / 400) * this.cam.z, camX: this.cam.x, camY: this.cam.y, boil, t: this.t, anchor: this.low, fat: Math.max(1, Math.pow(0.8 / this.cam.z, 0.55)) }; }
  private draw(r: Race, dt: number) {
    const c = this.c, W = this.W, H = this.H, boil = Math.floor(this.t * 7) % 3, sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    c.setTransform(this.dpr, 0, 0, this.dpr, Math.round(sx * this.dpr), Math.round(sy * this.dpr));
    // Turned over like a page: only the race, never what is written on top.
    const turn = Math.cos(this.turned * Math.PI), over = this.mode === 'race' && turn < 0.999; if (over) { if (Math.abs(turn) < 0.9) { c.fillStyle = INK; c.fillRect(-40, -40, W + 80, H + 80); } c.translate(W / 2, 0); c.scale(Math.sign(turn || 1) * Math.max(0.05, Math.abs(turn)), 1); c.translate(-W / 2, 0); }
    const v = this.view(boil); v.hush = this.pops.length > 0 || this.toast.t > 0 || !!this.banner;
    renderRace(c, r, v, () => { if (this.mode === 'race') { if (r.drill) this.milestones(r, v); this.speedFx(r, v); this.brood(r, v); } }); if (this.mode === 'race' && !artOf(r)?.quiet?.(r)) this.streaks(r, dt); this.particles(v, dt);
    for (const z of this.zaps) { z.t += dt; const [x0, y0] = project(v, z.x0, z.y0), [x1, y1] = project(v, z.x1, z.y1); for (const [w, col] of [[9, INK], [5, '#ffe94a'], [2, '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * v.S; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(x0 + ((x1 - x0) * i) / 6 + (i % 6 ? Math.sin(i * 47 + Math.floor(z.t * 30) * 9) * 13 : 0), y0 + ((y1 - y0) * i) / 6); c.stroke(); } }
    this.zaps = this.zaps.filter((z) => z.t < 0.22);
    if (this.mode === 'race' && !artOf(r)?.quiet?.(r)) this.meGauges(r, v);
    for (const b of this.bubbles) {
      b.t += dt; const [x, y0] = project(v, ...this.where(r, b.r)), y = Math.max(120, Math.min(H - 120, y0)) - 58 * v.S, z = v.S * Math.min(1, b.t * 7);
      c.save(); c.translate(x, y); c.scale(z, z); new Pen(c, 4, boil).shape([[-24, -20], [0, -25], [24, -20], [25, 12], [8, 17], [0, 28], [-6, 17], [-25, 12]], { f: '#fff6e6', lw: 3 }); c.font = '26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(b.s, 0, -2); c.restore();
    }
    this.bubbles = this.bubbles.filter((b) => b.t < 2.4);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.flash > 0) { c.globalAlpha = this.flash; c.fillStyle = this.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.mode === 'race') { if (!r.lost) this.thumbTrail(); this.hud(r, boil); this.cover(r, boil); }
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

  /** Rush, and the wait after a move, hug the player, where the eyes already are. */
  private meGauges(r: Race, v: View) {
    const m = r.me; if (m.dig > 0 || (r.t < 0 && !r.tuto)) return;
    if (m.gun || m.gulp > 0) return;
    const c = this.c, Z = v.S * v.fat, [x, y] = project(v, m.x, m.y + m.z * LIFT), big = (1 + (m.mega > 0 ? 0.7 : 0)) * (artOf(r)?.size?.(m, r) ?? 1), R = 46 * Z * big, no = this.t - (this.hudHot.notyet ?? -9) < 0.45;
    c.lineCap = 'round';
    const arc = (a0: number, a1: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * Z; c.beginPath(); c.arc(x, y, R, a0, a1); c.stroke(); };
    // Rush on the right
    arc(-0.8, 0.8, 10, INK); const g = Math.min(1, m.rush / m.st.rushMax); if (g > 0.02) arc(0.8 - 1.6 * g, 0.8, 5.6, m.rush > 2.6 ? CONF[Math.floor(this.t * 12) % 5] : rushColor(m.rush + 0.75));
    // The wait before the next headbutt, on the left: an arc that fills up, then goes away. The one before the next dodge sits at the back.
    const wait = (left: number, mid: number, bad: boolean) => { if (left <= 0 || r.drill) return; const f = 1 - Math.min(1, left / m.st.rest), a = mid - 0.7; arc(a, a + 1.4, 10, bad ? '#ff4f6d' : INK); if (f > 0.02) arc(a, a + 1.4 * f, 5.6, '#fff'); };
    if (!m.strike && m.dash <= 0) wait(m.butt, Math.PI, no); if (m.brake <= 0) wait(m.dodge, Math.PI / 2, false);
    // Reversing: a spring being wound up
    if (m.brake > 0) { const q = Math.min(1, m.brake / 0.6); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11 * Z; c.beginPath(); c.arc(x, y, R + 16 * Z, Math.PI * 0.5 - 0.8 * q, Math.PI * 0.5 + 0.8 * q); c.stroke(); c.strokeStyle = q >= 1 ? '#ffe45c' : '#fff'; c.lineWidth = 6 * Z; c.stroke(); }
    // What a flick would hit
    if (m.butt <= 0 && m.dash <= 0 && !m.strike && m.stun <= 0 && !r.drill) { const t = r.aimAt(null); if (t) {
      const [tx, ty] = r.posOf(t), [px, py] = project(v, tx, ty), q = (30 + Math.sin(this.t * 12) * 3) * Z, hot = r.rico > 0; c.save(); c.translate(px, py); c.rotate(this.t * (hot ? 4 : 1.6)); c.lineCap = 'round';
      for (const [w, col] of [[8, INK], [4, hot ? '#ffe45c' : '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * Z; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, q, i * 2.094, i * 2.094 + 1.1); c.stroke(); } } c.restore();
    } }
  }

  /** Speed training: a line across the water every 250 metres. */
  private milestones(r: Race, v: View) {
    const step = KM / 4, c = this.c, y0 = r.level.start;
    for (let i = Math.max(1, Math.floor((r.me.y - y0 - 700) / step)); y0 + i * step < r.me.y + 1600; i++) {
      const wy = y0 + i * step, [a, b] = r.level.span(r.level.cx(wy), wy), [x0, y] = project(v, a, wy), [x1] = project(v, b, wy), big = i % 4 === 0, z = v.S * (big ? 1.5 : 1);
      c.lineCap = 'butt'; for (const [w, col, dash] of [[12, INK, []], [7, '#fff', []], [7, big ? '#ff4f6d' : '#ffc93c', [22 * v.S, 22 * v.S]]] as const) { c.setLineDash([...dash]); c.strokeStyle = col; c.lineWidth = w * z; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); } c.setLineDash([]);
      this.text(big ? `${i / 4} km` : `${i * 250} m`, (x0 + x1) / 2, y - 26 * z, 27 * z, { f: big ? '#ffe45c' : '#fff' });
    }
  }
  /** Ribbon of light behind the player, longer and hotter with the rush. */
  private speedFx(r: Race, v: View) {
    const m = r.me, f = Math.max(0, Math.min(1, (m.v - 480) / 560)); if (r.t <= 0 || !r.started || m.dig > 0) return; this.topSpeed = Math.max(this.topSpeed, Math.round(onward(m) / 4));
    if (!this.paused) { this.path.push([m.x, m.y - 30 + m.z * LIFT]); while (this.path.length > 60) this.path.shift(); }
    this.ribbon(v, m, this.path, f);
    // Friends leave theirs too.
    for (const o of r.racers) if (o.kind === 'net' && !o.bot && o.dig <= 0 && o.fin === null) { let p = this.wakes.get(o.id); if (!p) this.wakes.set(o.id, (p = [])); if (!this.paused) { p.push([o.x, o.y - 30 + o.z * LIFT]); if (p.length > 26) p.shift(); } if (Math.abs(o.y - m.y) < 1400) this.ribbon(v, o, p, Math.max(0, Math.min(1, (o.v - 480) / 560))); }
  }
  private wakes = new Map<string, [number, number][]>();
  private ribbon(v: View, m: Racer, path: [number, number][], f: number) {
    const c = this.c, n = Math.round(6 + 20 * f), p = path.slice(-n);
    if (m.rush > 0.5 && p.length > 3) {
      const col = m.mega > 0 ? CONF[Math.floor(this.t * 10) % 5] : ribbonCol(m.skin.trail, rushColor(m.rush)), L: number[][] = [], q: number[][] = [];
      p.forEach(([x, y], i) => { const [sx, sy] = project(v, x, y), w = (i / p.length) * (7 + 9 * f) * v.S * (m.mega > 0 ? 1.8 : 1); L.push([sx - w, sy]); q.push([sx + w, sy]); });
      c.globalAlpha = 0.3 + 0.35 * f; c.fillStyle = col; c.beginPath(); for (const [x, y] of L) c.lineTo(x, y); for (const [x, y] of q.reverse()) c.lineTo(x, y); c.fill(); c.globalAlpha = 1;
    }
  }
  /** The little ones follow in the player's wake. */
  private brood(r: Race, v: View) {
    const m = r.me; if (!m.babies || this.path.length < 2 || m.pipe || m.gulp > 0) return; const c = this.c; if (artOf(r)?.brood?.(c, v, r, this.path)) return;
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
  private thumbSprite() { sprite(this.c, 'thumb', 90, 130, Math.floor(this.t * 7) % 3, (q) => { q.shape([[-17, 58], [-20, 10], [-17, -18], [0, -30], [17, -18], [20, 10], [17, 58]], { f: '#ffd0b0', lw: 3.6 }); q.shape([[-10, -8], [-8, -20], [0, -23], [8, -20], [10, -8], [0, -3]], { f: '#fff0e4', lw: 2.4 }); q.line([[-9, 16], [0, 19], [9, 16]], 2.4); }); }
  private board(boil: number): Board { return { c: this.c, W: this.W, H: this.H, k: this.W / 400, top: 12 + this.safeTop, bottom: this.safeBot, t: this.t, boil, text: (...a) => this.text(...a) }; }
  /** The last picture of a level that ends its own way. */
  private cover(r: Race, boil: number) { const a = artOf(r)?.cover; if (r.eggPractice || !a) return; if (r.lost) a(this.board(boil), r, r.t - r.lost.t, 'lost', this); else if (r.me.fin !== null) a(this.board(boil), r, r.t - r.me.fin, 'won', this); }
  /** Everything a combo asks for, around the player (px, py). */
  moves(board: Board, r: Race, px: number, py: number, chargeMark = 0.5) {
    const d = r.duel, m = d.move, me = r.me, { k, W, H, bottom } = board, badge = artOf(r)?.badge;
    if (!d.on || !m) {
      dial(board, r, px, py); streak(board, d);
      if (r.t - me.docked > 0.9 && me.rate < 1.8 && me.stun <= 0) this.ghost('wiggle', W / 2, H * 0.87, k);
    } else {
      const g = GHOST[m], hint = g && (this.known[m] ?? 0) < 3 && (d.phase === 'warn' || d.asks) && !me.brake && !badge?.(d, d.at);
      const n = d.beat!.n, y = Math.min(py + 104 * k, H - bottom - 118 * k);
      if (d.asks && m === 'turn') {
        const size = Math.max(0, Math.min(k, (H - bottom - 80 * k - py) / 220)), cy = py + 100 * size;
        if (Math.abs(d.turned) < 4) this.ghost('turn', px, cy, size);
        lid(board, d, px, cy, size);
      } else if (d.asks && m === 'mash') {
        if (hint) this.ghost('wiggle', W / 2, (py + y) / 2, Math.min(0.75 * k, Math.max(0, y - py) / 115));
        meter(board, d.count / n, W / 2, y, `${d.count} / ${n}`, '#ff4fa0');
      } else if (m === 'charge' && (d.phase === 'warn' || d.asks)) {
        const full = d.asks && me.brake >= n;
        meter(board, me.brake / n * chargeMark, W / 2, y, full ? tr('Prêt !', 'Ready!') : tr('Élan', 'Power'), full ? '#8ee06a' : '#ffb03c', chargeMark);
        if (hint) this.ghost('back', W / 2 + 150 * k, y - 28 * k, 0.65 * k);
      } else if (hint && g !== 'turn') {
        this.ghost(g, W / 2, Math.min(H * 0.79, H - bottom - 155 * k), 0.8 * k);
      }
      pimples(board, d);
    }
    strip(board, d, me, badge);
  }
  private hud(r: Race, boil: number) {
    const c = this.c, W = this.W, H = this.H, k = W / 400, m = r.me, top = 12 + this.safeTop, bot = H - 14 - this.safeBot, siege = m.dig > 0, board = this.board(boil), art = artOf(r), brawl = !siege && !!r.act?.brawl; if (r.lost || (!r.eggPractice && art?.cover && m.fin !== null)) return; if (art?.quiet?.(r)) { art.hud?.(board, r, this); this.words(r, k, top, false); return; } if (siege && m.fin === null) pulse(board, r);
    const alone = !r.multi && r.racers.length < 2; // training against an Egg: nobody to rank
    if (!r.tuto) {
      const ok = !this.podium || m.rank <= this.podium, z = 1 + Math.max(0, 0.35 - (this.t - this.rankPop)) * 0.9;
      if (!alone) this.text(ordinal(m.rank), 16 * k, top + 26 * k, 44 * k * z, { a: 'left', f: ok ? '#ffe45c' : '#ff8fa3' });
      if (!alone) this.text(tr(`sur ${r.racers.length}`, `of ${r.racers.length}`), 18 * k, top + 58 * k, 13 * k, { a: 'left', font: BODY, f: ok ? '#fff' : '#ffc0cc' });
      if (siege) { standings(board, r); if (m.fin === null) { this.text(bi(hostOf(r.level.world).n), W - 14 * k, top + 26 * k, 27 * k, { a: 'right', f: '#ff7aa8', w: 142 * k }); this.text(tr(`couche ${layerOf(m.dig) + 1} sur 3`, `layer ${layerOf(m.dig) + 1} of 3`), W - 14 * k, top + 51 * k, 13 * k, { a: 'right', font: BODY }); } } else if (!alone) this.progress(r, k, top);
    }
    // The four letters of the current sequence
    if (this.lettered && !siege && !alone && (!r.tuto || m.letters > 0)) {
      const done = m.mega > 0 && m.letters && m.letters % 4 === 0 ? 4 : m.letters % 4;
      for (let i = 0; i < 4; i++) { const x = W - (122 - i * 34) * k, y = top + 24 * k, age = this.t - (this.hudHot['letter' + i] ?? -9), full = i < done; c.fillStyle = INK; c.globalAlpha = full ? 1 : 0.4; c.beginPath(); c.arc(x, y, 16 * k, 0, 7); c.fill(); c.globalAlpha = 1; if (!full) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2 * k; c.stroke(); }
        if (full) { c.save(); c.translate(x, y + (m.mega > 0 ? Math.sin(this.t * 14 + i) * 4 * k : 0)); const q = k * (1.12 + Math.max(0, 0.4 - age) * 2.4); c.scale(q, q); nucSprite(c, this.letters[i], boil); c.restore(); } }
      if (m.mega > 0) { const w = 134 * k * Math.min(1, m.mega / 3.4); c.fillStyle = INK; c.beginPath(); c.roundRect(W - 141 * k, top + 45 * k, 138 * k, 9 * k, 5 * k); c.fill(); c.fillStyle = '#ffe45c'; c.beginPath(); c.roundRect(W - 139 * k, top + 47 * k, Math.max(5 * k, w), 5 * k, 3 * k); c.fill(); }
    }
    // Speed, growing with the rush
    if (r.t > 0 && !siege && !brawl && !r.drill) { const q = Math.min(1, m.rush / 3), v = Math.round(onward(m) / 4); this.speedSeen += (v - this.speedSeen) * 0.2; const j = q > 0.6 ? (q - 0.6) * 6 : 0; this.text(`${Math.round(this.speedSeen)} km/h`, (r.tuto ? 18 * k : W / 2) + (Math.random() - 0.5) * j, (r.tuto ? bot - 24 * k : top + 84 * k) + (Math.random() - 0.5) * j, (21 + 19 * q) * k, { a: r.tuto ? 'left' : 'center', f: m.brake > 0 ? '#a8c8ff' : rushColor(m.rush + 0.25) }); }
    if (this.fork && r.t > 0 && !siege) this.choices(this.fork, k, top, boil);
    this.waveCall(r, k, bot);
    // Ricochet chain
    const ca = this.t - (this.hudHot.chain ?? -9); if (this.chain > 1 && ca < 1.1) { c.globalAlpha = Math.min(1, (1.1 - ca) * 3); this.text(`×${this.chain}`, W / 2, H * 0.42, (62 + this.chain * 6) * k * (1 + Math.max(0, 0.16 - ca) * 3), { f: ['#fff', '#ffe45c', '#ff8a3c', '#ff4fa0'][Math.min(3, this.chain - 2)] }); c.globalAlpha = 1; }
    // Pop-ups
    if (siege && m.fin === null) { const [px, py] = project(this.view(), ...this.where(r, { ...m, dig: 0.001, slip: 0 })); this.moves(board, r, px, py); } else if (brawl) this.moves(board, r, ...project(this.view(), m.x, m.y));
    art?.hud?.(board, r, this); if (!siege && !r.level.world.story?.bare) alarm(board, this.t - this.warned, r.level.world.gold, bi(hostOf(r.level.world).n), howOf(r.level.world));
    this.words(r, k, top, siege || brawl);
    // Countdown
    if (r.t < 0.6 && !r.tuto) {
      // Leave space for the circuit badge and the race number on small screens.
      const card = motifOf(r.level.world), y = card ? H * 0.4 + this.safeTop * 0.65 : H * 0.36;
      const n = Math.ceil(-r.t), f = r.t < 0 ? -r.t - Math.floor(-r.t) : 0.9;
      if (n <= 3) this.text(n > 0 ? String(n) : this.thumb.lazy ? tr('APPUIE !', 'PRESS!') : tr('FRÉTILLE !', 'WIGGLE!'), W / 2, y, (n > 0 ? (card ? 86 : 110) + f * 40 : 62) * k, { f: n > 0 ? '#fff' : '#ffe45c', w: W - 30 });
      if (n > 0) this.text(this.thumb.lazy ? tr('Garde le pouce posé pour frétiller', 'Press and hold to wiggle') : tr('Frétille déjà pour un départ canon', 'Wiggle now for a rocket start!'), W / 2, y + (card ? 76 : 88) * k, 15 * k, { font: BODY });
    }
    if (this.banner) this.text(this.banner, W / 2, H * (siege ? 0.31 : 0.4), 46 * k, { f: '#ffe45c', w: W - 40 });
    if (this.guide) this.ghost(this.guide, W / 2, H * 0.8, k);
    else if (this.lazy && !r.tuto && r.t > 1 && !this.thumb.held && r.t - m.lastStroke > 1.2) this.ghost('hold', W / 2, H * 0.8, k); // easy mode, and nobody pressing
    else if (!siege && !r.slipped && m.brake <= 0 && m.mega <= 0 && r.picket()) this.ghost('back', W / 2, H * 0.84, k); // until the first line is dodged
  }

  /** Pop-ups and the line of comment, over everything else. */
  private words(r: Race, k: number, top: number, siege: boolean) {
    const c = this.c, W = this.W, H = this.H; const busy = this.t - this.warned < 2.4 || !!this.banner, moving = r.duel.on && !!r.duel.move;
    let py = siege ? H - this.safeBot - 32 * k : H * (r.tuto ? 0.43 : 0.3);
    for (const q of this.pops) {
      q.t += 1 / 60;
      if (moving || (siege && (q !== this.pops.at(-1) || this.toast.t > 0))) continue;
      const a = Math.min(1, (1.25 - q.t) * 3.4), s = (q.big ? (siege ? 26 : 32) : 21) * k * (1 + Math.max(0, 0.14 - q.t) * 2.6);
      if (a > 0 && !busy) { c.globalAlpha = a; this.text(q.s, W / 2, siege ? py : py - q.t * 24, s, { f: q.c, w: W - 40 * k }); }
      py -= (q.big ? 52 : 40) * k;
    }
    c.globalAlpha = 1; this.pops = this.pops.filter((q) => q.t < 1.25);
    if (!moving && this.toast.t > 0 && this.toast.s && !this.fork && (!busy || this.toast.top)) { c.globalAlpha = Math.min(1, this.toast.t * 2.4); c.font = `700 ${13.5 * k}px ${BODY}`; const w = Math.min(W - 24, c.measureText(this.toast.s).width + 26 * k), y = siege ? H - 34 * k : busy ? H * 0.27 + 92 * k : top + 124 * k; c.fillStyle = INK; c.beginPath(); c.roundRect(W / 2 - w / 2, y - 14 * k, w, 28 * k, 14 * k); c.fill(); this.text(this.toast.s, W / 2, y + 1, 13.5 * k, { font: BODY, lw: 0, f: '#ffe9d2', w: w - 20 * k }); c.globalAlpha = 1; }
  }
  /** Signs above a fork: what each path has to give. The one ahead of the player lights up. */
  private choices(q: { f: Fork; at: number; lane: number; gone: number }, k: number, top: number, boil: number) {
    const c = this.c, W = this.W, K = q.f.lanes.length, gap = (W - 16 * k) / K, w = Math.min((K === 2 ? 118 : 104) * k, gap - 5 * k), h = 62 * k, L = this.race!.level, age = this.t - q.at, out = q.gone ? Math.min(1, (this.t - q.gone) / 0.35) : 0, y = top + 142 * k;
    q.f.lanes.forEach((l, i) => {
      const on = i === q.lane, x = 8 * k + gap * (i + 0.5), z = Math.min(1, age * 5 - i * 0.35) * (on ? 1.06 + Math.sin(this.t * 9) * 0.015 : 0.95) * (q.gone && on ? 1 + out * 0.3 : 1); if (z <= 0) return;
      c.save(); c.translate(x, y); c.scale(z, z); c.rotate((i % 2 ? 1 : -1) * 0.012 + (on ? Math.sin(this.t * 7) * 0.012 : 0)); c.globalAlpha = (on ? 1 : 0.82) * (1 - out);
      c.fillStyle = INK; c.beginPath(); c.roundRect(-w / 2 + 3 * k, -h / 2 + 5 * k, w, h, 15 * k); c.fill(); c.fillStyle = on ? '#ffe45c' : '#fff3df'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 15 * k); c.fill(); c.strokeStyle = INK; c.lineWidth = 3 * k; c.stroke();
      // Arrow towards the path
      const t = K === 1 ? 0 : i / (K - 1) - 0.5; c.save(); c.translate(t * w * 0.5, h / 2 + 15 * k); c.rotate(t * 1.3); c.fillStyle = on ? '#ffe45c' : '#fff3df'; c.beginPath(); c.moveTo(0, -11 * k); c.lineTo(12 * k, 7 * k); c.lineTo(-12 * k, 7 * k); c.closePath(); c.lineWidth = 6 * k; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
      c.save(); c.translate(0, -10 * k); c.scale(k, k); if (q.f.secret && !(this.race!.ways & L.way(q.f, i))) { c.restore(); this.text('?', 0, 0, 40 * k, { lw: 0, f: INK }); c.restore(); return; }
      const lab = l.k === 'glass' && motifOf(L.world) === 'lab';
      this.laneIcon(lab ? 'tanks' : l.k === 'guns' && motifOf(L.world) === 'lab' ? 'gene' : l.k, boil); c.restore(); this.text(lab ? tr('Cuves', 'Tanks') : bi(l.n ?? LANE_TXT[l.k]), 0, 19 * k, 14.5 * k, { lw: 0, f: INK, w: w - 12 * k });
      c.restore();
    });
    c.globalAlpha = 1;
  }
  private laneIcon(id: Fork['lanes'][number]['k'] | 'tanks' | 'gene', boil: number) {
    const c = this.c; if (id === 'letters') { for (const i of [-1, 0, 1]) { c.save(); c.translate(i * 21, Math.sin(this.t * 6 + i) * 2); nucSprite(c, i + 1, boil); c.restore(); } return; }
    sprite(c, 'lane' + id, 70, 50, boil, (p) => {
      if (id === 'turbo') for (const x of [-13, 0, 13]) p.poly([[x - 9, -12], [x + 1, -12], [x + 10, 0], [x + 1, 12], [x - 9, 12], [x, 0]], { f: '#ff8a3c', lw: 2.6 });
      else if (id === 'capsule') { p.blob(0, 0, 13, 19, { f: '#fff', lw: 2.6 }); helix(p, 0.62); } else if (id === 'shield') shieldIcon(p, 1);
      else if (id === 'pinball') { p.blob(0, 0, 18, 18, { f: '#ff7aa8', lw: 2.8 }); p.blob(0, 0, 10, 10, { f: '#fff', lw: 2.4 }); for (const s of [-1, 1]) p.line([[s * 22, -8], [s * 27, 0], [s * 22, 8]], 2.6); }
      else if (id === 'pipe') { p.limb([[-20, 12], [-4, 10], [2, -4], [20, -8]], 13, '#7fd8d4', 2.8); p.blob(22, -8, 5, 9, { f: INK, lw: 2.4 }); }
      else if (id === 'air') { p.blob(0, 11, 25, 8, { f: '#ffc93c', lw: 2.6 }); p.line([[-16, 11], [0, -18], [16, 11]], 3); p.poly([[0, -21], [9, -8], [-9, -8]], { f: '#fff', lw: 2.4 }); }
      else if (id === 'gene') { p.poly([[-24, 9], [-19, -4], [14, -17], [21, -2], [-17, 17]], { f: '#f4fbff', lw: 2.8 }); p.limb([[14, -18], [22, 0]], 6, '#7dffe0', 2.6); p.dot(-7, 2, 3.6, '#7a5cf0'); p.dot(3, -3, 3.6, '#ff9ad0'); }
      else if (id === 'guns') { p.poly([[-22, 14], [-15, -4], [16, -16], [24, 0], [-4, 16]], { f: '#e8403c', lw: 2.8 }); p.blob(-12, 12, 9, 9, { f: '#ffc93c', lw: 2.6 }); p.star(25, -14, 8, { f: '#ffe45c', lw: 2 }); }
      else if (id === 'wrong') { p.blob(0, 0, 19, 19, { f: '#ff4f4f', lw: 2.8 }); p.poly([[-12, -4], [12, -4], [12, 4], [-12, 4]], { f: '#fff', lw: 2 }); }
      else if (id === 'floor') { for (const [x, y] of [[-14, 8], [0, -8], [14, 8]]) p.poly([[x - 7, y - 7], [x + 7, y - 7], [x + 7, y + 7], [x - 7, y + 7]], { f: y > 0 ? '#ff3d8f' : '#3ff0ff', lw: 2.4 }); }
      else if (id === 'tanks') { for (const x of [-12, 12]) {
        p.blob(x, 0, 10, 17, { f: '#dfccff', lw: 2.4 }); p.line([[x, -2], [x - 4, 4], [x + 2, 9]], 2.2); p.blob(x, -4, 4.5, 5, { f: '#9167dd', lw: 2 });
        for (const y of [-15, 15]) p.limb([[x - 8, y], [x + 8, y]], 4, '#73ebcf', 2);
      } }
      else if (id === 'glass') { p.blob(0, -2, 14, 19, { f: '#ffd45c', lw: 2.8 }); p.blob(0, -2, 9, 14, { f: '#d6f4ff', lw: 2.2 }); p.line([[-4, 3], [4, -9]], 2.4, '#fff'); }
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
    };
    path(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); path(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.restore();
  }

  /** A ghost thumb showing the gesture to copy. */
  ghost(g: Guide, x: number, y: number, k: number) {
    const at = (t: number): [number, number, number] => {
      switch (g) {
        case 'wiggle': return [Math.sin(t * 8) * 62, Math.sin(t * 16) * 5, 1];
        case 'steer': return [Math.sin(t * 8) * 40 + Math.sin(t * 1.3) * 90, 0, 1];
        case 'dash': { const f = (t % 1.1) / 1.1; return [0, 60 - Math.min(1, f * 3) * 150, f < 0.45 ? 1 : 0]; }
        case 'goL': case 'goR': { const f = Math.min(1, ((t % 1.4) / 1.4) * 2.4); return [(g === 'goL' ? -1 : 1) * f * 105 + Math.sin(t * 22) * 13, 0, 1]; }
        case 'back': { const f = (t % 1.9) / 1.9; return [0, -70 + Math.min(1, f * 5) * 120, f < 0.72 ? 1 : 0]; }
        case 'turn': return [Math.cos(t * 9) * 44, Math.sin(t * 9) * 44, 1];
        case 'hold': { const f = (t % 2) / 2; return [0, 26 - Math.min(1, f * 5) * 26, f < 0.85 ? 1 : 0]; }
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
