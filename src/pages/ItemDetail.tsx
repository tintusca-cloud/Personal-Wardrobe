import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, ChevronLeft, Layers, MapPin, Pencil, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { useItem, useItemImages, useLookups } from '../db/hooks';
import { deleteItems, outfitsUsing, unarchiveItems } from '../db/repo';
import Img from '../components/Img';
import { ArchiveSheet, LocationSheet } from '../components/Pickers';
import { Btn, Sheet, confirmDialog, toast } from '../components/ui';
import { fmtDate } from '../lib/util';
import { useT } from '../lib/i18n';

export default function ItemDetail() {
  const { id } = useParams(); const nav = useNavigate(); const L = useLookups(); const t = useT();
  const it = useItem(id); const imgs = useItemImages(id);
  const used = useLiveQuery(() => (id ? outfitsUsing(id) : []), [id]) ?? [];
  const [locOpen, setLocOpen] = useState(false); const [arc, setArc] = useState(false); const [outfitsOpen, setOutfitsOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  if (it === undefined) return <div className="p-8 text-mute">{t('Loading…')}</div>;
  if (!it) return <div className="p-8 text-center"><p className="text-mute mb-4">{t('This piece no longer exists.')}</p><Btn kind="line" onClick={() => nav('/')} className="mx-auto">{t('Back to wardrobe')}</Btn></div>;
  const brand = L.brandById.get(it.brandId ?? '')?.name;
  const rows: [string, string | undefined][] = [
    [t('Category'), [L.catById.get(it.categoryId)?.name, L.catById.get(it.subcategoryId ?? '')?.name].filter(Boolean).join(' / ')],
    [t('Size'), it.size], [t('Material'), it.materials.map((m) => `${m.percent != null ? m.percent + '% ' : ''}${L.materialById.get(m.materialId)?.name ?? ''}`).join(', ')],
    [t('Season'), it.seasons.map((x) => t(x)).join(', ')], [t('Notes'), it.notes],
    ...(it.archived ? [[t('Archived'), `${fmtDate(it.archivedAt)}${it.archiveReason ? ' · ' + t(it.archiveReason) : ''}`] as [string, string]] : []),
  ];
  const remove = async () => {
    const n = used.length;
    const ok = await confirmDialog(t('Delete permanently?'), n ? t('This piece appears in {n} saved outfits. Those outfits are kept, but will show it as a removed piece.\n\nConsider archiving instead.', { n }) : t('This cannot be undone. Consider archiving instead.'), t('Delete'));
    if (!ok) return; await deleteItems([it.id]); toast(t('Item deleted')); nav('/', { replace: true });
  };
  const Act = ({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) => <button onClick={onClick} className="flex items-center gap-3 w-full h-12 border-b border-line text-[14.5px] text-left">{icon}{label}</button>;
  return (
    <div className="pb-nav fade-in">
      <button onClick={() => nav(-1)} className="fixed top-0 left-0 z-20 p-4 pt-[calc(1rem+env(safe-area-inset-top))]" aria-label={t('Back')}><ChevronLeft size={26} /></button>
      <div className="relative bg-card pt-safe">
        <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar" onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {[...(imgs ?? [])].sort((a, b) => (a.id === it.mainImageId ? -1 : b.id === it.mainImageId ? 1 : 0)).map((im) => <Img key={im.id} imageId={im.id} kind="full" className="snap-center shrink-0 w-full aspect-[4/5]" />)}
        </div>
        {(imgs?.length ?? 0) > 1 && <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">{imgs!.map((_, i) => <i key={i} className={`w-1.5 h-1.5 rounded-full ${i === idx ? 'bg-ink' : 'bg-ink/25'}`} />)}</div>}
      </div>
      <div className="px-5 pt-5">
        {brand && <div className="eyebrow">{brand}</div>}
        <h1 className="font-serif text-4xl leading-tight mt-1 break-words">{it.name || L.catById.get(it.subcategoryId ?? it.categoryId)?.name}</h1>
        <div className="flex items-center gap-1.5 text-[13px] text-mute mt-2"><MapPin size={14} />{L.locById.get(it.locationId)?.name}{it.archived ? ' · ' + t('Archived') : ''}</div>
        {it.colorIds.length > 0 && <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4">{it.colorIds.map((c) => { const col = L.colorById.get(c); return col && <span key={c} className="flex items-center gap-1.5 text-[12.5px]"><i className="w-4 h-4 rounded-full border border-line" style={{ background: col.hex }} />{col.name}</span>; })}</div>}
        <dl className="mt-6 divide-y divide-line border-t border-line">
          {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-3 flex justify-between gap-6 text-[14px]"><dt className="text-mute shrink-0">{k}</dt><dd className="text-right break-words min-w-0">{v}</dd></div>)}
        </dl>
        <div className="mt-6">
          <Act icon={<Pencil size={18} />} label={t('Edit item')} onClick={() => nav(`/item/${it.id}/edit`)} />
          {!it.archived && <Act icon={<Layers size={18} />} label={t('Add to an outfit')} onClick={() => nav(`/create?add=${it.id}`)} />}
          <Act icon={<Layers size={18} />} label={used.length ? t('View saved outfits ({n})', { n: used.length }) : t('No saved outfits yet')} onClick={() => used.length && setOutfitsOpen(true)} />
          <Act icon={<MapPin size={18} />} label={t('Change location')} onClick={() => setLocOpen(true)} />
          {it.archived ? <Act icon={<ArchiveRestore size={18} />} label={t('Unarchive')} onClick={async () => { await unarchiveItems([it.id]); toast(t('Restored to wardrobe')); }} /> : <Act icon={<Archive size={18} />} label={t('Archive')} onClick={() => setArc(true)} />}
          <button onClick={remove} className="flex items-center gap-3 w-full h-12 text-[14.5px] text-danger"><Trash2 size={18} />{t('Delete permanently')}</button>
        </div>
      </div>
      <LocationSheet open={locOpen} ids={[it.id]} onClose={() => setLocOpen(false)} />
      <ArchiveSheet open={arc} ids={[it.id]} onClose={() => setArc(false)} />
      <Sheet open={outfitsOpen} onClose={() => setOutfitsOpen(false)} title={t('Saved outfits')}>
        {used.map((o) => <OutfitRow key={o.id} id={o.id} name={o.name} />)}
      </Sheet>
    </div>
  );
}
function OutfitRow({ id, name }: { id: string; name: string }) {
  return <Link to={`/outfits/${id}`} className="flex items-center justify-between h-12 border-b border-line text-[15px]">{name}<span className="text-mute">›</span></Link>;
}
void db;
