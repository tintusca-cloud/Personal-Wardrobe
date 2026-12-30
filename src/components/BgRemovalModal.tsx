import { useEffect, useRef, useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { bgReady, removeBg, MODEL_MB, type BgProgress, type BgQuality } from '../lib/bgremoval';
import { processImage, retainUrl, releaseUrl, type Processed } from '../lib/image';
import { Btn, Chip } from './ui';
import { useT } from '../lib/i18n';

/** Full-screen preview: runs background removal, lets you compare with the original, retry (other quality) or keep the original. */
export default function BgRemovalModal({ source, title, onKeepOriginal, onUseCutout }: { source: Blob; title?: string; onKeepOriginal: () => void; onUseCutout: (p: Processed) => void }) {
  const t = useT();
  const [quality, setQuality] = useState<BgQuality>('fast');
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [prog, setProg] = useState<BgProgress>({ stage: 'process', pct: 0 });
  const [result, setResult] = useState<Processed>(); const [view, setView] = useState<'cutout' | 'original'>('cutout');
  const [urls, setUrls] = useState<{ orig?: string; cut?: string }>({}); const [err, setErr] = useState('');
  const run = useRef(0);

  const start = async (q: BgQuality) => {
    const id = ++run.current; setQuality(q); setState('working'); setProg({ stage: bgReady(q) ? 'process' : 'download', pct: 0 }); setResult(undefined); setView('cutout');
    try {
      const png = await removeBg(source, q, (p) => id === run.current && setProg(p));
      const p = await processImage(png);
      if (id === run.current) { setResult(p); setState('done'); }
    } catch (e) { if (id === run.current) { setErr((e as Error).message || String(e)); setState('error'); } }
  };
  useEffect(() => { start('fast'); return () => { run.current++; }; /* eslint-disable-next-line */ }, []);

  useEffect(() => { const k = 'bgo:' + source.size + ':' + Math.random(); setUrls((u) => ({ ...u, orig: retainUrl(k, source) })); return () => releaseUrl(k); }, [source]);
  useEffect(() => { if (!result) { setUrls((u) => ({ ...u, cut: undefined })); return; } const k = 'bgc:' + result.full.size + ':' + Math.random(); setUrls((u) => ({ ...u, cut: retainUrl(k, result.thumb) })); return () => releaseUrl(k); }, [result]);

  const other: BgQuality = quality === 'fast' ? 'high' : 'fast';
  const shown = view === 'cutout' && urls.cut ? urls.cut : urls.orig;
  return (
    <div className="fixed inset-0 z-[90] bg-paper flex flex-col pt-safe">
      <div className="h-14 flex items-center justify-center border-b border-line gap-2"><Wand2 size={18} /><span className="font-serif text-2xl">{title ?? t('Remove background')}</span></div>
      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden relative">
        <div className={`w-full max-w-sm aspect-[3/4] flex items-center justify-center ${view === 'cutout' && state === 'done' ? 'bg-card' : 'bg-[conic-gradient(#e9e5dc_25%,#f6f3ee_0_50%,#e9e5dc_0_75%,#f6f3ee_0)] bg-[length:16px_16px]'}`}>
          {shown && <img src={shown} alt="" className={`max-w-full max-h-full object-contain ${state === 'working' ? 'opacity-40' : ''}`} />}
        </div>
        {state === 'working' && (
          <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-[13px]">
            <Loader2 className="animate-spin" size={22} />
            <span>{prog.stage === 'download' ? t('Downloading the model (first time only, {mb} MB)… {pct}%', { mb: MODEL_MB[quality], pct: prog.pct }) : t('Removing background…')}</span>
            <span className="text-mute text-[11.5px]">{t('Done on your phone — nothing is uploaded')}</span>
          </div>
        )}
        {state === 'error' && <div className="absolute inset-x-6 bottom-6 text-center text-[13px] text-danger">{t('Background removal failed. You can retry or keep the original.')}<div className="text-[11px] text-mute mt-1 break-words">{err}</div></div>}
      </div>
      <div className="px-5 space-y-3 pb-3">
        {state === 'done' && <div className="flex justify-center gap-2"><Chip on={view === 'cutout'} onClick={() => setView('cutout')}>{t('Cut-out')}</Chip><Chip on={view === 'original'} onClick={() => setView('original')}>{t('Original')}</Chip></div>}
        {state === 'done' && <p className="text-[11.5px] text-mute text-center">{t('Check edges and details. Colours and texture are unchanged.')}</p>}
      </div>
      <div className="px-5 pt-2 space-y-2" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        {state === 'done' && result && <Btn className="w-full" onClick={() => onUseCutout(result)}>{t('Use cut-out')}</Btn>}
        <div className="flex gap-2">
          <Btn kind="line" className="flex-1" disabled={state === 'working'} onClick={() => start(state === 'error' ? quality : other)}>{state === 'error' ? t('Retry') : other === 'high' ? t('Retry · high quality') : t('Retry · fast')}</Btn>
          <Btn kind="line" className="flex-1" onClick={onKeepOriginal}>{t('Keep original')}</Btn>
        </div>
      </div>
    </div>
  );
}
