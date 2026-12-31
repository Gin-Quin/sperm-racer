// Showing creatures to the world: pictures, and a public showcase with its own address.
import { MAX_EXHIBITS, unpackBody, type Body, type Exhibit } from '../../shared/beast';
import { unpackGenome } from '../../shared/genes';
import type { ShelfPut } from '../../shared/protocol';
import { dialog, toast } from '../app';
import { drawBody } from '../beast/draw';
import type { Form } from '../beast/forms';
import { drawSperm } from '../beast/sperm';
import { castShadow, frameOf, type FrameOpts } from '../beast/view';
import { species, title } from '../beast/words';
import { btn, h } from '../dom';
import { habitat } from '../draw/habitat';
import { INK, type C2 } from '../draw/ink';
import { de, getLang, tr } from '../i18n';
import { persist, save, type Beast } from '../store';

const W = 1080, H = 1350, SITE = 'sperm.run';
export const shareOrigin = () => location.hostname === 'sperm-racer.loukoum.digital' ? `https://${SITE}` : location.origin;
const sheet = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return [cv, cv.getContext('2d')!] as const; };
function write(x: C2, t: string, y: number, z: number, fill: string, font = 'Shrikhand', wide = 960) { x.textAlign = 'center'; x.font = `${z}px ${font}`; const w = x.measureText(t).width; if (w > wide) { z *= wide / w; x.font = `${z}px ${font}`; } x.lineJoin = 'round'; x.lineWidth = z * 0.24; x.strokeStyle = INK; x.strokeText(t, W / 2, y); x.fillStyle = fill; x.fillText(t, W / 2, y); }
function plaque(x: C2, y: number) { x.fillStyle = INK; x.beginPath(); x.roundRect(-30, y, W + 60, H, 60); x.fill(); x.fillStyle = '#fff3df'; x.beginPath(); x.roundRect(-30, y + 12, W + 60, H, 56); x.fill(); }
const BODY = '700 36px "Grandstander Variable"';
function line(x: C2, t: string, y: number, z = 38, col = INK) { x.font = BODY.replace('36', String(z)); const w = x.measureText(t).width; if (w > 960) x.font = BODY.replace('36', String((z * 960) / w)); x.textAlign = 'center'; x.fillStyle = col; x.fillText(t, W / 2, y); }

type Sitter = { pack: string; genes?: string };
/** Stands somebody in a w x h box, under the form chosen. */
function pose(x: C2, body: Body, b: Sitter, form: Form, w: number, h: number, o: FrameOpts, t = 1.3, boil = 0) {
  const genome = unpackGenome(b.genes ?? ''), f = frameOf(body, w, h, { ...o, form, genome }); castShadow(x, f, form); x.save(); x.translate(f.x, f.y); x.scale(f.s, f.s);
  if (form === 'sperm') drawSperm(x, body, genome, { t, boil }); else drawBody(x, body, form, { t, boil }); x.restore();
}
/** A creature or its sperm in its habitat, with its nameplate. */
export function portrait(b: Sitter & { name: string }, form: Form = 'creature'): HTMLCanvasElement {
  const [cv, x] = sheet(), body = unpackBody(b.pack), n = body.layers.length, floor = 880; habitat(x, W, 1080, body.home, floor);
  pose(x, body, b, form, W, 1010, { pad: 46, floor });
  plaque(x, 1010); write(x, b.name, 1130, 96, '#ffc93c'); line(x, species(body), 1190, 40, '#a3264f'); line(x, tr(`Niveau ${n} · ${title(n)}`, `Level ${n} · ${title(n)}`), 1246, 38); line(x, SITE, 1312, 32, '#7a6a9a'); return cv;
}
/** Everybody together, the tall ones at the back. */
export function family(owner: string, list: Sitter[], form: Form = 'creature'): HTMLCanvasElement {
  const [cv, x] = sheet(), all = list.slice(0, 30).map((b) => ({ ...b, body: unpackBody(b.pack) })).sort((a, b) => b.body.layers.length - a.body.layers.length), n = all.length;
  // As many rows as it takes for everybody to look as big as possible.
  let rows = 1, w = 0; for (let r = 1; r <= Math.min(6, n || 1); r++) { const fit = Math.min(1040 / (0.74 * (Math.ceil(n / r) - 1) + 1), 1030 / (1 + (r - 1) * 0.68) / 1.2); if (fit > w + 8) { w = fit; rows = r; } }
  const per = Math.ceil(n / rows), hh = w * 1.2, cell = w * 0.74, front = rows === 1 ? 1030 : 1096, line0 = front - (rows - 1) * hh * 0.68; habitat(x, W, 1190, all[0]?.body.home ?? 0, Math.max(300, line0 - 60));
  for (let r = 0; r < rows; r++) all.slice(r * per, (r + 1) * per).forEach((b, k, row) => {
    x.save(); x.translate(W / 2 + (k - (row.length - 1) / 2) * cell - w / 2 + (r % 2 ? 12 : -12), line0 + r * hh * 0.68 - hh * 0.92); pose(x, b.body, b, form, w, hh, { pad: 6, floor: hh * 0.92 }, 1.3 + k, k % 3); x.restore();
  });
  plaque(x, 1140); write(x, tr(`La famille ${de(owner)}`, `${owner}’s family`), 1244, 84, '#ffc93c'); const lv = all.reduce((a, b) => a + b.body.layers.length, 0); line(x, tr(`${n} créature${n > 1 ? 's' : ''}, ${lv} évolution${lv > 1 ? 's' : ''} · ${SITE}`, `${n} creature${n === 1 ? '' : 's'}, ${lv} evolution${lv === 1 ? '' : 's'} · ${SITE}`), 1310, 32, '#7a6a9a'); return cv;
}

async function sendPicture(cv: HTMLCanvasElement, name: string, text: string) {
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); if (!blob) return;
  const file = new File([blob], `${name.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'creature'}.png`, { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(tr('Image enregistrée', 'Picture saved'));
}
async function sendLink(url: string, text: string) {
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Sperm Racer', text, url }); return; } await navigator.clipboard.writeText(url); toast(tr('Lien copié', 'Link copied')); }
  catch (e) { if ((e as Error).name === 'AbortError') return; const box = dialog(h('h3', null, tr('Voici le lien', 'Here’s your link')), h('input', { value: url, readOnly: true, onfocus: (e: Event) => (e.target as HTMLInputElement).select() }), btn('OK', () => box(), 'go')); }
}

// ------------------------------------------------------------------ public showcase
const exhibit = (b: Beast): Exhibit => ({ id: b.id, name: b.name, born: b.born, wins: b.wins, firsts: b.firsts, pack: b.pack, genes: b.genes, fast: b.fast, life: b.life });
export const ownerName = () => save.name || tr('quelqu’un', 'Someone');
/** Sends the whole collection. Only ever called once the player has asked for a link. */
export async function publish(): Promise<string> {
  const put: ShelfPut = { key: save.key, name: save.name, beasts: save.beasts.slice(0, MAX_EXHIBITS).map(exhibit) };
  const send = () => fetch('/api/shelf', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(put) }); let r = await send();
  if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 2700)); r = await send(); } if (!r.ok) throw new Error(`shelf ${r.status}`);
  const { id } = (await r.json()) as { id: string }; if (save.shelf !== id) { save.shelf = id; persist(); } return id;
}
let timer = 0;
/** A published showcase follows its creatures. */
export function syncShelf() { if (!save.shelf) return; clearTimeout(timer); timer = window.setTimeout(() => { void publish().catch(() => { /* next time */ }); }, 3500); }
export async function withdraw() { clearTimeout(timer); const r = await fetch('/api/shelf', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: save.key }) }); if (!r.ok) throw new Error('shelf'); save.shelf = ''; persist(); }

async function link(text: string, beast?: string) {
  clearTimeout(timer);
  try { const id = await publish(); await sendLink(`${shareOrigin()}/v/${id}${beast ? '/' + beast : ''}?lang=${getLang()}`, text); } catch { toast(tr('Le serveur ne répond pas. Réessaie dans un instant.', 'Can’t reach the server. Try again in a moment.')); }
}
const note = () => h('p', { class: 'sm dim' }, save.shelf ? tr('Ta vitrine est en ligne et se met à jour toute seule.', 'Your showcase is live and updates automatically.') : tr('Le lien montre ta vitrine à qui le reçoit. Tu peux la refermer quand tu veux.', 'Anyone with the link can see your showcase. You can stop sharing at any time.'));
/** The picture shows the form that was on the screen. */
export function shareBeast(b: Beast, form: Form = 'creature') {
  const n = b.pack.length / 8 - 1, text = tr(`Voici ${b.name}, niveau ${n}. Fais mieux !`, `Meet ${b.name}, level ${n}. Beat that!`);
  const shut = dialog(h('h2', null, tr(`Partager ${b.name}`, `Share ${b.name}`)), btn(tr('Envoyer une image', 'Send a picture'), () => { shut(); void sendPicture(portrait(b, form), b.name, text); }, 'go'), btn(tr('Envoyer un lien', 'Send a link'), () => { shut(); void link(text, b.id); }, 'teal'), note(), btn(tr('Annuler', 'Cancel'), () => shut(), 's'));
}
export function shareShelf(again: () => void, form: Form) {
  const text = tr('Viens voir mes créatures !', 'Come and see my creatures!');
  const shut = dialog(h('h2', null, tr('Partager la vitrine', 'Share showcase')), btn(tr('Envoyer un lien', 'Send a link'), () => { shut(); void link(text).then(again); }, 'go'), btn(tr('Photo de famille', 'Family photo'), () => { shut(); void sendPicture(family(ownerName(), save.beasts, form), tr('famille', 'family'), text); }, 'teal'), note(),
    save.shelf && btn(tr('Refermer la vitrine', 'Stop sharing'), () => { shut(); void withdraw().then(() => { toast(tr('Vitrine refermée : le lien ne mène plus nulle part', 'Sharing stopped. The link no longer works.')); again(); }, () => toast(tr('Le serveur ne répond pas. Réessaie dans un instant.', 'Can’t reach the server. Try again in a moment.'))); }, 's'), btn(tr('Annuler', 'Cancel'), () => shut(), 's'));
}
