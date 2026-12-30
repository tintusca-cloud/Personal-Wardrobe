import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { createStore } from '../lib/store';
import { cx } from '../lib/util';
import { useT } from '../lib/i18n';

// ---- Toasts ----------------------------------------------------------------------------------
const toasts = createStore<{ msg?: string; n: number }>({ n: 0 });
export const toast = (msg: string) => { const n = toasts.get().n + 1; toasts.set({ msg, n }); setTimeout(() => toasts.get().n === n && toasts.set({ msg: undefined }), 2600); };
export function Toaster() {
  const msg = toasts.use((s) => s.msg);
  if (!msg) return null;
  return <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[90] bg-ink text-paper text-[13px] px-4 py-2.5 fade-in max-w-[88%] text-center">{msg}</div>;
}

// ---- Confirm dialog (promise based) ----------------------------------------------------------
interface Ask { title: string; body?: string; ok: string; danger?: boolean; resolve: (v: boolean) => void }
const asks = createStore<{ ask?: Ask }>({});
export const confirmDialog = (title: string, body: string | undefined, ok: string, danger = true) =>
  new Promise<boolean>((resolve) => asks.set({ ask: { title, body, ok, danger, resolve } }));
export function ConfirmHost() {
  const a = asks.use((s) => s.ask); const t = useT();
  if (!a) return null;
  const done = (v: boolean) => { a.resolve(v); asks.set({ ask: undefined }); };
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-8">
      <div className="absolute inset-0 bg-ink/40 fade-in" onClick={() => done(false)} />
      <div role="alertdialog" className="relative bg-paper w-full max-w-sm p-6 fade-in">
        <h3 className="font-serif text-2xl leading-tight">{a.title}</h3>
        {a.body && <p className="text-[14px] text-mute mt-2 whitespace-pre-line">{a.body}</p>}
        <div className="flex gap-3 mt-6">
          <button onClick={() => done(false)} className="flex-1 h-11 border border-line text-[14px]">{t('Cancel')}</button>
          <button onClick={() => done(true)} className={cx('flex-1 h-11 text-[14px] text-paper', a.danger ? 'bg-danger' : 'bg-ink')}>{a.ok}</button>
        </div>
      </div>
    </div>
  );
}

// ---- Bottom sheet ----------------------------------------------------------------------------
export function Sheet({ open, onClose, title, children, tall, footer }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; tall?: boolean; footer?: ReactNode }) {
  const t = useT();
  useEffect(() => { if (open) { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; } }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-ink/30 fade-in" onClick={onClose} />
      <div className={cx('absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-paper flex flex-col', tall ? 'h-[88%]' : 'max-h-[85%]')} style={{ animation: 'up .3s cubic-bezier(.2,.8,.2,1)' }}>
        <div className="flex items-center justify-between px-5 h-14 shrink-0 border-b border-line">
          <h3 className="font-serif text-2xl">{title}</h3>
          <button onClick={onClose} aria-label={t('Close')} className="p-2 -mr-2"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">{children}</div>
        {footer && <div className="px-5 pt-3 border-t border-line shrink-0" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>{footer}</div>}
      </div>
    </div>
  );
}

// ---- Small controls --------------------------------------------------------------------------
export function Chip({ on, children, onClick, className }: { on?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return <button type="button" onClick={onClick} className={cx('px-3.5 h-9 text-[13px] border shrink-0', on ? 'bg-ink text-paper border-ink' : 'border-line bg-paper', className)}>{children}</button>;
}
export const Btn = ({ children, onClick, kind = 'solid', disabled, className, type = 'button' }: { children: ReactNode; onClick?: () => void; kind?: 'solid' | 'line' | 'danger'; disabled?: boolean; className?: string; type?: 'button' | 'submit' }) => (
  <button type={type} disabled={disabled} onClick={onClick} className={cx('h-12 px-5 text-[13.5px] tracking-wide flex items-center justify-center gap-2 disabled:opacity-40',
    kind === 'solid' && 'bg-ink text-paper', kind === 'line' && 'border border-ink', kind === 'danger' && 'border border-danger text-danger', className)}>{children}</button>
);
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block mb-5"><span className="eyebrow block mb-1.5">{label}</span>{children}{hint && <span className="text-[11.5px] text-mute block mt-1">{hint}</span>}</label>;
}
export const inputCls = 'w-full h-11 px-3 bg-card outline-none text-[16px] placeholder:text-soft'; // 16px avoids iOS zoom on focus
export function Header({ title, back, right }: { title: string; back?: () => void; right?: ReactNode }) {
  const t = useT();
  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur pt-safe border-b border-line">
      <div className="h-14 flex items-center px-3 gap-1">
        {back && <button onClick={back} aria-label={t('Back')} className="p-2"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M15 5l-7 7 7 7" /></svg></button>}
        <h1 className="font-serif text-2xl flex-1 truncate pl-1">{title}</h1>{right}
      </div>
    </header>
  );
}
export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="px-8 pt-20 text-center fade-in"><div className="font-serif text-3xl mb-2">{title}</div><p className="text-mute text-[14px] mb-6">{body}</p>{action}</div>;
}
export function useDebounced<T>(v: T, ms = 200) { const [x, setX] = useState(v); useEffect(() => { const t = setTimeout(() => setX(v), ms); return () => clearTimeout(t); }, [v, ms]); return x; }
