// Colour maths: OKLCH keeps lightness steady while hues turn.
export type Rgb = [number, number, number];
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export function toLch(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16), r = lin((n >> 16) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
export function toHex([L, C, h]: Rgb): string {
  for (let c = C; ; c -= 0.008) { // stay inside the screen's gamut by giving up some saturation
    const A = Math.max(0, c) * Math.cos(h), B = Math.max(0, c) * Math.sin(h), l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const q = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c <= 0 || q.every((v) => v > -0.004 && v < 1.004)) return '#' + q.map((v) => Math.round(gam(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
/** Turns a colour around the wheel while keeping its lightness, so contrasts survive. */
export function turnHue(hex: string, deg: number): string { const c = toLch(hex); c[2] += (deg * Math.PI) / 180; return toHex(c); }

