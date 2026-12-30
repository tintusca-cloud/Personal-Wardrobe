import { useState } from 'react';
import { Btn, Chip, Sheet, toast } from './ui';
import { useLookups } from '../db/hooks';
import { archiveItems, moveItems } from '../db/repo';
import { ARCHIVE_REASONS } from '../db/seed';
import { plural } from '../lib/util';
import { useT } from '../lib/i18n';

export function LocationSheet({ open, ids, onClose, onDone }: { open: boolean; ids: string[]; onClose: () => void; onDone?: () => void }) {
  const L = useLookups(); const t = useT();
  return (
    <Sheet open={open} onClose={onClose} title={t('Move to location')}>
      <p className="text-[13px] text-mute mb-4">{ids.length === 1 ? t('Where is this piece physically stored now?') : t('Where are these {n} pieces physically stored now?', { n: ids.length })}</p>
      <div className="space-y-2">
        {L.locations.map((l) => (
          <button key={l.id} className="w-full h-12 border border-line text-left px-4 text-[15px]" onClick={async () => { await moveItems(ids, l.id); toast(t('{n} items moved to {loc}', { n: ids.length, loc: l.name })); onDone?.(); onClose(); }}>{l.name}</button>
        ))}
      </div>
    </Sheet>
  );
}

export function ArchiveSheet({ open, ids, onClose, onDone }: { open: boolean; ids: string[]; onClose: () => void; onDone?: () => void }) {
  const [reason, setReason] = useState<string>(); const t = useT();
  return (
    <Sheet open={open} onClose={onClose} title={t('Archive')} footer={
      <Btn className="w-full" onClick={async () => { await archiveItems(ids, reason); toast(t('{n} items archived', { n: ids.length })); setReason(undefined); onDone?.(); onClose(); }}>{t('Archive {n} pieces', { n: ids.length })}</Btn>}>
      <p className="text-[13px] text-mute mb-4">{t('Archived pieces stay in their location with all details and saved outfits. You can restore them anytime.')}</p>
      <div className="eyebrow mb-2">{t('Reason (optional)')}</div>
      <div className="flex flex-wrap gap-2">{ARCHIVE_REASONS.map((r) => <Chip key={r} on={reason === r} onClick={() => setReason(reason === r ? undefined : r)}>{t(r)}</Chip>)}</div>
    </Sheet>
  );
}
