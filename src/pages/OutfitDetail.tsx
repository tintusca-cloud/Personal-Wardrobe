import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, Copy, Heart, Pencil, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { useLookups } from '../db/hooks';
import { deleteOutfit, duplicateOutfit, toggleFavorite } from '../db/repo';
import { locationWarning } from '../lib/outfit';
import Img from '../components/Img';
import { Preview } from './Outfits';
import { Btn, confirmDialog, toast } from '../components/ui';
import { useT } from '../lib/i18n';

export default function OutfitDetail() {
  const { id } = useParams(); const nav = useNavigate(); const L = useLookups(); const t = useT();
  const o = useLiveQuery(() => db.outfits.get(id!), [id]);
  const items = useLiveQuery(async () => new Map((await db.items.bulkGet(o?.pieces.map((p) => p.itemId) ?? [])).map((i, n) => [o!.pieces[n].itemId, i])), [o]);
  if (!o || !items) return <div className="p-8 text-mute">{t('Loading…')}</div>;
  const warn = locationWarning(o.pieces.map((p) => p.itemId), items, (x) => L.locById.get(x)?.name);
  return (
    <div className="pb-nav fade-in">
      <button onClick={() => nav('/outfits')} className="fixed top-0 left-0 z-20 p-4 pt-[calc(1rem+env(safe-area-inset-top))]" aria-label={t('Back')}><ChevronLeft size={26} /></button>
      <Preview id={o.id} className="aspect-[4/5] w-full mt-[env(safe-area-inset-top)]" />
      <div className="px-5 pt-5">
        <div className="flex items-start justify-between gap-3"><h1 className="font-serif text-4xl leading-tight break-words">{o.name}</h1>
          <button aria-label={t('Favourite')} onClick={() => toggleFavorite(o.id)} className="p-2 -mr-2"><Heart size={24} fill={o.favorite ? 'currentColor' : 'none'} /></button></div>
        <div className="text-[13px] text-mute mt-1">{o.occasionIds.map((x) => L.occById.get(x)?.name).filter(Boolean).join(' · ')}</div>
        {warn && <div className="flex items-start gap-2 text-[12.5px] text-warn mt-3"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{warn}</div>}
        <div className="eyebrow mt-8 mb-2">{t('Pieces')}</div>
        <div className="divide-y divide-line border-t border-line">
          {o.pieces.map((p) => { const it = items.get(p.itemId); return it ? (
            <Link key={p.itemId} to={`/item/${it.id}`} className="flex items-center gap-4 py-3">
              <Img imageId={it.mainImageId} className="w-14 aspect-[3/4]" />
              <div className="min-w-0 flex-1"><div className="eyebrow truncate">{L.brandById.get(it.brandId ?? '')?.name}</div><div className="text-[14px] truncate">{it.name}</div>
                <div className="text-[12px] text-mute">{L.locById.get(it.locationId)?.name}{it.archived ? ' · ' + t('Archived') : ''}</div></div><span className="text-mute">›</span>
            </Link>) : <div key={p.itemId} className="py-3 text-[13px] text-mute">{t('Removed piece')}</div>; })}
        </div>
        <div className="flex gap-3 mt-6">
          <Btn kind="line" className="flex-1" onClick={() => nav(`/create?outfit=${o.id}`)}><Pencil size={16} />{t('Edit')}</Btn>
          <Btn kind="line" className="flex-1" onClick={async () => { const n = await duplicateOutfit(o.id); toast(t('Duplicated')); if (n) nav(`/create?outfit=${n}`); }}><Copy size={16} />{t('Duplicate')}</Btn>
        </div>
        <button onClick={async () => { if (await confirmDialog(t('Delete outfit?'), t('The outfit will be removed. Your clothing is not affected.'), t('Delete'))) { await deleteOutfit(o.id); nav('/outfits', { replace: true }); } }} className="flex items-center gap-2 text-danger text-[14px] mt-5"><Trash2 size={16} />{t('Delete outfit')}</button>
      </div>
    </div>
  );
}
