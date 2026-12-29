import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download, Upload } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { useSetting } from '../db/hooks';
import { exportBackup, importBackup, parseBackup, type ParsedBackup } from '../db/backup';
import { loadSampleData, removeSampleData } from '../db/sample';
import { offlineCacheReady, pwa } from '../lib/pwa';
import { Btn, Header, Sheet, confirmDialog, toast } from '../components/ui';
import { fmtBytes, fmtDate, plural } from '../lib/util';
import { BACKUP_REMIND_DAYS } from '../components/Banners';

const S = ({ t, children }: { t: string; children: React.ReactNode }) => <section className="mb-9"><div className="eyebrow mb-3">{t}</div>{children}</section>;
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between py-2.5 border-b border-line text-[14px]"><span className="text-mute">{k}</span><span className="text-right">{v}</span></div>;

export default function Settings() {
  const nav = useNavigate(); const file = useRef<HTMLInputElement>(null);
  const last = useSetting<number | undefined>('lastBackup', undefined);
  const counts = useLiveQuery(async () => ({
    active: await db.items.where('archived').equals(0).count(), archived: await db.items.where('archived').equals(1).count(),
    outfits: await db.outfits.count(), trips: await db.trips.count(), sample: await db.items.filter((i) => !!i.sample).count(),
  }));
  const [est, setEst] = useState<{ usage?: number; quota?: number; persisted?: boolean }>({});
  const [offline, setOffline] = useState<boolean>();
  const flag = pwa.use((s) => s.offlineReady);
  const [busy, setBusy] = useState(''); const [pending, setPending] = useState<ParsedBackup>();

  const refresh = async () => {
    const e = await navigator.storage?.estimate?.(); const persisted = await navigator.storage?.persisted?.();
    setEst({ usage: e?.usage, quota: e?.quota, persisted });
  };
  useEffect(() => { refresh(); offlineCacheReady().then(setOffline); }, [flag]);

  async function doExport() {
    setBusy('export');
    try {
      const { blob, filename, counts: c } = await exportBackup();
      const f = new File([blob], filename, { type: 'application/zip' });
      if (navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f], title: 'Wardrobe backup' }); toast('Backup ready — choose “Save to Files”'); }
        catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast(`Backup saved: ${plural(c.items, 'item')}, ${plural(c.images, 'image')}`);
      }
    } catch (e) { toast('Backup failed: ' + (e as Error).message); }
    setBusy('');
  }
  async function pick(f?: File) {
    if (!f) return;
    try { setPending(await parseBackup(f)); } catch (e) { toast((e as Error).message); }
    if (file.current) file.current.value = '';
  }
  async function restore(mode: 'merge' | 'replace') {
    if (!pending) return;
    if (mode === 'replace' && !(await confirmDialog('Replace everything?', 'All wardrobe data currently on this device will be erased and replaced by the backup. This cannot be undone.', 'Replace everything'))) return;
    setBusy('import');
    try {
      const r = await importBackup(pending, mode);
      toast(mode === 'merge' ? `Merged: ${r.added} added, ${r.skipped} already here` : 'Wardrobe restored'); setPending(undefined);
    } catch (e) { toast('Restore failed: ' + (e as Error).message); }
    setBusy('');
  }
  const stale = !last || Date.now() - last > BACKUP_REMIND_DAYS * 864e5;

  return (
    <div className="pb-nav fade-in">
      <Header title="Settings" back={() => nav(-1)} />
      <div className="px-5 pt-6">
        <S t="Backup & restore">
          <p className="text-[13px] text-mute mb-3">Your wardrobe lives only on this phone. A backup is one file with everything — clothes, photos, outfits and trips. Save it to Files or iCloud Drive.</p>
          <div className={`text-[13px] mb-4 ${stale ? 'text-warn' : ''}`}>Last backup: {last ? fmtDate(last) : 'never'}</div>
          <div className="flex gap-3">
            <Btn className="flex-1" disabled={!!busy} onClick={doExport}><Download size={17} />{busy === 'export' ? 'Preparing…' : 'Back up'}</Btn>
            <Btn kind="line" className="flex-1" disabled={!!busy} onClick={() => file.current?.click()}><Upload size={17} />Restore</Btn>
          </div>
          <input ref={file} type="file" accept=".zip,application/zip" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </S>
        <S t="Offline">
          <Row k="Ready to use offline" v={offline === undefined ? '…' : offline ? <span className="inline-flex items-center gap-1"><Check size={15} />Yes</span> : 'Not yet — open the app once while online'} />
          <p className="text-[12px] text-mute mt-2">Adding, editing, outfits and trips all work without internet. Nothing is ever sent anywhere.</p>
        </S>
        <S t="Storage">
          <Row k="Used on this device" v={est.usage != null ? fmtBytes(est.usage) : '—'} />
          <Row k="Available" v={est.quota != null ? fmtBytes(est.quota) : '—'} />
          <Row k="Protected from clean-up" v={est.persisted ? 'Yes' : 'Not guaranteed'} />
          <Row k="Clothes" v={`${counts?.active ?? 0} active · ${counts?.archived ?? 0} archived`} />
          <Row k="Outfits · Trips" v={`${counts?.outfits ?? 0} · ${counts?.trips ?? 0}`} />
          {!est.persisted && <button className="text-[13px] underline underline-offset-2 mt-3" onClick={async () => { const ok = await navigator.storage?.persist?.(); toast(ok ? 'Storage protected' : 'iOS decides this automatically — keep backups'); refresh(); }}>Ask the phone to protect my data</button>}
        </S>
        <S t="Sample data">
          <p className="text-[13px] text-mute mb-3">Demo clothes, outfits and a trip for exploring. They never mix with your own items and can be removed any time.</p>
          {counts?.sample
            ? <Btn kind="line" onClick={async () => { if (await confirmDialog('Remove sample data?', 'Only the demo items, outfits and trip are removed. Your own items are not touched.', 'Remove', false)) { await removeSampleData(); toast('Sample data removed'); } }}>Remove sample data</Btn>
            : <Btn kind="line" onClick={async () => { await loadSampleData(); toast('Sample data added'); }}>Add sample data</Btn>}
        </S>
        <p className="text-[11.5px] text-soft">WARDROBE · all data stays on this device</p>
      </div>
      <Sheet open={!!pending} onClose={() => setPending(undefined)} title="Restore backup" footer={pending && (
        <div className="space-y-2">
          <Btn className="w-full" disabled={!!busy} onClick={() => restore('merge')}>Merge with my wardrobe</Btn>
          <Btn kind="danger" className="w-full" disabled={!!busy} onClick={() => restore('replace')}>Replace everything</Btn>
        </div>)}>
        {pending && <>
          <p className="text-[14px] mb-3">Backup from {fmtDate(Date.parse(pending.summary.exportedAt))}</p>
          <Row k="Clothes" v={pending.summary.items} /><Row k="Photos" v={pending.summary.images} /><Row k="Outfits" v={pending.summary.outfits} /><Row k="Trips" v={pending.summary.trips} />
          <p className="text-[12.5px] text-mute mt-4"><b>Merge</b> keeps what you have and adds anything missing (nothing is duplicated). <b>Replace</b> erases this device’s wardrobe first.</p>
        </>}
      </Sheet>
    </div>
  );
}
