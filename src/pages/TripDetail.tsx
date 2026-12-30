import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Archive, ArchiveRestore, Check, ChevronLeft, Copy, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { useLookups } from '../db/hooks';
import { attachOutfit, deleteTrip, detachOutfit, duplicateTrip, setTripArchived, setTripItem, togglePacked } from '../db/trips';
import ItemCard from '../components/ItemCard';
import TripCover from '../components/TripCover';
import { Picker } from './Builder';
import { Preview } from './Outfits';
import { Btn, Chip, Empty, Sheet, confirmDialog, toast } from '../components/ui';
import { fmtRange, plural } from '../lib/util';
import { useT } from '../lib/i18n';

export default function TripDetail() {
  const { id } = useParams(); const nav = useNavigate(); const L = useLookups(); const t = useT(); const [sp] = useSearchParams();
  const trip = useLiveQuery(() => db.trips.get(id!), [id]);
  const key = trip?.itemIds.join(',');
  const items = useLiveQuery(async () => (trip ? (await db.items.bulkGet(trip.itemIds)).filter(Boolean) : []).map((i) => i!), [key]) ?? [];
  const outfits = useLiveQuery(async () => (trip ? (await db.outfits.bulkGet(trip.outfitIds)).filter(Boolean) : []).map((o) => o!), [trip?.outfitIds.join(',')]) ?? [];
  const allOutfits = useLiveQuery(() => db.outfits.toArray()) ?? [];
  const [tab, setTab] = useState<'clothes' | 'outfits'>(sp.get('tab') === 'outfits' ? 'outfits' : 'clothes');
  const [cat, setCat] = useState<string>(); const [loc, setLoc] = useState<string>();
  const [add, setAdd] = useState(false); const [menu, setMenu] = useState(false); const [addOutfit, setAddOutfit] = useState(false);
  const shown = useMemo(() => items.filter((i) => (!cat || i.categoryId === cat) && (!loc || i.locationId === loc)), [items, cat, loc]);
  if (trip === undefined) return <div className="p-8 text-mute">{t('Loading…')}</div>;
  if (!trip) return <div className="p-8 text-center"><p className="text-mute mb-4">{t('This trip no longer exists.')}</p><Btn kind="line" className="mx-auto" onClick={() => nav('/trips')}>{t('Back to trips')}</Btn></div>;
  const packed = items.filter((i) => trip.packed.includes(i.id)).length;
  const presentCats = L.roots.filter((c) => items.some((i) => i.categoryId === c.id));
  const presentLocs = L.locations.filter((l) => items.some((i) => i.locationId === l.id));
  const available = allOutfits.filter((o) => !trip.outfitIds.includes(o.id) && !o.tripId);

  return (
    <div className="pb-nav fade-in">
      <div className="relative">
        <TripCover trip={trip} className="aspect-[16/10] w-full mt-[env(safe-area-inset-top)]" />
        <button onClick={() => nav('/trips')} aria-label={t('Back')} className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] left-3 p-1.5 bg-paper/85"><ChevronLeft size={22} /></button>
        <button onClick={() => setMenu(true)} aria-label={t('Trip options')} className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 p-1.5 bg-paper/85"><MoreHorizontal size={22} /></button>
      </div>
      <div className="px-5 pt-4">
        <h1 className="font-serif text-4xl leading-tight break-words">{trip.name}</h1>
        <div className="text-[13px] text-mute mt-1">{[trip.destination, fmtRange(trip.startDate, trip.endDate)].filter(Boolean).join(' · ')}</div>
        {trip.archived && <div className="text-[11px] uppercase tracking-wide2 text-mute mt-2">{t('Archived')}</div>}
        <div className="text-[12.5px] mt-3 tracking-wide">{plural(items.length, 'piece')} · {plural(outfits.length, 'outfit')}</div>
      </div>
      <div className="flex border-b border-line mt-4 px-5 gap-8 sticky top-0 bg-paper z-20 pt-safe">
        {(['clothes', 'outfits'] as const).map((k) => <button key={k} onClick={() => setTab(k)} className={`h-12 text-[14px] border-b-2 -mb-px ${tab === k ? 'border-ink' : 'border-transparent text-mute'}`}>{k === 'clothes' ? t('Clothes') : t('Outfits')}</button>)}
      </div>

      {tab === 'clothes' ? (
        <div className="pt-4">
          {items.length === 0 ? <Empty title={t('Nothing packed yet')} body={t('Choose pieces from your wardrobe to bring on this trip.')} action={<Btn className="mx-auto" onClick={() => setAdd(true)}><Plus size={18} />{t('Add clothes')}</Btn>} /> : (
            <>
              <div className="px-5 flex items-center justify-between mb-3">
                <span className="text-[12.5px] text-mute">{t('{a} of {b} packed', { a: packed, b: items.length })}</span>
                <Btn kind="line" className="!h-9 !px-4 text-[12.5px]" onClick={() => setAdd(true)}><Plus size={16} />{t('Add clothes')}</Btn>
              </div>
              <div className="h-0.5 bg-line mx-5 mb-4"><div className="h-full bg-ink transition-all" style={{ width: `${(packed / items.length) * 100}%` }} /></div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-2">
                <Chip className="h-8 text-[12.5px]" on={!cat} onClick={() => setCat(undefined)}>{t('All')}</Chip>
                {presentCats.map((c) => <Chip key={c.id} className="h-8 text-[12.5px]" on={cat === c.id} onClick={() => setCat(cat === c.id ? undefined : c.id)}>{c.name}</Chip>)}
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-4">
                <Chip className="h-8 text-[12.5px]" on={!loc} onClick={() => setLoc(undefined)}>{t('All locations')}</Chip>
                {presentLocs.map((l) => <Chip key={l.id} className="h-8 text-[12.5px]" on={loc === l.id} onClick={() => setLoc(loc === l.id ? undefined : l.id)}>{l.name}</Chip>)}
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 px-4">
                {shown.map((i) => {
                  const p = trip.packed.includes(i.id);
                  return (
                    <div key={i.id} className="relative">
                      <ItemCard item={i} />
                      <button aria-label={p ? t('Mark as unpacked') : t('Mark as packed')} aria-pressed={p} onClick={() => togglePacked(trip.id, i.id)} className={`absolute top-2 right-2 w-8 h-8 rounded-full border flex items-center justify-center ${p ? 'bg-ink border-ink text-paper' : 'bg-paper/85 border-soft'}`}>{p && <Check size={16} />}</button>
                      <button aria-label={t('Remove from trip')} onClick={() => setTripItem(trip.id, i.id, false)} className="absolute top-2 left-2 w-7 h-7 bg-paper/85 flex items-center justify-center"><X size={14} /></button>
                    </div>
                  );
                })}
              </div>
              {shown.length === 0 && <p className="text-center text-mute text-[14px] py-10">{t('No packed pieces match.')}</p>}
            </>
          )}
        </div>
      ) : (
        <div className="pt-4 px-4">
          <div className="flex gap-3 mb-5">
            <Btn className="flex-1" onClick={() => nav(`/create?trip=${trip.id}`)}><Plus size={18} />{t('New outfit')}</Btn>
            <Btn kind="line" className="flex-1" onClick={() => setAddOutfit(true)}>{t('Add saved outfit')}</Btn>
          </div>
          {outfits.length === 0 ? <Empty title={t('No outfits yet')} body={t('Style looks with the pieces you’re bringing, or add outfits you’ve already saved.')} /> : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6">
              {outfits.map((o) => (
                <div key={o.id}>
                  <Link to={`/outfits/${o.id}`}><Preview id={o.id} className="aspect-[4/5]" /><div className="text-[13.5px] mt-2 truncate">{o.name}</div></Link>
                  <div className="flex gap-4 mt-1 text-[12px] text-mute">
                    <button onClick={() => nav(`/create?outfit=${o.id}&trip=${trip.id}`)} className="flex items-center gap-1"><Pencil size={12} />{t('Edit')}</button>
                    <button onClick={async () => { const mine = o.tripId === trip.id; if (await confirmDialog(mine ? t('Delete this outfit?') : t('Remove from trip?'), mine ? t('This outfit was created for this trip and will be deleted. Your clothes are not affected.') : t('It stays in your saved outfits.'), mine ? t('Delete') : t('Remove'))) { await detachOutfit(trip.id, o.id); toast(mine ? t('Outfit deleted') : t('Removed from trip')); } }} className="flex items-center gap-1"><Trash2 size={12} />{o.tripId === trip.id ? t('Delete') : t('Remove')}</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Picker open={add} onClose={() => setAdd(false)} chosen={new Set(trip.itemIds)} onToggle={(iid) => setTripItem(trip.id, iid, !trip.itemIds.includes(iid))} title={t('Add clothes')} doneLabel={(n) => t('Done · {n} in this trip', { n })} />
      <Sheet open={addOutfit} onClose={() => setAddOutfit(false)} tall title={t('Add saved outfit')}>
        {available.length === 0 ? <p className="text-mute text-[14px] text-center py-10">{t('All your saved outfits are already here, or none exist yet.')}</p> : (
          <div className="grid grid-cols-2 gap-3">
            {available.map((o) => <button key={o.id} onClick={async () => { await attachOutfit(trip.id, o.id); toast(t('Added — its clothes joined your packing list')); setAddOutfit(false); }} className="text-left"><Preview id={o.id} className="aspect-[4/5]" /><div className="text-[13px] mt-1.5 truncate">{o.name}</div></button>)}
          </div>
        )}
      </Sheet>
      <Sheet open={menu} onClose={() => setMenu(false)} title={t('Trip options')}>
        <button onClick={() => nav(`/trips/${trip.id}/edit`)} className="flex items-center gap-3 w-full h-12 border-b border-line text-[15px]"><Pencil size={18} />{t('Edit trip')}</button>
        <button onClick={async () => { const n = await duplicateTrip(trip.id); setMenu(false); toast(t('Trip duplicated')); if (n) nav(`/trips/${n}`); }} className="flex items-center gap-3 w-full h-12 border-b border-line text-[15px]"><Copy size={18} />{t('Duplicate trip')}</button>
        <button onClick={async () => { await setTripArchived(trip.id, !trip.archived); setMenu(false); toast(trip.archived ? t('Trip restored') : t('Trip archived')); if (!trip.archived) nav('/trips'); }} className="flex items-center gap-3 w-full h-12 border-b border-line text-[15px]">{trip.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />}{trip.archived ? t('Unarchive trip') : t('Archive trip')}</button>
        <button onClick={async () => { setMenu(false); const mine = outfits.filter((o) => o.tripId === trip.id).length; if (await confirmDialog(t('Delete this trip?'), `${mine ? t('{n} outfits created for this trip will be deleted too. ', { n: mine }) : ''}${t('Your wardrobe and saved outfits are not affected.')}`, t('Delete trip'))) { await deleteTrip(trip.id); toast(t('Trip deleted')); nav('/trips', { replace: true }); } }} className="flex items-center gap-3 w-full h-12 text-[15px] text-danger"><Trash2 size={18} />{t('Delete trip')}</button>
      </Sheet>
    </div>
  );
}
