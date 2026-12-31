// With friends: the room, the races, and the evolutions placed in between.
import qrcode from 'qrcode-generator';
import { levelOfPack, strength, unpackBody } from '../../shared/beast';
import { unpackGenome } from '../../shared/genes';
import { podiumOf, type Back, type GameEvent, type PlayerInfo, type RaceInfo, type ResultRow, type RoomInfo, type ServerMsg, type StateRow } from '../../shared/protocol';
import { mulberry } from '../../shared/rng';
import * as audio from '../audio';
import { close, dialog, keepAwake, offline, nameInput, nav, party, screen, show, stage, toast, ui } from '../app';
import { prizes } from '../beast/deal';
import { address, hold } from '../back';
import { beastView } from '../beast/view';
import { rivalPack } from '../beast/wild';
import { species } from '../beast/words';
import { btn, h } from '../dom';
import { getLang, ordinal, tr } from '../i18n';
import { Level } from '../level';
import { createRoom, Net, within, type NetEvent } from '../net';
import { makeRacer, Race } from '../race';
import { rivalGenes, rivalName, train } from '../solo';
import { EMOTES } from '../stage';
import { current, levelOf, logged, maxed, persist, save } from '../store';
import { CIRCUIT_THEME, EGGS, makeCircuit, makeWorld, TUNE_OF } from '../world';
import { framed } from './forms';
import { shareBeast, shareOrigin, syncShelf } from './share';
import { backdropRace, introOf } from './solo';
import { tutorial } from './tutorial';
import { create, evolve } from './workshop';

let net: Net | null = null;
const blank = () => ({ race: null as Race | null, info: null as RaceInfo | null, rows: null as ResultRow[] | null, close: 0, hold: 0, busy: false, paid: -1, /** Finishes the server has confirmed. */ acked: new Set<string>(), checked: false });
let mp = blank(), here = new Map<string, boolean>();
const lost = () => toast(tr('Le serveur ne répond pas. Réessaie dans un instant.', 'Can’t reach the server. Try again in a moment.'));
export function leaveRoom() { net?.close(); net = null; here = new Map(); told.clear(); offline(null); remember(''); clearTimeout(mp.hold); mp = blank(); stage.clock = null; stage.onTick = stage.onEvent = null; hold(false); if (location.search || location.pathname !== '/') address('/'); }
/** Phones throw pages away while you are in another app: this one then goes straight back to its room. */
const remember = (code: string) => { try { if (code) sessionStorage.setItem('room', code); else sessionStorage.removeItem('room'); } catch { /* private mode */ } };
export const pending = () => { try { return sessionStorage.getItem('room'); } catch { return null; } };
/** A page left open since an older version would race on other tracks than its friends: it reloads itself, from the lobby only. */
async function upToDate(code: string) {
  const mine = document.querySelector<HTMLScriptElement>('script[type=module][src*="/assets/"]')?.getAttribute('src'); if (!mine) return;
  try { const page = await (await fetch('/', { cache: 'no-store', signal: within(5000) })).text(); if (page.includes('/assets/') && !page.includes(mine) && net?.code === code && net.room?.phase === 'lobby' && sessionStorage.getItem('reloaded') !== mine) { sessionStorage.setItem('reloaded', mine); location.reload(); } } catch { /* no network, or private mode */ }
}
const playerName = (p: { name: string }) => p.name || tr('Anonyme', 'Anonymous');
const me = () => { const b = current()!; return { name: save.name, beast: b.name, genes: b.genes, pack: b.pack, trail: b.trail }; };

/** The creature that will race, and a way to send another one. */
function racer(again: () => void) {
  const b = current()!;
  return h('div', { class: 'row racer' }, h('button', { type: 'button', class: 'face', 'aria-label': tr('Changer de créature', 'Change creature'), onclick: () => choose(again) }, beastView(72, 72, () => b.pack, { pad: 3 })), h('div', { class: 'grow' }, h('b', null, b.name), h('p', { class: 'sm' }, tr(`niveau ${levelOf(b)}`, `level ${levelOf(b)}`))), save.beasts.length > 1 && btn(tr('Changer', 'Change'), () => choose(again), 's', { style: 'flex:none' }));
}
function choose(again: () => void) {
  if (save.beasts.length < 2) return;
  const shut = dialog(h('h2', null, tr('Qui court ?', 'Who’s racing?')), h('div', { class: 'homes' }, save.beasts.map((b) => h('button', { type: 'button', class: 'spot' + (b.id === save.cur ? ' on' : ''), onclick: () => { audio.fx.ui(); save.cur = b.id; persist(); shut(); again(); } }, beastView(88, 80, () => b.pack, { still: true, pad: 3 }), h('small', null, b.name)))), btn(tr('Fermer', 'Close'), () => shut(), 's'));
}

export function multi() {
  if (!current()) return create(multi);
  const code = h('input', { class: 'code', maxLength: 4, placeholder: 'CODE', 'aria-label': tr('Code du salon', 'Room code'), autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, oninput: () => { code.value = code.value.toUpperCase().replace(/[^A-Z]/g, ''); if (code.value.length === 4) code.blur(); } });
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Jouer avec des amis', 'Play with friends')), close(nav.home)),
    h('p', null, tr('De 2 à 8 joueurs, chacun sur son téléphone. Le podium de chaque course fait évoluer sa créature, et la dernière compte double.', '2–8 players, each on their own phone. Finish on the podium to evolve your creature. The final race is worth double points.')),
    h('div', { class: 'paper' }, nameInput(persist), racer(multi)),
    h('div', { class: 'paper' }, h('h3', null, tr('Créer un salon', 'Create a room')), btn(tr('Créer', 'Create'), async () => { try { join(await createRoom()); } catch { lost(); } }, 'go')),
    h('div', { class: 'paper' }, h('h3', null, tr('Rejoindre un salon', 'Join a room')), h('div', { class: 'row' }, code, btn('OK', () => { if (code.value.length === 4) join(code.value); else toast(tr('Le code fait 4 lettres', 'Enter a four-letter code')); }, 'pink')))));
}
/** Opened from a friend's link. */
export function invited(code: string) {
  const again = () => invited(code); if (!current()) return create(() => { backdropRace(); again(); });
  show(screen('solid', h('div', { class: 'center' }, h('h2', null, tr('On t’attend sur la ligne de départ', 'Your friends are at the starting line'))), h('div', { class: 'codebig' }, code),
    h('div', { class: 'paper' }, nameInput(persist), racer(again), !save.tuto && btn(tr('S’échauffer d’abord (30 s)', 'Warm up first (30 s)'), () => tutorial(() => { backdropRace(); again(); }), 's teal')), h('div', { class: 'grow' }), btn(tr('Rejoindre la course', 'Join the race'), () => join(code), 'go'), btn(tr('Accueil', 'Home'), nav.home, 's')));
}
export function join(code: string, racing = false) {
  leaveRoom(); hold(racing); address('/?r=' + code); audio.play(-1); show(screen('solid center', h('div', { class: 'mid' }, h('h2', null, tr('Connexion…', 'Connecting…')), btn(tr('Annuler', 'Cancel'), nav.home, 's'))));
  net = new Net(code, save.key, me, onNet);
}
function onNet(m: NetEvent) {
  const n = net; if (!n) return;
  switch (m.t) {
    case 'err': { const s = m.e === 'full' ? tr('Ce salon est complet', 'This room is full') : tr('Ce salon n’existe pas ou plus', 'This room is no longer available'); leaveRoom(); multi(); toast(s); break; }
    case 'down': offline(nav.home); break;
    case 'up': if (offline(null)) toast(tr('Te revoilà !', 'Welcome back!')); break;
    case 'taken': { const code = n.code; leaveRoom(); backdropRace(); show(screen('solid center', h('div', { class: 'mid' }, h('h2', null, tr('Tu joues dans un autre onglet', 'You’re playing in another tab')), h('p', null, tr('Chaque joueur n’a qu’une place dans le salon.', 'You can only join from one tab at a time.')), btn(tr('Reprendre ici', 'Continue here'), () => join(code), 'go'), btn(tr('Accueil', 'Home'), nav.home, 's')))); break; }
    case 'room': remember(m.room.code); onRoom(m.room); break;
    case 'race': race(m.race, m.back); break;
    case 's': if (mp.race) for (const r of m.r) mp.race.applyRow(r); break;
    case 'ev': mp.race?.applyEvent(m.e); break;
    case 'fin': { const r = mp.race?.racers.find((x) => x.id === m.id); if (r) { r.fin = m.time; r.dig = 1; } mp.acked.add(m.id); mp.close = m.close; break; }
    // Repeated after a cut: only news to a phone that was still racing.
    case 'res': if (m.again && !mp.race) break; if (mp.info && m.seed !== mp.info.seed) { mp.race = mp.info = null; } mp.rows = m.rows; results(); break;
  }
}
/** Says who vanished and who came back. A blink goes unmentioned. */
function presence(room: RoomInfo) {
  const n = net!, was = here; here = new Map(room.players.map((p) => [p.id, p.online])); if (room.phase === 'lobby') return;
  for (const p of room.players) if (p.id !== n.you && was.has(p.id) && was.get(p.id) !== p.online) setTimeout(() => { if (net !== n || here.get(p.id) !== p.online || told.get(p.id) === p.online || (p.online && !told.has(p.id))) return; told.set(p.id, p.online); toast(p.online ? tr(`${playerName(p)} est de retour !`, `${playerName(p)} is back!`) : tr(`${playerName(p)} n’est plus là`, `${playerName(p)} disconnected`)); }, p.online ? 0 : 1500);
}
const told = new Map<string, boolean>();
function onRoom(room: RoomInfo) {
  presence(room);
  if (room.phase === 'lobby') { mp.race = null; mp.rows = null; mp.paid = -1; if (!mp.checked) { mp.checked = true; void upToDate(room.code); } lobby(room); }
  else if ((room.phase === 'pause' || room.phase === 'end') && !mp.race && !mp.hold && !mp.busy) after(room);
  if (room.phase === 'race') mp.race?.lead(net!.host, mp.acked);
}
const link = (code: string) => `${shareOrigin()}/?r=${code}&lang=${getLang()}`;
function qr(code: string) { const q = qrcode(0, 'M'); q.addData(link(code)); q.make(); return h('img', { class: 'qr', src: q.createDataURL(4, 8), alt: tr('QR code du salon', 'Room QR code') }); }
const row = (p: PlayerInfo, right: string) => h('div', { class: `player ${p.online ? '' : 'off'} ${p.id === net?.you ? 'me' : ''}` }, beastView(52, 52, () => p.pack, { still: true, pad: 2 }), h('span', null, playerName(p), h('br', null), h('small', { class: 'dim' }, `${tr('niv.', 'lv.')} ${levelOfPack(p.pack)}, ${p.beast}`)), h('em', null, right));

function lobby(room: RoomInfo) {
  if (stage.mode === 'race') backdropRace(); hold(false); audio.play(-1); void keepAwake(true); const n = net!;
  const host = n.host, mine = room.players.find((p) => p.id === n.you), others = room.players.filter((p) => p.id !== room.host && p.online), ready = others.filter((p) => p.ready).length;
  const opts = (o: { races?: number; bots?: boolean; tour?: boolean }) => n.send({ t: 'opts', races: room.races, bots: room.bots, tour: !!room.tour, ...o });
  const invite = async () => { const d = { title: 'Sperm Racer', text: tr('Rejoins ma course de spermatozoïdes !', 'Race me in Sperm Racer!'), url: link(room.code) }; try { if (navigator.share) { await navigator.share(d); return; } await navigator.clipboard.writeText(d.url); toast(tr('Lien copié', 'Link copied')); } catch (e) { if ((e as Error).name !== 'AbortError') toast(d.url); } };
  show(screen('solid', h('div', { class: 'row between' }, h('h2', { class: 'grow' }, tr('Salon', 'Room')), close(nav.home)),
    h('div', { class: 'paper' }, h('div', { class: 'row between' }, h('div', { class: 'grow room-code' }, h('p', { class: 'sm center' }, tr('Code à donner', 'Share this code')), h('div', { class: 'codebig' }, room.code)), qr(room.code)), btn(tr('Inviter des amis', 'Invite friends'), () => void invite(), 's teal')),
    h('div', { class: 'players' }, room.players.map((p) => row(p, !p.online ? tr('pas là', 'away') : p.id === room.host ? tr('Hôte', 'Host') : p.ready ? tr('Prêt', 'Ready') : '…'))), save.beasts.length > 1 && btn(tr('Changer de créature', 'Change creature'), () => choose(() => n.send({ t: 'me', ...me() })), 's'), h('div', { class: 'grow' }),
    host ? [h('div', { class: 'tabs' }, [false, true].map((k) => btn(k ? tr('Les circuits', 'Circuits') : tr('Au hasard', 'Random'), () => opts({ tour: k }), !!room.tour === k ? 'pink' : '', { 'aria-pressed': String(!!room.tour === k) }))),
      h('div', { class: 'row' }, [1, 3, 5].map((k) => btn(tr(`${k} course${k > 1 ? 's' : ''}`, `${k} race${k > 1 ? 's' : ''}`), () => opts({ races: k }), 's' + (room.races === k ? ' pink' : '')))),
      h('button', { type: 'button', class: 'sw' + (room.bots ? ' on' : ''), 'aria-pressed': String(room.bots), onclick: () => opts({ bots: !room.bots }) }, tr('Compléter avec des bots', 'Fill empty spots with bots'), h('i', null, room.bots ? tr('oui', 'on') : tr('non', 'off'))),
      btn([tr('Lancer la course', 'Start the race'), others.length > 0 && h('small', null, tr(`${ready} sur ${others.length} en position`, `${ready} of ${others.length} ready`))], () => n.send({ t: 'start' }), 'go')]
      : btn(mine?.ready ? tr('On attend l’hôte…', 'Waiting for the host…') : tr('En position !', 'I’m ready!'), () => n.send({ t: 'ready', v: !mine?.ready }), mine?.ready ? 'teal' : 'go')));
}

// ------------------------------------------------------------------ between two races
/** Results have been read: whoever reached the podium goes to the workshop, the others cheer. */
function after(room: RoomInfo) {
  const n = net!, b = current()!, end = room.phase === 'end';
  if (end && !b.todo.length) return podium(room);
  if (b.todo.length && !mp.busy) { mp.busy = true; const back = () => { mp.busy = false; if (!net) return; n.send({ t: 'me', ...me() }); if (n.room!.phase === 'end') podium(n.room!); else { n.send({ t: 'ready', v: true }); waiting(n.room!); } }; return evolve(back, back); }
  const mine = room.players.find((p) => p.id === n.you); if (mine && !mine.ready) n.send({ t: 'ready', v: true }); waiting(room);
}
function waiting(room: RoomInfo) {
  const n = net!, left = h('span', { class: 'coin' }), tick = () => { if (left.dataset.on && !left.isConnected) return clearInterval(iv); left.dataset.on = '1'; left.textContent = Math.max(0, Math.ceil((room.until - n.now()) / 1000)) + ' s'; }, iv = setInterval(tick, 400);
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Ça mute à côté…', 'Someone’s mutating…')), left), h('p', null, tr(`Course ${room.index + 2} sur ${room.races} dès que tout le monde est là.`, `Race ${room.index + 2} of ${room.races} starts when everyone’s back.`)), h('div', { class: 'players' }, [...room.players].sort((a, b) => b.points - a.points).map((p) => row(p, !p.online ? tr('pas là', 'away') : p.ready ? tr(`${p.points} pts`, `${p.points} ${p.points === 1 ? 'pt' : 'pts'}`) : tr('atelier…', 'workshop…')))), h('div', { class: 'grow' }), btn(tr('Quitter le salon', 'Leave the room'), nav.home, 's'))); tick();
}

// ------------------------------------------------------------------ race
function race(info: RaceInfo, back?: Back) {
  if (back && mp.race && mp.info?.seed === info.seed) { // same race, new line: our swimming went on meanwhile
    mp.acked = new Set(Object.keys(back.fins)); mp.close = back.close; mp.race.catchUp(back, false); mp.race.lead(net!.host, mp.acked); return;
  }
  const n = net!, room = n.room!, paid = mp.paid; clearTimeout(mp.hold); mp = { ...blank(), info, paid };
  if (!info.racers.includes(n.you)) { // too late for this one
    const b = current()!; show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Course en cours', 'Race in progress')), close(nav.home)), h('p', null, info.index + 1 < info.of ? tr(`${b.name} entre en piste à la prochaine.`, `${b.name} will join the next race.`) : tr('C’est la dernière de la coupe. Reste pour la revanche !', 'It’s the final race of the cup. Stick around for a rematch!')),
      framed(Math.min(ui.clientWidth - 36, 420), Math.min(230, ui.clientHeight * 0.28), () => b.pack, () => b.genes), h('div', { class: 'players' }, room.players.filter((p) => info.racers.includes(p.id)).map((p) => row(p, tr('en piste', 'racing')))), h('div', { class: 'grow' }), btn(tr('Quitter le salon', 'Leave the room'), nav.home, 's'))); return; }
  const world = info.theme >= CIRCUIT_THEME ? makeCircuit(info.theme - CIRCUIT_THEME, info.seed, info.egg) : makeWorld({ seed: info.seed, theme: info.theme, diff: info.hard * 0.85, gold: info.egg, egg: EGGS[info.boss ?? -1], gentle: info.index === 0 }), r = mulberry(info.seed);
  audio.unlock(); void keepAwake(true); audio.play(TUNE_OF[world.theme]);
  const players = info.racers.map((id) => { const p = room.players.find((x) => x.id === id); return makeRacer(id, id === n.you ? 'me' : 'net', p ? playerName(p) : '?', { pack: p?.pack ?? 'AQALAAEA', trail: p?.trail ?? 0 }, unpackGenome(p?.genes ?? '')); });
  const bots = info.bots.map((b, i) => { const x = train(makeRacer(b.id, 'bot', rivalName(b.name), { pack: rivalPack(b.name, b.level), trail: 0 }, rivalGenes(r, b.level)), b.kind, info.hard, strength(i, info.bots.length), r); if (!n.host) x.kind = 'net'; return x; });
  const it = new Race({ level: new Level(world), racers: [...players, ...bots], multi: true, emit: stage.handle, send: (e: GameEvent) => n.send({ t: 'ev', e }) });
  const now = () => (n.now() - info.startAt) / 1000; it.t = now(); if (back) { it.catchUp(back, true); mp.close = back.close; mp.acked = new Set(Object.keys(back.fins)); } stage.begin(it); stage.podium = podiumOf(it.racers.length); if (it.stunts) it.stunts.had = save.coins[world.circuit!]; stage.clock = now; mp.race = it; const self = it.me, sent = new Map<string, number>(); let acc = 0;
  if (it.t > 1) it.started = true;
  const em = h('div', { class: 'emotes' }), intro = introOf(tr(`Course ${info.index + 1} / ${info.of}`, `Race ${info.index + 1} / ${info.of}`) + (info.of > 1 && info.index === info.of - 1 ? tr(' (points doublés)', ' (double points)') : ''), world);
  show(em); if (it.t < -2) ui.append(intro);
  stage.onTick = (_, dt) => {
    if (intro.isConnected && it.t > -0.25) intro.remove();
    for (const x of it.racers) if (x.kind !== 'net' && x.fin !== null && !mp.acked.has(x.id) && it.t - (sent.get(x.id) ?? -9) > 1) { sent.set(x.id, it.t); n.send({ t: 'fin', id: x.id, time: x.fin }); }
    if ((acc += dt) > 0.07 && it.t > -1) { acc = 0; const rows: StateRow[] = it.racers.filter((x) => x.kind !== 'net').map((x) => it.row(x)); n.send({ t: 's', r: rows }); }
    if (self.fin !== null) { stage.banner = it.t - self.fin < 2.4 ? tr(`${ordinal(self.rank)} !`, `${ordinal(self.rank)}!`) : ''; if (!em.childElementCount) em.append(...EMOTES.map((x, i) => btn(x, () => { stage.bubble(self, i); n.send({ t: 'ev', e: { k: 'emote', from: self.id, a: i } }); }, 'round s'))); if (it.t - self.fin > 2.8) audio.play(TUNE_OF[world.theme]); if (it.t - self.fin > 2.4) stage.spectate(it.order.find((x) => x.fin === null && !x.bot) ?? null); }
    if (mp.close && self.fin === null) { const s = Math.ceil((mp.close - n.now()) / 1000); if (s <= 10 && s > 0) stage.say(tr(`Fin de la course dans ${s} s`, `Race ends in ${s} s`), true); }
  };
}
function results() {
  const n = net!, rows = mp.rows!, room = n.room!, info = mp.info; stage.onTick = stage.onEvent = null; stage.clock = null; stage.banner = ''; const it = mp.race; mp.race = null; const mine = rows.findIndex((r) => r.id === n.you) + 1, last = !!info && info.index === info.of - 1 && info.of > 1;
  // One podium, one evolution: for the real creature, here as in solo.
  if (it && info && mine && mp.paid !== info.seed) {
    mp.paid = info.seed; const b = current()!, won = rows[mine - 1].time !== null && mine <= podiumOf(rows.length); b.races++; logged(b, it, stage.topSpeed); syncShelf(); save.nuc += Math.round(it.me.nuc) + it.me.babies * 3; if (it.stunts) save.coins[it.level.world.circuit!] |= it.stunts.coins;
    if (won) { b.wins++; if (mine === 1) b.firsts++; if (!maxed(b)) b.todo.push({ cat: prizes(unpackBody(b.pack), mulberry(info.seed + b.wins), 1)[0], stars: 2, seed: info.seed + b.wins, first: mine === 1, gift: it.gotGene, egg: info.egg }); if (!save.homes.includes(info.theme)) save.homes.push(info.theme); } persist();
  }
  backdropRace(); hold(true); /* until the end of the cup */ audio.play(-1); clearTimeout(mp.hold); const go = () => { clearTimeout(mp.hold); mp.hold = 0; if (net && net.room && net.room.phase !== 'race' && net.room.phase !== 'lobby') after(net.room); }; mp.hold = window.setTimeout(go, 9000);
  const won = !!it && !!current()!.todo.length && mine > 0 && mine <= podiumOf(rows.length);
  show(screen('veil', h('div', { class: 'center' }, h('div', { class: 'big pop', style: 'color:#ffc93c' }, mine ? ordinal(mine) : tr('Arrivée', 'Finish')), won && h('h3', { style: 'color:#fff3df' }, tr(`${current()!.name} va évoluer`, `${current()!.name} is about to evolve`))), h('div', { class: 'players' }, rows.map((r, i) => { const p = room.players.find((x) => x.id === r.id), b = info?.bots.find((x) => x.id === r.id), pack = p?.pack ?? (b ? rivalPack(b.name, b.level) : 'AQALAAEA'); return h('div', { class: `player ${r.id === n.you ? 'me' : ''}` }, h('em', null, i + 1), beastView(44, 44, () => pack, { still: true, pad: 2 }), h('span', null, r.bot ? rivalName(r.name) : playerName(r)), h('small', null, r.time === null ? (r.bot ? '' : tr('abandon', 'DNF')) : r.time.toFixed(1) + ' s'), h('em', null, r.bot ? '' : '+' + r.points * (last ? 2 : 1))); })), h('div', { class: 'grow' }), btn(tr('Continuer', 'Continue'), go, 'go')));
}
function podium(room: RoomInfo) {
  hold(false); const n = net!, list = [...room.players].sort((a, b) => b.points - a.points), w = list[0], key = `${room.code}${room.players.map((p) => p.wins).join()}`, first = document.querySelector('[data-podium]')?.getAttribute('data-podium') !== key; if (first) party(90);
  const root = screen('night', h('div', { class: 'center' }, h('span', { class: 'tag y' }, tr('La coupe est à', 'The cup goes to')), h('h2', null, playerName(w))), framed(Math.min(ui.clientWidth - 36, 420), Math.min(270, ui.clientHeight * 0.32), () => w.pack, () => w.genes, 12), h('p', { class: 'center' }, h('b', null, w.beast), h('br', null), h('small', { class: 'latin' }, species(unpackBody(w.pack)))),
    h('div', { class: 'players' }, list.map((p) => row(p, tr(`${p.points} pts`, `${p.points} ${p.points === 1 ? 'pt' : 'pts'}`)))), h('div', { class: 'grow' }),
    h('div', { class: 'row' }, btn(tr('Partager ma créature', 'Share my creature'), () => shareBeast(current()!), 's teal'), btn(tr('Quitter', 'Leave'), nav.home, 's')), n.host ? btn(tr('Revanche', 'Rematch'), () => n.send({ t: 'again' }), 'go') : h('p', { class: 'center sm' }, tr('L’hôte peut lancer une revanche.', 'The host can start a rematch.')));
  root.setAttribute('data-podium', key); show(root);
}
