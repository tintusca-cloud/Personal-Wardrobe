import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { useBlobUrl, useLookups } from '../db/hooks';
import { Chip, Empty } from '../components/ui';
import { plural } from '../lib/util';
import { useT } from '../lib/i18n';

export function Preview({ id, className = '' }: { id: string; className?: string }) {
  const url = useBlobUrl('pv:' + id, async () => (await db.previews.get(id))?.blob);
  return <div className={`bg-card overflow-hidden ${className}`}>{url && <img src={url} alt="" className="w-full h-full object-cover fade-in" />}</div>;
}

export default function Outfits() {
  const L = useLookups(); const t = useT(); const outfits = useLiveQuery(() => db.outfits.orderBy('updatedAt').reverse().toArray());
  const [occ, setOcc] = useState<string>(); const [fav, setFav] = useState(false);
  const shown = (outfits ?? []).filter((o) => (!occ || o.occasionIds.includes(occ)) && (!fav || o.favorite));
  return (
    <div className="pb-nav pt-safe">
      <div className="h-14 flex items-center justify-between px-4"><h1 className="font-serif text-[26px] tracking-wide2">{t('LOOKBOOK')}</h1>
        <button aria-label={t('Favourites')} onClick={() => setFav(!fav)} className="p-2"><Heart size={22} fill={fav ? 'currentColor' : 'none'} /></button></div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-4">
        <Chip className="h-8 text-[12.5px]" on={!occ} onClick={() => setOcc(undefined)}>{t('All occasions')}</Chip>
        {L.occasions.map((o) => <Chip key={o.id} className="h-8 text-[12.5px]" on={occ === o.id} onClick={() => setOcc(occ === o.id ? undefined : o.id)}>{o.name}</Chip>)}
      </div>
      {outfits && !outfits.length ? <Empty title={t('No outfits yet')} body={t('Style your first look on the Create tab.')} /> : !shown.length ? <Empty title={t('No matches')} body={t('No outfits for this filter.')} /> : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 px-4">
          {shown.map((o) => (
            <Link key={o.id} to={`/outfits/${o.id}`}>
              <div className="relative"><Preview id={o.id} className="aspect-[4/5]" />{!!o.favorite && <Heart size={16} fill="currentColor" className="absolute top-2 right-2" />}</div>
              <div className="text-[13.5px] mt-2 truncate">{o.name}</div>
              <div className="text-[11.5px] text-mute truncate">{o.occasionIds.map((x) => L.occById.get(x)?.name).filter(Boolean).join(' · ') || plural(o.pieces.length, 'piece')}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
