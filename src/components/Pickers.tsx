import { useState } from 'react';
import { Btn, Chip, Sheet, toast } from './ui';
import { useLookups } from '../db/hooks';
import { archiveItems, moveItems } from '../db/repo';
import { ARCHIVE_REASONS } from '../db/seed';
import { plural } from '../lib/util';

export function LocationSheet({ open, ids, onClose, onDone }: { open: boolean; ids: string[]; onClose: () => void; onDone?: () => void }) {
  const L = useLookups();
  return (
    <Sheet open={open} onClose={onClose} title="Move to location">
      <p className="text-[13px] text-mute mb-4">Where {ids.length === 1 ? 'is this piece' : `are these ${ids.length} pieces`} physically stored now?</p>
      <div className="space-y-2">
        {L.locations.map((l) => (
          <button key={l.id} className="w-full h-12 border border-line text-left px-4 text-[15px]" onClick={async () => { await moveItems(ids, l.id); toast(`${plural(ids.length, 'item')} moved to ${l.name}`); onDone?.(); onClose(); }}>{l.name}</button>
        ))}
      </div>
    </Sheet>
  );
}

export function ArchiveSheet({ open, ids, onClose, onDone }: { open: boolean; ids: string[]; onClose: () => void; onDone?: () => void }) {
  const [reason, setReason] = useState<string>();
  return (
    <Sheet open={open} onClose={onClose} title="Archive" footer={
      <Btn className="w-full" onClick={async () => { await archiveItems(ids, reason); toast(`${plural(ids.length, 'item')} archived`); setReason(undefined); onDone?.(); onClose(); }}>Archive {plural(ids.length, 'piece')}</Btn>}>
      <p className="text-[13px] text-mute mb-4">Archived pieces stay in their location with all details and saved outfits. You can restore them anytime.</p>
      <div className="eyebrow mb-2">Reason (optional)</div>
      <div className="flex flex-wrap gap-2">{ARCHIVE_REASONS.map((r) => <Chip key={r} on={reason === r} onClick={() => setReason(reason === r ? undefined : r)}>{r}</Chip>)}</div>
    </Sheet>
  );
}
