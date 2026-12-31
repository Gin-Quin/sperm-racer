import { DurableObject } from 'cloudflare:workers';
import { goodPack, levelOfPack, MAX_EXHIBITS, newLife, rivalLevel, strength, type Exhibit, type Life, type Shelf } from '../shared/beast';
import { BARE, goodGenes } from '../shared/genes';
import { mulberry, shuffle } from '../shared/rng';
import {
  MAX_PLAYERS, POINTS,
  type BotInfo, type ClientMsg, type GameEvent, type Me, type Phase, type PlayerInfo, type RaceInfo, type ResultRow, type RoomInfo, type ServerMsg, type StateRow,
} from '../shared/protocol';

interface Env { ROOM: DurableObjectNamespace<Room>; SHELF: DurableObjectNamespace<Showcase>; ASSETS: Fetcher }

const ALPHA = 'BCDFGHJKLMNPRSTVWXZ';
const CODE = /^[BCDFGHJKLMNPRSTVWXZ]{4}$/;
const LEAD_IN = 6800, PAUSE_MS = 50_000, CLOSE_MS = 45_000, RACE_MAX = 300_000, IDLE_MS = 600_000;
/** Phones say something every 1.5 s. After `SILENT` without a word the line is dead (`SILENT_OLD` for pages opened before that rule). The others wait `GRACE` for somebody who fell off, a race still keeps them a place for `LATE`, the lobby for `KEEP`. */
const SILENT = 8000, SILENT_OLD = 40_000, GRACE = 15_000, LATE = 60_000, KEEP = 180_000;

const none = (s = 'not found', status = 404) => new Response(s, { status });
export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url), path = url.pathname, origin = req.headers.get('Origin');
    if (origin && path !== '/' && !path.startsWith('/v/') && (!URL.canParse(origin) || new URL(origin).host !== url.host)) return none('bad origin', 403);
    if (path === '/api/rooms' && req.method === 'POST') {
      for (let i = 0; i < 8; i++) {
        const b = crypto.getRandomValues(new Uint8Array(4)), code = [...b].map((x) => ALPHA[x % ALPHA.length]).join('');
        if (await env.ROOM.get(env.ROOM.idFromName(code)).claim(code)) return Response.json({ code });
      }
      return none('busy', 503);
    }
    if (path === '/api/shelf') return shelfApi(req, env);
    const s = path.match(/^\/api\/shelf\/([a-z2-7]{10})$/);
    if (s && req.method === 'GET') { const shelf = await env.SHELF.get(env.SHELF.idFromName(s[1])).read(); return shelf ? Response.json(shelf, { headers: { 'cache-control': 'no-store' } }) : none(); }
    const m = path.match(/^\/ws\/([A-Za-z]{4})$/);
    if (m) {
      const code = m[1].toUpperCase(); if (req.headers.get('Upgrade') !== 'websocket') return none('websocket only', 426);
      return CODE.test(code) ? env.ROOM.get(env.ROOM.idFromName(code)).fetch(req) : none('bad code', 400);
    }
    if (path.startsWith('/api/') || path.startsWith('/ws/')) return none();
    if ((path === '/' || path.startsWith('/v/')) && (req.method === 'GET' || req.method === 'HEAD')) return visit(url, req, env);
    const file = await env.ASSETS.fetch(req); if (file.status !== 404) return file;
    // While a deployment spreads, a new file may be missing for a moment: _headers would have the phone remember that for a year.
    const head = new Headers(file.headers); head.set('cache-control', 'no-store'); return new Response(file.body, { status: 404, headers: head });
  },
} satisfies ExportedHandler<Env>;

const num = (v: unknown, a: number, b: number, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const clean = (v: unknown, n: number, d: string) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '') || d;
const KEY = /^[a-z0-9]{12,40}$/;

// ------------------------------------------------------------------ showcases
/** The address of a showcase is the fingerprint of its owner's secret key: easy to check, impossible to turn back. */
async function addressOf(key: string): Promise<string> {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sperm-racer/shelf/' + key))), abc = 'abcdefghijklmnopqrstuvwxyz234567';
  return [...b.slice(0, 10)].map((x) => abc[x & 31]).join('');
}
const lifeOf = (l: Partial<Life>): Life => ({ wiggles: Math.floor(num(l.wiggles, 0, 1e9)), km: num(l.km, 0, 1e7), rate: num(l.rate, 0, 99), butts: Math.floor(num(l.butts, 0, 1e8)), chain: Math.floor(num(l.chain, 0, 9999)), eggs: newLife().eggs.map((_, i) => Math.floor(num(Array.isArray(l.eggs) ? l.eggs[i] : 0, 0, 99999))) });
async function shelfApi(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'PUT' && req.method !== 'DELETE') return none('put or delete', 405);
  if (num(Number(req.headers.get('content-length') ?? 0), 0, 1e12) > 260_000) return none('too big', 413);
  const raw = await req.text(); if (raw.length > 260_000) return none('too big', 413);
  let j: Record<string, unknown>; try { j = JSON.parse(raw) as Record<string, unknown>; } catch { return none('bad json', 400); }
  if (!j || typeof j.key !== 'string' || !KEY.test(j.key)) return none('bad key', 400);
  const id = await addressOf(j.key), shelf = env.SHELF.get(env.SHELF.idFromName(id));
  if (req.method === 'DELETE') { await shelf.clear(); return Response.json({ id }); }
  const beasts: Exhibit[] = [];
  for (const x of (Array.isArray(j.beasts) ? j.beasts.slice(0, MAX_EXHIBITS) : []) as Partial<Exhibit>[]) {
    if (!x || typeof x !== 'object' || !goodPack(x.pack) || typeof x.id !== 'string' || !/^[a-z0-9]{4,24}$/.test(x.id)) continue;
    beasts.push({ id: x.id, name: clean(x.name, 22, '?'), born: Math.floor(num(x.born, 0, 4e12)), wins: Math.floor(num(x.wins, 0, 99999)), firsts: Math.floor(num(x.firsts, 0, 99999)), pack: x.pack, genes: goodGenes(x.genes) ? x.genes : BARE, ...(typeof x.fast === 'number' && { fast: Math.floor(num(x.fast, 0, 99999)) }), ...(x.life && typeof x.life === 'object' && { life: lifeOf(x.life) }) });
  }
  if (!beasts.length) return none('empty', 400);
  return (await shelf.write({ owner: clean(j.name, 14, ''), at: Date.now(), beasts })) ? Response.json({ id }) : none('slow down', 429);
}
/** Link previews have no JavaScript or saved settings. Shared URLs carry the sender’s
 * language. Ordinary visits use the browser’s first choice, just like the game. */
async function visit(url: URL, req: Request, env: Env): Promise<Response> {
  const hint = url.searchParams.get('lang');
  const lang = hint === 'fr' || hint === 'en' ? hint : /^fr\b/i.test(req.headers.get('Accept-Language') ?? '') ? 'fr' : 'en';
  const page = await env.ASSETS.fetch(new Request(new URL('/', url)));
  if (!page.ok) return page;
  const preview = new URL(url.pathname, url), room = url.searchParams.get('r');
  if (room && /^[a-z]{4}$/i.test(room)) preview.searchParams.set('r', room);
  preview.searchParams.set('lang', lang);
  const html = new HTMLRewriter()
    .on('html', { element(e) { e.setAttribute('lang', lang); } })
    .on('noscript', { element(e) { if (lang === 'fr') e.setInnerContent('Ce jeu a besoin de JavaScript.'); } })
    .on('#turn p', { element(e) { if (lang === 'fr') e.setInnerContent('Tourne ton téléphone'); } })
    .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', preview.href); } });
  type Copy = { fr: string; en: string };
  const set = (copy?: Copy) => ({ element(e: Element) {
    const values = copy ?? { fr: e.getAttribute('data-fr')!, en: e.getAttribute('content')! };
    e.setAttribute('data-fr', values.fr);
    e.setAttribute('data-en', values.en);
    e.setAttribute('content', values[lang]);
  } });
  let description: Copy | undefined;
  if (url.pathname.startsWith('/v/')) {
    const m = url.pathname.match(/^\/v\/([a-z2-7]{10})(?:\/([a-z0-9]{4,24}))?\/?$/);
    const shelf = m ? await env.SHELF.get(env.SHELF.idFromName(m[1])).read() : null;
    const one = shelf?.beasts.find(b => b.id === m![2]);
    if (shelf) {
      const n = shelf.beasts.length;
      const title = one ? {
        fr: `${one.name}, niveau ${levelOfPack(one.pack)}`, en: `${one.name}, level ${levelOfPack(one.pack)}`,
      } : {
        fr: `${shelf.owner || 'Quelqu’un'} : ${n} créature${n > 1 ? 's' : ''} en vitrine`,
        en: `${shelf.owner || 'Someone'}’s showcase · ${n} creature${n === 1 ? '' : 's'}`,
      };
      description = one ? {
        fr: `Une créature signée ${shelf.owner || 'quelqu’un'}. Viens la défier, ou élève la tienne.`,
        en: `Meet ${shelf.owner || 'someone'}’s creature. Challenge it to a race or raise your own!`,
      } : {
        fr: 'Viens les voir, les défier, et élever les tiennes.',
        en: 'Meet the creatures, challenge them to a race and raise your own!',
      };
      html.on('title', { element(e) { e.setInnerContent(title[lang]); } }).on('meta[property="og:title"]', set(title));
    }
    html.on('head', { element(e) { e.append('<meta name="robots" content="noindex">', { html: true }); } });
  }
  const out = html.on('meta[property="og:description"]', set(description)).on('meta[name="description"]', set(description)).transform(page);
  const head = new Headers(out.headers);
  head.set('cache-control', 'no-store');
  head.set('content-language', lang);
  head.append('vary', 'Accept-Language');
  head.delete('etag');
  return new Response(req.method === 'HEAD' ? null : out.body, { status: out.status, headers: head });
}

export class Showcase extends DurableObject<Env> {
  private last = 0;
  async read(): Promise<Shelf | null> { return (await this.ctx.storage.get<Shelf>('shelf')) ?? null; }
  async write(s: Shelf): Promise<boolean> { const now = Date.now(); if (now - this.last < 2500) return false; this.last = now; await this.ctx.storage.put('shelf', s); return true; }
  async clear() { await this.ctx.storage.deleteAll(); }
}

// ------------------------------------------------------------------ rooms
interface Player extends PlayerInfo { key: string; /** When the connection was lost, 0 for those who left on purpose. */ away?: number }
/** What a connection remembers while the server sleeps. */
interface Tag { id: string; tab?: string; n?: number }
interface State {
  code: string; host: string; phase: Phase; players: Player[]; races: number; bots: boolean; tour?: boolean; index: number; n: number;
  themes: number[]; race: RaceInfo | null; fins: Record<string, number>; due: number; results: ResultRow[] | null; seed: number;
  /** Key of whoever opened the room, seed of the race just finished, since when nobody is there (0: somebody is). */
  owner?: string; last?: number; empty?: number;
}
/** Places drawn at random, then the five circuits with the Egg of each: `THEMES` and `CIRCUITS` in src/world.ts. */
const THEMES = 12, HOSTS = [3, 4, 2, 0, 1], NAKED = 'AQALAAEA';
const look = (m: Partial<Me>) => ({ name: clean(m.name, 14, ''), beast: clean(m.beast, 22, '?'), pack: goodPack(m.pack) ? m.pack : NAKED, genes: goodGenes(m.genes) ? m.genes : BARE, trail: Math.floor(num(m.trail, 0, 511)) });

export class Room extends DurableObject<Env> {
  private s: State | null = null;
  // Live positions stay in memory only: they are worthless after a restart.
  private rows = new Map<string, StateRow>();
  private lastCast = 0;
  // Also by player: last word heard, last position sent, last silence of more than a second.
  private heard = new Map<string, number>(); private drives = new Map<string, number>(); private gaps = new Map<string, { from: number; to: number }>();
  private boot = Date.now(); private checked = 0;
  private rate = new Map<WebSocket, { t: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // A room opened by an older version speaks another language: it starts afresh.
    void ctx.blockConcurrencyWhile(async () => { const s = await ctx.storage.get<State>('s'); this.s = s && Array.isArray(s.themes) ? s : null; });
  }

  async claim(code: string): Promise<boolean> {
    if (this.s) return false;
    this.s = { code, host: '', phase: 'lobby', players: [], races: 3, bots: true, index: -1, n: 0, themes: [], race: null, fins: {}, due: Date.now() + IDLE_MS, results: null, seed: 0, empty: Date.now() };
    await this.save(); await this.arm();
    return true;
  }
  private save() { return this.ctx.storage.put('s', this.s); }
  private arm() { const s = this.s!; return this.ctx.storage.setAlarm(s.empty ? s.empty + IDLE_MS : s.due); }

  async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    if (!this.s) { this.tell(pair[1], { t: 'err', e: 'unknown' }); pair[1].close(4004, 'unknown'); }
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  // ---------------------------------------------------------------- plumbing
  private tell(ws: WebSocket, m: ServerMsg) { try { ws.send(JSON.stringify(m)); } catch { /* socket is going away */ } }
  private tag(ws: WebSocket): Tag { return (ws.deserializeAttachment() as Tag | null) ?? { id: '' }; }
  private idOf(ws: WebSocket) { return this.tag(ws).id; }
  private forget(ws: WebSocket) { this.rate.delete(ws); ws.serializeAttachment({ id: '' }); }
  private hear(id: string, now: number) { const was = this.heard.get(id); if (was && now - was > 1000) this.gaps.set(id, { from: was, to: now }); this.heard.set(id, now); }
  private cast(m: ServerMsg, except = '') { const j = JSON.stringify(m); for (const ws of this.ctx.getWebSockets()) { const id = this.idOf(ws); if (id && id !== except) try { ws.send(j); } catch { /* closing */ } } }
  private to(id: string, m: ServerMsg) { for (const ws of this.ctx.getWebSockets()) if (this.idOf(ws) === id) this.tell(ws, m); }
  private info(): RoomInfo {
    const s = this.s!;
    return { code: s.code, host: s.host, phase: s.phase, races: s.races, bots: s.bots, tour: !!s.tour, index: s.index, until: s.due, players: s.players.map(({ key: _k, away: _a, ...p }) => p) };
  }
  private castRoom() { const room = this.info(); for (const ws of this.ctx.getWebSockets()) { const id = this.idOf(ws); if (id) this.tell(ws, { t: 'room', you: id, room }); } }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const s = this.s; if (!s || typeof raw !== 'string' || raw.length > 5000) return;
    const now = Date.now(), r = this.rate.get(ws) ?? { t: now, n: 0 };
    if (now - r.t > 1000) { r.t = now; r.n = 0; } this.rate.set(ws, r);
    if (++r.n > 900) { ws.close(4008, 'slow down'); return; }
    let m: ClientMsg; try { m = JSON.parse(raw) as ClientMsg; } catch { return; }
    if (!m || typeof m !== 'object') return;
    // A phone whose network froze sends everything at once when it wakes: old positions are dropped, the player stays.
    if (r.n > 90 && (m.t === 's' || m.t === 'ev')) return;
    if (m.t === 'ping') this.tell(ws, { t: 'pong', c: num(m.c, 0, 1e15), s: now });
    if (m.t === 'hello') return this.hello(ws, m);
    const id = this.idOf(ws), p = s.players.find((x) => x.id === id); if (!p) return;
    this.hear(id, now); if (now - this.checked > 1000) await this.settle();
    const host = s.host === id;
    switch (m.t) {
      case 'bye': {
        this.forget(ws); p.online = false; p.away = 0; if (s.owner === p.key) s.owner = s.players.find((x) => x.online)?.key ?? '';
        return this.settle(true);
      }
      case 's': {
        if (s.phase !== 'race' || !Array.isArray(m.r)) return;
        this.drives.set(id, now);
        for (const row of m.r.slice(0, MAX_PLAYERS)) {
          if (!Array.isArray(row) || row.length !== 8 || row.slice(1).some((v) => typeof v !== 'number' || !Number.isFinite(v))) continue;
          if (row[0] === id || (host && s.race?.bots.some((b) => b.id === row[0]))) this.rows.set(row[0], row);
        }
        // Relay in batches, paced by incoming traffic, so that no timer keeps the object awake.
        if (now - this.lastCast >= 60) { this.lastCast = now; this.cast({ t: 's', r: [...this.rows.values()] }); }
        return;
      }
      case 'ev': {
        const e = m.e as GameEvent | undefined; if (!e || typeof e !== 'object') return;
        const isBot = (x?: string) => !!s.race?.bots.some((b) => b.id === x);
        if (e.from !== id && !(host && isBot(e.from))) return;
        const out: GameEvent = { k: e.k, from: e.from, a: num(e.a, -80, 40, 0) };
        if (e.k === 'emote') { this.cast({ t: 'ev', e: out }, id); return; }
        if (!['stun', 'push'].includes(e.k) || typeof e.to !== 'string') return;
        out.to = e.to; this.to(isBot(e.to) ? s.host : e.to, { t: 'ev', e: out }); return;
      }
      case 'fin': {
        if (s.phase !== 'race' || !s.race || typeof m.id !== 'string') return;
        const bot = s.race.bots.some((b) => b.id === m.id);
        if (m.id !== id && !(host && bot)) return;
        if (s.fins[m.id] !== undefined || !s.race.racers.concat(s.race.bots.map((b) => b.id)).includes(m.id)) return;
        // Trust the client's stopwatch only as far as the server's own clock agrees, or back to the start of a silence that has just ended.
        const wall = (now - s.race.startAt) / 1000, gap = this.gaps.get(id); if (wall < 8) return;
        const time = num(m.time, Math.max(5, gap && now - gap.to < 8000 ? Math.min(wall - 2.5, (gap.from - s.race.startAt) / 1000) : wall - 2.5), wall + 0.5, wall); s.fins[m.id] = time;
        if (!bot && s.due > now + CLOSE_MS) { s.due = now + CLOSE_MS; await this.arm(); }
        this.cast({ t: 'fin', id: m.id, time, close: s.due });
        if (this.racersDone()) return this.endRace();
        return void this.save();
      }
      case 'me': if (s.phase !== 'race') { Object.assign(p, look(m)); await this.save(); this.castRoom(); } return;
      case 'ready': if (s.phase === 'lobby' || s.phase === 'pause') { p.ready = !!m.v; await this.save(); this.castRoom(); if (s.phase === 'pause' && this.allReady()) return this.startRace(); } return;
      case 'opts': if (host && s.phase === 'lobby') { s.races = [1, 3, 5].includes(m.races) ? m.races : 3; s.bots = !!m.bots; s.tour = !!m.tour; await this.save(); this.castRoom(); } return;
      case 'start': if (host && s.phase === 'lobby') return this.startCup(); return;
      case 'again': if (host && s.phase === 'end') { s.phase = 'lobby'; s.index = -1; s.race = null; s.results = null; for (const q of s.players) { q.ready = false; q.points = 0; } s.due = now + IDLE_MS * 3; await this.save(); await this.arm(); this.castRoom(); } return;
    }
  }
  /** Left on purpose, or away for so long that the others stop waiting. */
  private gone(p: Player, ms = GRACE) { return !p.online && Date.now() - (p.away ?? 0) > ms; }
  private allReady() { const on = this.s!.players.filter((q) => !this.gone(q)); return on.some((q) => q.online) && on.every((q) => q.ready); }

  private async hello(ws: WebSocket, m: Extract<ClientMsg, { t: 'hello' }>) {
    const s = this.s!, now = Date.now(), key = typeof m.id === 'string' && KEY.test(m.id) ? m.id : null, tab = typeof m.tab === 'string' ? m.tab.slice(0, 16) : undefined, n = num(m.n, 0, 1e9); if (!key) return;
    let p = s.players.find((x) => x.key === key);
    if (!p) {
      if (s.players.length >= MAX_PLAYERS && s.phase === 'lobby') s.players = s.players.filter((x) => x.online);
      if (s.players.length >= MAX_PLAYERS) { this.tell(ws, { t: 'err', e: 'full' }); ws.close(4003, 'full'); return; }
      p = { id: 'p' + ++s.n, key, ...look(m), points: 0, ready: s.phase === 'pause', online: true, wins: 0 };
      s.players.push(p);
    } else for (const o of this.ctx.getWebSockets()) {
      const a = this.tag(o), same = !!tab && a.tab === tab; if (o === ws || a.id !== p.id) continue;
      if (same && (a.n ?? 0) > n) { ws.close(4011, 'late'); return; }
      // 4001 tells the other page that it has been replaced. The same page is only changing lines.
      this.forget(o); o.close(same ? 4009 : 4001, 'replaced');
    }
    p.online = true; Object.assign(p, look(m)); this.hear(p.id, now); ws.serializeAttachment({ id: p.id, tab, n } satisfies Tag);
    s.owner ||= key; s.empty = 0; if (s.phase === 'lobby') s.due = now + IDLE_MS * 3; else if (s.phase === 'end') s.due = Math.max(s.due, now + IDLE_MS);
    s.host = this.leader(s.players.filter((x) => x.online));
    await this.save(); await this.arm(); this.castRoom();
    // `genes`: pages opened before 26 December 2026 still look for it when they come back.
    if (s.phase === 'race' && s.race) this.tell(ws, { t: 'race', race: s.race, now: Date.now(), back: { ...{ genes: {} }, fins: s.fins, row: this.rows.get(p.id) ?? null, close: s.race.racers.some((id) => s.fins[id] !== undefined) ? s.due : 0 } });
    else if (s.phase !== 'lobby' && s.results) this.tell(ws, { t: 'res', rows: s.results, seed: s.last ?? 0, again: true });
  }

  async webSocketClose(ws: WebSocket) { await this.leave(ws); }
  async webSocketError(ws: WebSocket) { await this.leave(ws); }
  private async leave(ws: WebSocket) { const id = this.idOf(ws); this.forget(ws); if (id) await this.settle(); }

  /** The host runs the bots. During a race that takes somebody whose phone is really racing. Otherwise the room goes back to whoever opened it. */
  private leader(on: Player[]): string {
    const s = this.s!, now = Date.now(), cur = on.find((p) => p.id === s.host), race = s.phase === 'race' ? s.race : null; if (!on.length) return s.host;
    if (!race) return (on.find((p) => p.key === s.owner) ?? cur ?? on[0]).id;
    const fit = (p: Player) => race.racers.includes(p.id) && (now < race.startAt + 3000 || now - (this.drives.get(p.id) ?? 0) < 3000);
    return (cur && fit(cur) ? cur : on.find(fit) ?? cur ?? on[0]).id;
  }
  /** Who is really there, who leads, and whether that lets the game move on. Runs on incoming traffic, so that no timer keeps the object awake. */
  private async settle(news = false): Promise<void> {
    const s = this.s; if (!s) return; const now = this.checked = Date.now(), here = new Set<string>();
    // Phones that change network do not say goodbye: an open line without a word is a dead one.
    for (const ws of this.ctx.getWebSockets()) { const a = this.tag(ws); if (!a.id) continue; if (now - (this.heard.get(a.id) ?? this.boot) < (a.tab ? SILENT : SILENT_OLD)) here.add(a.id); else { this.forget(ws); try { ws.close(4010, 'silent'); } catch { /* already gone */ } } }
    for (const p of s.players) if (p.online !== here.has(p.id)) { p.online = !p.online; if (!p.online) p.away = now; news = true; }
    if (s.phase === 'lobby') { const n = s.players.length; s.players = s.players.filter((p) => !this.gone(p, KEEP)); news ||= n !== s.players.length; }
    const on = s.players.filter((p) => p.online);
    if (!on.length) { s.empty ||= now; await this.save(); await this.arm(); return; }
    const lead = this.leader(on); if (lead !== s.host) { s.host = lead; news = true; }
    if (news) { await this.save(); this.castRoom(); }
    if (s.phase === 'race' && this.racersDone()) return this.endRace();
    if (s.phase === 'pause' && this.allReady()) return this.startRace();
  }

  // ---------------------------------------------------------------- cup
  private async startCup() {
    const s = this.s!; s.seed = crypto.getRandomValues(new Uint32Array(1))[0]; const r = mulberry(s.seed);
    s.players = s.players.filter((p) => !this.gone(p, LATE)); s.index = -1; s.results = null; for (const p of s.players) p.points = 0;
    // A tour takes the circuits in order, from the gentlest to the wildest.
    s.themes = s.tour ? shuffle(r, HOSTS.map((_, i) => THEMES + i)).slice(0, s.races).sort((a, b) => a - b) : shuffle(r, Array.from({ length: THEMES }, (_, i) => i)).slice(0, s.races);
    await this.startRace();
  }
  private async startRace() {
    const s = this.s!, now = Date.now(); if (s.phase === 'race') return; s.index++; s.phase = 'race'; s.fins = {}; for (const m of [this.rows, this.drives, this.gaps]) m.clear();
    const r = mulberry(s.seed + s.index * 977), on = s.players.filter((p) => !this.gone(p, LATE)), want = s.bots ? Math.min(MAX_PLAYERS, Math.max(6, on.length + 1)) - on.length : 0, level = on.reduce((a, p) => a + levelOfPack(p.pack), 0) / Math.max(1, on.length);
    const names = shuffle(r, [['Jean-Michel', 0], ['Gros Robert', 2], ['Mamie Sieste', 3], ['Kévin Triche', 5], ['Tata Valise', 4], ['Turbo Dédé', 0], ['Bob Tongs', 4], ['Maître Filou', 5]] as [string, number][]);
    const bots: BotInfo[] = Array.from({ length: Math.max(0, want) }, (_, i) => ({ id: 'b' + i, name: names[i][0], kind: names[i][1], level: rivalLevel(level, strength(i, want)) }));
    // Every race ends at the Egg, the last one of a cup at a golden one. Five in a row are all different.
    s.race = { index: s.index, of: s.races, theme: s.themes[s.index], seed: Math.floor(r() * 1e9), hard: 0.16 + (0.34 * s.index) / Math.max(1, s.races - 1), egg: s.index === s.races - 1, boss: HOSTS[s.themes[s.index] - THEMES] ?? (s.themes[0] + s.index) % 5, startAt: now + LEAD_IN, racers: shuffle(r, on.map((p) => p.id)), bots };
    for (const p of s.players) p.ready = false; s.host = this.leader(s.players.filter((p) => p.online));
    s.due = now + LEAD_IN + RACE_MAX; await this.save(); await this.arm(); this.castRoom(); this.cast({ t: 'race', race: s.race, now });
  }
  private racersDone() { const s = this.s!; return !!s.race && s.race.racers.every((id) => { const p = s.players.find((x) => x.id === id); return s.fins[id] !== undefined || !p || this.gone(p); }); }
  private async endRace() {
    const s = this.s!, race = s.race!; if (s.phase !== 'race') return;
    const all = [...race.racers.map((id) => ({ id, bot: false })), ...race.bots.map((b) => ({ id: b.id, bot: true }))];
    const key = (id: string) => (s.fins[id] !== undefined ? 1e7 - s.fins[id] : this.rows.get(id)?.[1] ?? 0);
    all.sort((a, b) => key(b.id) - key(a.id));
    s.results = all.map((x, i) => ({ id: x.id, bot: x.bot, time: s.fins[x.id] ?? null, points: POINTS[i] ?? 0, name: (x.bot ? race.bots.find((b) => b.id === x.id)?.name : s.players.find((p) => p.id === x.id)?.name) ?? '?' }));
    const last = s.index + 1 >= s.races; for (const row of s.results) { const p = s.players.find((q) => q.id === row.id); if (p) p.points += row.points * (last && s.races > 1 ? 2 : 1); }
    // Between two races, those on the podium place their new evolution.
    s.phase = last ? 'end' : 'pause'; s.race = null; s.last = race.seed; s.host = this.leader(s.players.filter((p) => p.online)); s.due = Date.now() + (last ? IDLE_MS * 2 : PAUSE_MS);
    if (last) { const best = [...s.players].sort((a, b) => b.points - a.points)[0]; if (best) best.wins++; }
    await this.save(); await this.arm(); this.cast({ t: 'res', rows: s.results, seed: race.seed }); this.castRoom();
  }

  async alarm() {
    const s = this.s; if (!s) return; await this.settle();
    if (Date.now() < (s.empty ? s.empty + IDLE_MS : s.due) - 500) return void this.arm();
    if (!s.empty && s.phase === 'race') return this.endRace();
    if (!s.empty && s.phase === 'pause') return this.startRace();
    for (const ws of this.ctx.getWebSockets()) ws.close(4000, 'idle');
    this.s = null; await this.ctx.storage.deleteAll();
  }
}
