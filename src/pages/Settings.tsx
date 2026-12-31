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
import { MODELS, modelSrc, DEFAULT_MODEL, modelId as toModelId } from '../lib/models';
import { pref, setPref } from '../lib/store';
import { autoBgEnabled, bgReady, MODEL_MB, preloadBg, setAutoBg, type BgQuality } from '../lib/bgremoval';
import { useT } from '../lib/i18n';

const S = ({ t, children }: { t: string; children: React.ReactNode }) => <section className="mb-9"><div className="eyebrow mb-3">{t}</div>{children}</section>;
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between py-2.5 border-b border-line text-[14px]"><span className="text-mute">{k}</span><span className="text-right">{v}</span></div>;

export default function Settings() {
  const nav = useNavigate(); const t = useT(); const file = useRef<HTMLInputElement>(null);
  const last = useSetting<number | undefined>('lastBackup', undefined);
  const counts = useLiveQuery(async () => ({
    active: await db.items.where('archived').equals(0).count(), archived: await db.items.where('archived').equals(1).count(),
    outfits: await db.outfits.count(), trips: await db.trips.count(), sample: await db.items.filter((i) => !!i.sample).count(),
  }));
  const [est, setEst] = useState<{ usage?: number; quota?: number; persisted?: boolean }>({});
  const [offline, setOffline] = useState<boolean>();
  const flag = pwa.use((s) => s.offlineReady);
  const [busy, setBusy] = useState(''); const [pending, setPending] = useState<ParsedBackup>();
  const [model, setModel] = useState<string>(toModelId(pref<string>('model', DEFAULT_MODEL)));
  const [autoBg, setAuto] = useState(autoBgEnabled()); const [dl, setDl] = useState<{ q?: BgQuality; pct: number }>({ pct: 0 }); const [, bump] = useState(0);
  const download = async (q: BgQuality) => { setDl({ q, pct: 0 }); try { await preloadBg(q, (p) => setDl({ q, pct: p.pct })); toast(t('Model downloaded')); } catch (e) { toast((e as Error).message); } setDl({ pct: 0 }); bump((x) => x + 1); };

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
        try { await navigator.share({ files: [f], title: 'Wardrobe backup' }); toast(t('Backup ready — choose “Save to Files”')); }
        catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast(t('Backup saved: {a} items, {b} images', { a: c.items, b: c.images }));
      }
    } catch (e) { toast(t('Backup failed: ') + (e as Error).message); }
    setBusy('');
  }
  async function pick(f?: File) {
    if (!f) return;
    try { setPending(await parseBackup(f)); } catch (e) { toast((e as Error).message); }
    if (file.current) file.current.value = '';
  }
  async function restore(mode: 'merge' | 'replace') {
    if (!pending) return;
    if (mode === 'replace' && !(await confirmDialog(t('Replace everything?'), t('All wardrobe data currently on this device will be erased and replaced by the backup. This cannot be undone.'), t('Replace everything')))) return;
    setBusy('import');
    try {
      const r = await importBackup(pending, mode);
      toast(mode === 'merge' ? t('Merged: {a} added, {b} already here', { a: r.added, b: r.skipped }) : t('Wardrobe restored')); setPending(undefined);
    } catch (e) { toast(t('Restore failed: ') + (e as Error).message); }
    setBusy('');
  }
  const stale = !last || Date.now() - last > BACKUP_REMIND_DAYS * 864e5;

  return (
    <div className="pb-nav fade-in">
      <Header title={t('Settings')} back={() => nav(-1)} />
      <div className="px-5 pt-6">
        <S t={t('Backup & restore')}>
          <p className="text-[13px] text-mute mb-3">{t('Your wardrobe lives only on this phone. A backup is one file with everything — clothes, photos, outfits and trips. Save it to Files or iCloud Drive.')}</p>
          <div className={`text-[13px] mb-4 ${stale ? 'text-warn' : ''}`}>{t('Last backup: {d}', { d: last ? fmtDate(last) : t('never') })}</div>
          <div className="flex gap-3">
            <Btn className="flex-1" disabled={!!busy} onClick={doExport}><Download size={17} />{busy === 'export' ? t('Preparing…') : t('Back up')}</Btn>
            <Btn kind="line" className="flex-1" disabled={!!busy} onClick={() => file.current?.click()}><Upload size={17} />{t('Restore')}</Btn>
          </div>
          <input ref={file} type="file" accept=".zip,application/zip" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </S>
        <S t={t('Preferred Model')}>
          <div className="grid grid-cols-3 gap-2">
            {MODELS.map((m) => (
              <button key={m.id} onClick={() => { setModel(m.id); setPref('model', m.id); }} aria-pressed={model === m.id} className="text-left">
                <img src={modelSrc(m.id)} alt={t(m.label)} className={`w-full aspect-[2/3] object-contain bg-[#F1EEE8] ${model === m.id ? 'ring-2 ring-ink' : 'opacity-90'}`} />
                <div className="text-[11px] leading-tight mt-1">{t(m.label)}</div>
              </button>
            ))}
          </div>
          <p className="text-[12px] text-mute mt-3">{t('Clothes are fitted to the model’s body automatically. Colours and patterns stay exact; there is no draping or folds. Adjust any piece and it is remembered.')}</p>
        </S>
        <S t={t('Photos')}>
          <label className="flex items-center justify-between gap-4 mb-2 text-[14px]">
            <span>{t('Automatic background removal')}</span>
            <input type="checkbox" checked={autoBg} onChange={(e) => { setAutoBg(e.target.checked); setAuto(e.target.checked); }} className="w-5 h-5 accent-ink" />
          </label>
          <p className="text-[12px] text-mute mb-3">{t('Removes the background of new photos on your phone, with a preview before saving. Nothing is uploaded.')}</p>
          {(['fast', 'high'] as const).map((q) => (
            <Row key={q} k={`${q === 'fast' ? t('Standard model') : t('High-quality model')} (${MODEL_MB[q]} MB)`} v={bgReady(q) ? <span className="inline-flex items-center gap-1"><Check size={15} />{t('Ready')}</span>
              : <button className="underline underline-offset-2" disabled={!!dl.q} onClick={() => download(q)}>{dl.q === q ? t('Downloading… {pct}%', { pct: dl.pct }) : t('Download for offline use')}</button>} />
          ))}
        </S>
        <S t={t('Offline')}>
          <Row k={t('Ready to use offline')} v={offline === undefined ? '…' : offline ? <span className="inline-flex items-center gap-1"><Check size={15} />{t('Yes')}</span> : t('Not yet — open the app once while online')} />
          <p className="text-[12px] text-mute mt-2">{t('Adding, editing, outfits and trips all work without internet. Nothing is ever sent anywhere.')}</p>
        </S>
        <S t={t('Storage')}>
          <Row k={t('Used on this device')} v={est.usage != null ? fmtBytes(est.usage) : '—'} />
          <Row k={t('Available')} v={est.quota != null ? fmtBytes(est.quota) : '—'} />
          <Row k={t('Protected from clean-up')} v={est.persisted ? t('Yes') : t('Not guaranteed')} />
          <Row k={t('Clothes')} v={t('{a} active · {b} archived', { a: counts?.active ?? 0, b: counts?.archived ?? 0 })} />
          <Row k={t('Outfits · Trips')} v={`${counts?.outfits ?? 0} · ${counts?.trips ?? 0}`} />
          {!est.persisted && <button className="text-[13px] underline underline-offset-2 mt-3" onClick={async () => { const ok = await navigator.storage?.persist?.(); toast(ok ? t('Storage protected') : t('iOS decides this automatically — keep backups')); refresh(); }}>{t('Ask the phone to protect my data')}</button>}
        </S>
        <S t={t('Sample data')}>
          <p className="text-[13px] text-mute mb-3">{t('Demo clothes, outfits and a trip for exploring. They never mix with your own items and can be removed any time.')}</p>
          {counts?.sample
            ? <Btn kind="line" onClick={async () => { if (await confirmDialog(t('Remove sample data?'), t('Only the demo items, outfits and trip are removed. Your own items are not touched.'), t('Remove'), false)) { await removeSampleData(); toast(t('Sample data removed')); } }}>{t('Remove sample data')}</Btn>
            : <Btn kind="line" onClick={async () => { await loadSampleData(); toast(t('Sample data added')); }}>{t('Add sample data')}</Btn>}
        </S>
        <p className="text-[11.5px] text-soft">{t('WARDROBE · all data stays on this device')}</p>
      </div>
      <Sheet open={!!pending} onClose={() => setPending(undefined)} title={t('Restore backup')} footer={pending && (
        <div className="space-y-2">
          <Btn className="w-full" disabled={!!busy} onClick={() => restore('merge')}>{t('Merge with my wardrobe')}</Btn>
          <Btn kind="danger" className="w-full" disabled={!!busy} onClick={() => restore('replace')}>{t('Replace everything')}</Btn>
        </div>)}>
        {pending && <>
          <p className="text-[14px] mb-3">{t('Backup from {d}', { d: fmtDate(Date.parse(pending.summary.exportedAt)) })}</p>
          <Row k={t('Clothes')} v={pending.summary.items} /><Row k={t('Photos')} v={pending.summary.images} /><Row k={t('Outfits')} v={pending.summary.outfits} /><Row k={t('Trips')} v={pending.summary.trips} />
          <p className="text-[12.5px] text-mute mt-4">{t('Merge keeps what you have and adds anything missing (nothing is duplicated). Replace erases this device’s wardrobe first.')}</p>
        </>}
      </Sheet>
    </div>
  );
}
