// Plain elements shared by the installation screen and the game. No audio or rendering loop here.
export type Kid = Node | string | number | null | undefined | false | Kid[];
export type Props = { class?: string; onclick?: (e: MouseEvent) => void; [k: string]: unknown };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false || v === null) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && k !== 'list' && !k.startsWith('data') && !k.startsWith('aria')) (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  const put = (k: Kid) => { if (Array.isArray(k)) k.forEach(put); else if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k)); };
  kids.forEach(put); return e;
}

export const logo = () => h('h1', { class: 'logo' }, h('span', { 'data-t': 'Sperm' }, 'Sperm'), h('span', { 'data-t': 'Racer' }, 'Racer'));
