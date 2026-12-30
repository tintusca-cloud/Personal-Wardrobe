import { useEffect, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { applyEdit, cropRect, rotatedCanvas, type Processed } from '../lib/image';
import { Btn, Chip, toast } from './ui';
import { useT } from '../lib/i18n';

const ASPECTS: [string, number | null][] = [['Original', null], ['3:4', 3 / 4], ['1:1', 1], ['4:5', 4 / 5]];

export default function ImageEditor({ blob, onCancel, onApply }: { blob: Blob; onCancel: () => void; onApply: (p: Processed) => void }) {
  const t = useT();
  const cv = useRef<HTMLCanvasElement>(null);
  const [rot, setRot] = useState(0); const [zoom, setZoom] = useState(1); const [aspect, setAspect] = useState<number | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 }); const [src, setSrc] = useState<HTMLCanvasElement>(); const [busy, setBusy] = useState(false);
  useEffect(() => { rotatedCanvas(blob, rot).then(setSrc); }, [blob, rot]);
  const p = { rotate: rot, zoom, panX: pan.x, panY: pan.y, aspect };
  useEffect(() => {
    if (!src || !cv.current) return;
    const r = cropRect(src.width, src.height, p);
    const W = 320, H = Math.round(W * (r.h / r.w));
    const c = cv.current; c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px';
    const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height);
    g.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, zoom, pan, aspect]);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !src) return;
    const r = cropRect(src.width, src.height, p);
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    const k = r.w / 320;
    setPan((o) => ({ x: o.x - (dx * k) / src.width, y: o.y - (dy * k) / src.height }));
  };
  return (
    <div className="fixed inset-0 z-[80] bg-paper flex flex-col pt-safe">
      <div className="h-14 flex items-center justify-between px-4 border-b border-line"><button onClick={onCancel} className="text-[14px]">{t('Cancel')}</button><span className="font-serif text-2xl">{t('Edit image')}</span><span className="w-12" /></div>
      <div className="flex-1 flex items-center justify-center overflow-hidden p-4">
        <div className="bg-[conic-gradient(#e9e5dc_25%,#f6f3ee_0_50%,#e9e5dc_0_75%,#f6f3ee_0)] bg-[length:16px_16px]">
          <canvas ref={cv} className="touch-none block max-h-[52vh] object-contain" onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={() => (drag.current = null)} />
        </div>
      </div>
      <div className="px-5 pb-3 space-y-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">{ASPECTS.map(([l, a]) => <Chip key={l} on={aspect === a} onClick={() => { setAspect(a); setPan({ x: 0, y: 0 }); }}>{t(l)}</Chip>)}</div>
        <div className="flex items-center gap-4">
          <button aria-label="Rotate left" onClick={() => { setRot(rot - 90); setPan({ x: 0, y: 0 }); }} className="p-2 border border-line"><RotateCcw size={20} /></button>
          <button aria-label="Rotate right" onClick={() => { setRot(rot + 90); setPan({ x: 0, y: 0 }); }} className="p-2 border border-line"><RotateCw size={20} /></button>
          <input type="range" aria-label="Zoom" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="flex-1 accent-ink" />
        </div>
        <p className="text-[11.5px] text-mute">{t('Drag the image to reposition. Transparency is preserved.')}</p>
      </div>
      <div className="px-5 pt-2" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <Btn className="w-full" disabled={busy} onClick={async () => { setBusy(true); try { onApply(await applyEdit(blob, p)); } catch { toast(t('Could not edit this image')); setBusy(false); } }}>{busy ? t('Applying…') : t('Apply')}</Btn>
      </div>
    </div>
  );
}
