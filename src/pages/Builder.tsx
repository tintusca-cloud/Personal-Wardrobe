import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowUp, Plus, RotateCcw, Save, Shuffle, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import type { OutfitPiece } from '../db/schema';
import { useItems, useLookups, useBlobUrl } from '../db/hooks';
import { CH, CW, addPiece, autoLayout, baseSize, draft, loadPieceMeta, locationWarning, renderPreview, type Meta } from '../lib/outfit';
import { saveOutfit } from '../db/repo';
import { attachOutfit } from '../db/trips';
import Img from '../components/Img';
import { Btn, Chip, Field, Sheet, inputCls, toast, useDebounced } from '../components/ui';
import { clamp } from '../lib/util';
import { useT } from '../lib/i18n';
import { searchText } from '../lib/filters';

function PieceImg({ imageId }: { imageId?: string }) {
  const url = useBlobUrl(imageId && 'full:' + imageId, async () => (await db.images.get(imageId!))?.full);
  return url ? <img src={url} draggable={false} className="w-full h-full object-contain pointer-events-none select-none" alt="" /> : null;
}

export default function Builder() {
  const L = useLookups(); const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const t = useT();
  const { pieces, editingId } = draft.use((s) => s);
  const tripId = sp.get('trip') ?? undefined;
  const trip = useLiveQuery(() => (tripId ? db.trips.get(tripId) : undefined), [tripId]);
  const set = (p: OutfitPiece[]) => draft.set({ pieces: p });
  const [sel, setSel] = useState<string>(); const [pick, setPick] = useState(false); const [save, setSave] = useState(false);
  const wrap = useRef<HTMLDivElement>(null); const [k, setK] = useState(0.38);
  const ids = useMemo(() => pieces.map((p) => p.itemId).join(','), [pieces]);
  const meta = useLiveQuery(() => loadPieceMeta(ids ? ids.split(',') : []), [ids]) ?? new Map<string, Meta>();
  const items = useItems(); const itemMap = useMemo(() => new Map((items ?? []).map((i) => [i.id, i])), [items]);

  useEffect(() => {
    const o = sp.get('outfit'), a = sp.get('add');
    if (o) db.outfits.get(o).then((of) => of && draft.set({ pieces: of.pieces, editingId: of.id }));
    if (a) draft.set((s) => ({ pieces: s.pieces.some((p) => p.itemId === a) ? s.pieces : addPiece(s.pieces, a) }));
    if (o || a) setSp(sp.get('trip') ? { trip: sp.get('trip')! } : {}, { replace: true });
  }, [sp, setSp]);
  useEffect(() => { const f = () => wrap.current && setK(wrap.current.clientWidth / CW); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  const drag = useRef<{ id: string; sx: number; sy: number; x: number; y: number } | null>(null);
  const patch = (id: string, pt: Partial<OutfitPiece>) => set(draft.get().pieces.map((p) => (p.itemId === id ? { ...p, ...pt } : p)));
  const selP = pieces.find((p) => p.itemId === sel);
  const warn = locationWarning(pieces.map((p) => p.itemId), itemMap, (id) => L.locById.get(id)?.name);
  const rootName = (id: string) => L.catById.get(itemMap.get(id)?.categoryId ?? '')?.name ?? '';
  const front = (id: string) => set(pieces.map((p) => (p.itemId === id ? { ...p, z: Math.max(...pieces.map((x) => x.z)) + 1 } : p)));

  return (
    <div className="pb-nav pt-safe">
      <div className="h-14 flex items-center justify-between px-4">
        <div className="min-w-0"><h1 className="font-serif text-[26px] leading-none">{editingId ? t('Edit outfit') : t('Create outfit')}</h1>{trip && <div className="eyebrow mt-1 truncate">{t('For {name}', { name: trip.name })}</div>}</div>
        <div className="flex">
          <button aria-label={t('Auto flat-lay')} disabled={!pieces.length} onClick={() => set(autoLayout(pieces, meta, rootName))} className="p-2 disabled:opacity-30"><Shuffle size={20} /></button>
          <button aria-label={t('Clear canvas')} disabled={!pieces.length} onClick={() => { draft.set({ pieces: [], editingId: undefined }); setSel(undefined); }} className="p-2 disabled:opacity-30"><RotateCcw size={20} /></button>
        </div>
      </div>
      <div className="px-4">
        <div ref={wrap} className="relative w-full overflow-hidden bg-[#F1EEE8] touch-none select-none" style={{ height: CH * k }} onPointerDown={() => setSel(undefined)}>
          {!pieces.length && <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10 pointer-events-none"><div className="font-serif text-3xl">{t('A blank board')}</div><p className="text-[13px] text-mute mt-1">{t('Tap “Add pieces” to pick from your wardrobe, then drag them into place.')}</p></div>}
          <div style={{ width: CW, height: CH, transform: `scale(${k})`, transformOrigin: '0 0', position: 'absolute' }}>
            {[...pieces].sort((a, b) => a.z - b.z).map((p) => {
              const m = meta.get(p.itemId); if (!m) return null; const b = baseSize(m.w, m.h);
              return (
                <div key={p.itemId} style={{ position: 'absolute', left: p.x - b.w / 2, top: p.y - b.h / 2, width: b.w, height: b.h, zIndex: p.z, touchAction: 'none', cursor: 'grab',
                  transform: `rotate(${p.rotation}deg) scale(${p.scale})`, outline: p.itemId === sel ? `${2 / (k * p.scale)}px dashed #1F1F1D` : 'none', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.12))' }}
                  onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setSel(p.itemId); drag.current = { id: p.itemId, sx: e.clientX, sy: e.clientY, x: p.x, y: p.y }; }}
                  onPointerMove={(e) => { const d = drag.current; if (d) patch(d.id, { x: clamp(d.x + (e.clientX - d.sx) / k, 0, CW), y: clamp(d.y + (e.clientY - d.sy) / k, 0, CH) }); }}
                  onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
                  <PieceImg imageId={m.imageId} />
                </div>
              );
            })}
          </div>
        </div>
        {warn && <div className="flex items-start gap-2 text-[12.5px] text-warn mt-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{warn}</div>}
        {selP ? (
          <div className="mt-3 border border-line px-3 py-2 fade-in space-y-1">
            <div className="flex items-center gap-3 text-[11px] text-mute"><span className="w-10">{t('Size')}</span><input aria-label={t('Size')} type="range" min={0.2} max={3} step={0.02} value={selP.scale} onChange={(e) => patch(sel!, { scale: +e.target.value })} className="flex-1 accent-ink" />
              <button aria-label={t('Bring to front')} onClick={() => front(sel!)}><ArrowUp size={18} className="text-ink" /></button>
              <button aria-label={t('Remove from canvas')} onClick={() => { set(pieces.filter((p) => p.itemId !== sel)); setSel(undefined); }}><Trash2 size={18} className="text-ink" /></button></div>
            <div className="flex items-center gap-3 text-[11px] text-mute"><span className="w-10">{t('Rotate')}</span><input aria-label={t('Rotate')} type="range" min={-180} max={180} step={1} value={selP.rotation} onChange={(e) => patch(sel!, { rotation: +e.target.value })} className="flex-1 accent-ink" /></div>
          </div>
        ) : <p className="text-[11.5px] text-mute mt-3 text-center">{t('Tap a piece to resize, rotate or remove it · drag to move')}</p>}
        <div className="flex gap-3 mt-4">
          <Btn kind="line" className="flex-1" onClick={() => setPick(true)}><Plus size={18} />{t('Add pieces')}</Btn>
          <Btn className="flex-1" disabled={!pieces.length} onClick={() => setSave(true)}><Save size={18} />{t('Save outfit')}</Btn>
        </div>
      </div>
      <Picker open={pick} onClose={() => setPick(false)} onlyIds={trip ? new Set(trip.itemIds) : undefined} chosen={new Set(pieces.map((p) => p.itemId))} onToggle={(id) => set(pieces.some((p) => p.itemId === id) ? pieces.filter((p) => p.itemId !== id) : addPiece(pieces, id))} />
      <SaveSheet open={save} onClose={() => setSave(false)} editingId={editingId} onSave={async (m) => {
        const id = await saveOutfit(editingId, m, pieces, await renderPreview(pieces, meta));
        if (tripId) await attachOutfit(tripId, id, !editingId);
        toast(tripId ? t('Saved to trip') : t('Outfit saved')); draft.set({ pieces: [], editingId: undefined }); setSel(undefined); setSave(false); nav(tripId ? `/trips/${tripId}?tab=outfits` : `/outfits/${id}`);
      }} />
    </div>
  );
}

export function Picker({ open, onClose, chosen, onToggle, onlyIds, title, doneLabel }: { open: boolean; onClose: () => void; chosen: Set<string>; onToggle: (id: string) => void; onlyIds?: Set<string>; title?: string; doneLabel?: (n: number) => string }) {
  const L = useLookups(); const all = useItems(0); const t = useT();
  title = title ?? t('Add pieces'); doneLabel = doneLabel ?? ((n: number) => t('Done · {n} on canvas', { n }));
  const [q, setQ] = useState(''); const dq = useDebounced(q); const [cat, setCat] = useState<string>(); const [loc, setLoc] = useState<string>(); const [whole, setWhole] = useState(false);
  const list = useMemo(() => {
    const n = { brand: (id?: string) => L.brandById.get(id ?? '')?.name ?? '', cat: (id?: string) => L.catById.get(id ?? '')?.name ?? '', loc: (id?: string) => L.locById.get(id ?? '')?.name ?? '', color: (id: string) => L.colorById.get(id)?.name ?? '', mat: (id: string) => L.materialById.get(id)?.name ?? '' };
    const t = dq.trim().toLowerCase();
    return (all ?? []).filter((i) => (!onlyIds || whole || onlyIds.has(i.id)) && (!cat || i.categoryId === cat) && (!loc || i.locationId === loc) && (!t || t.split(/\s+/).every((w) => searchText(i, n).includes(w)))).sort((a, b) => b.createdAt - a.createdAt);
  }, [all, dq, cat, loc, L, onlyIds, whole]);
  return (
    <Sheet open={open} onClose={onClose} tall title={title} footer={<Btn className="w-full" onClick={onClose}>{doneLabel(chosen.size)}</Btn>}>
      {onlyIds && <div className="flex items-center justify-between text-[12.5px] mb-3 bg-card px-3 h-10"><span className="text-mute">{whole ? t('Showing your whole wardrobe') : t('Showing this trip’s clothes')}</span><button className="underline underline-offset-2" onClick={() => setWhole(!whole)}>{whole ? t('Trip only') : t('Show all')}</button></div>}
      <input className={inputCls + ' mb-3'} placeholder={t('Search your wardrobe')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-2 -mx-5 px-5">
        <Chip className="h-8 text-[12.5px]" on={!loc} onClick={() => setLoc(undefined)}>{t('All locations')}</Chip>
        {L.locations.map((l) => <Chip key={l.id} className="h-8 text-[12.5px]" on={loc === l.id} onClick={() => setLoc(loc === l.id ? undefined : l.id)}>{l.name}</Chip>)}
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4 -mx-5 px-5">
        <Chip className="h-8 text-[12.5px]" on={!cat} onClick={() => setCat(undefined)}>{t('All')}</Chip>
        {L.roots.map((c) => <Chip key={c.id} className="h-8 text-[12.5px]" on={cat === c.id} onClick={() => setCat(cat === c.id ? undefined : c.id)}>{c.name}</Chip>)}
      </div>
      {list.length === 0 ? <p className="text-center text-mute text-[14px] py-10">{onlyIds && !whole && !onlyIds.size ? t('No clothes in this trip yet — tap “Show all” to pick from your wardrobe.') : t('No pieces match.')}</p> : (
        <div className="grid grid-cols-3 gap-2">
          {list.map((i) => (
            <button key={i.id} onClick={() => onToggle(i.id)} className="text-left" aria-pressed={chosen.has(i.id)}>
              <Img imageId={i.mainImageId} className={`aspect-[3/4] w-full ${chosen.has(i.id) ? 'ring-2 ring-ink' : ''}`} />
              <div className="eyebrow truncate mt-1 !text-[9.5px]">{L.brandById.get(i.brandId ?? '')?.name}</div>
              <div className="text-[11.5px] truncate">{i.name}</div>
              <div className="text-[10.5px] text-mute truncate">{L.locById.get(i.locationId)?.name}</div>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

function SaveSheet({ open, onClose, editingId, onSave }: { open: boolean; onClose: () => void; editingId?: string; onSave: (m: { name: string; occasionIds: string[]; seasons: string[] }) => Promise<void> }) {
  const L = useLookups(); const t = useT(); const [name, setName] = useState(''); const [occ, setOcc] = useState<string[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { if (editingId) db.outfits.get(editingId).then((o) => { if (o) { setName(o.name); setOcc(o.occasionIds); } }); else { setName(''); setOcc([]); } } }, [open, editingId]);
  return (
    <Sheet open={open} onClose={onClose} tall title={t('Save outfit')} footer={<Btn className="w-full" disabled={busy} onClick={async () => { setBusy(true); try { await onSave({ name, occasionIds: occ, seasons: [] }); } catch (e) { toast(t('Could not save: ') + (e as Error).message); } setBusy(false); }}>{busy ? t('Saving…') : t('Save outfit')}</Btn>}>
      <Field label={t('Name')}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Untitled outfit')} maxLength={60} /></Field>
      <Field label={t('Occasions')}><div className="flex flex-wrap gap-2">{L.occasions.map((o) => <Chip key={o.id} on={occ.includes(o.id)} onClick={() => setOcc(occ.includes(o.id) ? occ.filter((x) => x !== o.id) : [...occ, o.id])}>{o.name}</Chip>)}</div></Field>
    </Sheet>
  );
}
