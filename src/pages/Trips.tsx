import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import TripCover from '../components/TripCover';
import { Btn, Empty } from '../components/ui';
import { fmtRange, plural } from '../lib/util';

export default function Trips() {
  const nav = useNavigate();
  const trips = useLiveQuery(() => db.trips.orderBy('createdAt').reverse().toArray());
  return (
    <div className="pb-nav pt-safe">
      <div className="h-14 flex items-center justify-between px-4"><h1 className="font-serif text-[26px] tracking-wide2">TRIPS</h1>
        <button aria-label="New trip" onClick={() => nav('/trips/new')} className="p-2 -mr-2"><Plus size={24} /></button></div>
      {trips && !trips.length ? <Empty title="Where to next?" body="Plan what to pack and which outfits to wear on your next trip." action={<Btn className="mx-auto" onClick={() => nav('/trips/new')}>Plan a trip</Btn>} /> : (
        <div className="px-4 space-y-8 pt-2">
          {(trips ?? []).map((t) => (
            <Link key={t.id} to={`/trips/${t.id}`} className="block">
              <TripCover trip={t} className="aspect-[16/10] w-full" />
              <div className="pt-3 flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-3xl leading-tight truncate">{t.name}</h2>
                <span className="text-[12px] text-mute shrink-0">{plural(t.itemIds.length, 'piece')} · {plural(t.outfitIds.length, 'outfit')}</span>
              </div>
              <div className="text-[13px] text-mute truncate">{[t.destination, fmtRange(t.startDate, t.endDate)].filter(Boolean).join(' · ')}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
