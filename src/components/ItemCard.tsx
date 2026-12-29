import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { Item } from '../db/schema';
import { useLookups } from '../db/hooks';
import Img from './Img';

export default function ItemCard({ item, compact, selecting, selected, onSelect }: { item: Item; compact?: boolean; selecting?: boolean; selected?: boolean; onSelect?: () => void }) {
  const L = useLookups();
  const brand = item.brandId ? L.brandById.get(item.brandId)?.name : undefined;
  const title = item.name || L.catById.get(item.subcategoryId ?? item.categoryId)?.name || 'Item';
  const loc = L.locById.get(item.locationId)?.name;
  const body = (
    <>
      <div className="relative">
        <Img imageId={item.mainImageId} className="aspect-[3/4] w-full" alt={title} />
        {selecting && (
          <span className={`absolute top-2 right-2 w-6 h-6 rounded-full border flex items-center justify-center ${selected ? 'bg-ink border-ink text-paper' : 'bg-paper/80 border-soft'}`}>
            {selected && <Check size={14} />}
          </span>
        )}
      </div>
      <div className={compact ? 'pt-1.5' : 'pt-2.5'}>
        {brand && <div className="eyebrow truncate">{brand}</div>}
        <div className={`truncate ${compact ? 'text-[12px]' : 'text-[13.5px]'} mt-0.5`}>{title}</div>
        {!compact && <div className="text-[11.5px] text-mute mt-0.5 truncate">{[item.size, loc].filter(Boolean).join(' · ')}</div>}
      </div>
    </>
  );
  return selecting
    ? <button onClick={onSelect} className="text-left block w-full">{body}</button>
    : <Link to={`/item/${item.id}`} className="block">{body}</Link>;
}
