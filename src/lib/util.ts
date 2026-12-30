import { currentLang, locale } from './i18n';
export const uid = (): string =>
  (globalThis.crypto?.randomUUID?.() ?? 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

export const normKey = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
export const tidy = (s: string) => s.trim().replace(/\s+/g, ' ');
export const titleCase = (s: string) => tidy(s).replace(/\w\S*/g, (w) => (w === w.toUpperCase() && w.length <= 3 ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()));

export const fmtDate = (t?: number) => (t ? new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtBytes = (n: number) => (n > 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export { plural } from './i18n';

export function listJoin(a: string[]) {
  if (a.length <= 1) return a.join('');
  return a.slice(0, -1).join(', ') + (currentLang() === 'it' ? ' e ' : ' and ') + a[a.length - 1];
}

export function fmtRange(a?: string, b?: string) {
  if (!a && !b) return '';
  const f = (s: string, y: boolean) => new Date(s + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) });
  if (a && b) return `${f(a, false)} – ${f(b, true)}`;
  return f((a ?? b)!, true);
}
