import type { ClientMsg, Me, RoomInfo, ServerMsg } from '../shared/protocol';

/** Gives up after `ms` instead of hanging. By hand, for iPhones too old for AbortSignal.timeout. */
export function within(ms: number): AbortSignal { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }

export async function createRoom(): Promise<string> {
  for (let i = 0; ; i++) try {
    const r = await fetch('/api/rooms', { method: 'POST', signal: within(6000) }); if (!r.ok) throw new Error('room');
    return ((await r.json()) as { code: string }).code;
  } catch (e) { if (i) throw e; }
}

/** `down`: the line is lost and being replaced. `up`: back in the room. `taken`: the same player has joined from another page. */
export type NetEvent = ServerMsg | { t: 'down' } | { t: 'up' } | { t: 'taken' };

/** Phones do not always say that a line is dead: after a change of network it stays open and silent. So we speak every `PING`, and `QUIET` without an answer means a new line. */
const PING = 1500, QUIET = 4500, HANDSHAKE = 6000, DELAYS = [80, 500, 1000, 2000, 3000];

export class Net {
  you = ''; room: RoomInfo | null = null; closed = false;
  /** The server has told us where things stand: what we send now is about the right race. */
  live = false;
  private ws: WebSocket | null = null; private offset = 0; private rtt = 1e9; private timed = false;
  private tab = Math.random().toString(36).slice(2, 12); private n = 0; private tries = 0; private lost = false;
  /** Buttons touched while the line was down. */
  private wishes: { m: ClientMsg; at: number }[] = [];
  private last = 0; private beat = performance.now(); private asked = 0; private next = 0; private retry = 0; private timer: number;

  constructor(public code: string, private key: string, private who: () => Me, private on: (m: NetEvent) => void) {
    this.timer = window.setInterval(this.watch, PING / 2); document.addEventListener('visibilitychange', this.wake); window.addEventListener('pageshow', this.wake); window.addEventListener('online', this.wake); this.open();
  }

  private open() {
    clearTimeout(this.retry); const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`), n = ++this.n; this.ws = ws; this.last = performance.now();
    // A line we gave up on may still wake up: nobody listens to it any more.
    ws.onopen = () => {
      if (this.ws !== ws) return ws.close(); this.last = performance.now(); this.rtt = 1e9; this.send({ t: 'hello', id: this.key, tab: this.tab, n, ...this.who() });
      for (let i = 0; i < 6; i++) setTimeout(() => this.ping(), i * 180);
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws) return; this.last = performance.now(); const m = JSON.parse(e.data as string) as ServerMsg;
      if (m.t === 'pong') return this.tune(performance.now() - m.c, m.s);
      if (m.t === 'room') { this.you = m.you; this.room = m.room; this.tries = 0; if (m.room.phase !== 'race') this.live = true; }
      if (m.t === 'race') { this.live = true; if (!this.timed) this.offset = m.now - Date.now(); }
      if (m.t === 'err') this.stop();
      if (this.live && this.lost) { this.lost = false; this.on({ t: 'up' }); }
      this.on(m);
      if (this.live && this.wishes.length) { const w = this.wishes; this.wishes = []; for (const x of w) if (performance.now() - x.at < 15_000) this.send(x.m); }
    };
    ws.onclose = (e) => { if (this.ws !== ws || this.closed) return; if (e.code === 4001) { this.stop(); this.on({ t: 'taken' }); } else this.fall(); };
  }
  /** Keeps the most precise reading of the server's clock, unless the phone's own clock has just been set. */
  private tune(rtt: number, s: number) {
    const off = s + rtt / 2 - Date.now(); if (rtt > this.rtt * 1.15 && Math.abs(off - this.offset) < (rtt + this.rtt) / 2 + 50) return;
    this.rtt = Math.min(rtt, this.rtt); this.offset = off; this.timed = true;
  }
  /** Gives up on the line and opens another, a little later each time. A page in the background waits to be looked at. */
  private fall() {
    const ws = this.ws, wait = DELAYS[Math.min(this.tries++, DELAYS.length - 1)] * (0.8 + Math.random() * 0.4); this.ws = null; this.live = false; ws?.close();
    this.next = performance.now() + wait; clearTimeout(this.retry); this.retry = window.setTimeout(this.watch, wait + 5); if (!this.lost) { this.lost = true; this.on({ t: 'down' }); }
  }
  private watch = () => {
    if (this.closed) return; const t = performance.now(), slept = t - this.beat > 3500, ws = this.ws; this.beat = t;
    if (!ws) { if (t >= this.next && !(document.hidden && this.room)) this.open(); return; }
    if (slept) this.last = Math.max(this.last, t - QUIET + 1500); // the page was asleep, not the line: it gets a moment to answer
    if (t - this.last > (ws.readyState === 1 ? QUIET : HANDSHAKE)) return this.fall();
    if (t - this.asked > PING * 0.9) this.ping();
  };
  /** Back on screen or back on the network: the line has to prove at once that it still works. */
  private wake = () => {
    if (this.closed || document.hidden) return; const t = performance.now(); this.beat = t;
    if (!this.ws) { this.next = 0; return this.watch(); }
    if (this.ws.readyState === 1) { this.last = Math.min(this.last, t - QUIET + 1500); this.ping(); setTimeout(this.watch, 1600); }
  };
  private ping() { this.asked = performance.now(); this.send({ t: 'ping', c: this.asked }); }
  now() { return Date.now() + this.offset; }
  get host() { return !!this.room && this.room.host === this.you; }
  send(m: ClientMsg) {
    const ws = this.ws; if (ws?.readyState !== 1 || (!this.live && m.t !== 'hello' && m.t !== 'ping')) {
      if (['ready', 'opts', 'start', 'again'].includes(m.t)) this.wishes = [...this.wishes.filter((x) => x.m.t !== m.t), { m, at: performance.now() }]; return;
    }
    if (m.t === 's' && ws.bufferedAmount > 3000) return; // a stuck line: old positions would only arrive in a heap
    ws.send(JSON.stringify(m));
  }
  private stop() { this.closed = true; clearInterval(this.timer); clearTimeout(this.retry); document.removeEventListener('visibilitychange', this.wake); window.removeEventListener('pageshow', this.wake); window.removeEventListener('online', this.wake); }
  close() { this.send({ t: 'bye' }); this.stop(); this.ws?.close(); }
}
