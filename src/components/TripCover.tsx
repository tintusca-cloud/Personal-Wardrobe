import { useBlobUrl } from '../db/hooks';
import { db } from '../db/schema';
import type { Trip } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';
import Img from './Img';

/** Cover photo if set, otherwise a 2x2 collage of the first pieces packed. */
export default function TripCover({ trip, className = '' }: { trip: Trip; className?: string }) {
  const url = useBlobUrl(trip.cover ? `trip:${trip.id}:${trip.updatedAt}` : undefined, async () => trip.cover);
  const firsts = useLiveQuery(async () => (await db.items.bulkGet(trip.itemIds.slice(0, 4))).filter(Boolean).map((i) => i!.mainImageId), [trip.itemIds.join(',')]) ?? [];
  if (trip.cover) return <div className={`bg-card overflow-hidden ${className}`}>{url && <img src={url} alt="" className="w-full h-full object-cover fade-in" />}</div>;
  return (
    <div className={`bg-card grid grid-cols-2 grid-rows-2 gap-px overflow-hidden ${className}`}>
      {[0, 1, 2, 3].map((i) => (firsts[i] ? <Img key={i} imageId={firsts[i]} className="w-full h-full" /> : <div key={i} />))}
    </div>
  );
}
