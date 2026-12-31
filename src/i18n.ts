export type Lang = 'fr' | 'en';
let lang: Lang = (globalThis.navigator?.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  const turn = document.querySelector('#turn p');
  if (turn) turn.textContent = tr('Tourne ton téléphone', 'Turn your phone upright');
  // Keep the preview in sync even when a visitor speaks a different language from the sender.
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[data-fr]')) {
    meta.dataset.en ??= meta.content;
    meta.content = meta.dataset[l]!;
    if (meta.getAttribute('property') === 'og:title') document.title = meta.content;
  }
}
/** Both languages live side by side at the point of use. */
export const tr = (fr: string, en: string) => (lang === 'fr' ? fr : en);
export type Bi = readonly [string, string];
export const bi = (b: Bi) => (lang === 'fr' ? b[0] : b[1]);
export const percent = (n: number) => tr(`${n} %`, `${n}%`);
export function ordinal(n: number) {
  if (lang === 'fr') return n === 1 ? '1er' : `${n}e`;
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

/** "de Gustave" but "d’Hector", as French ears expect. */
export const de = (n: string) => (/^[aeiouyhàâäéèêëîïôöûü]/i.test(n) ? 'd’' : 'de ') + n;
