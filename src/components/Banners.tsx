import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyUpdate, pwa } from '../lib/pwa';
import { useItems, useSetting } from '../db/hooks';
import { pref, setPref } from '../lib/store';
import { useT } from '../lib/i18n';

export const BACKUP_REMIND_DAYS = 30;

/** Update-available banner + gentle backup reminder. Both are dismissible and never block the app. */
export default function Banners() {
  const need = pwa.use((s) => s.needRefresh); const uName = pwa.use((s) => s.updateName); const uVer = pwa.use((s) => s.updateVersion); const t = useT();
  const [later, setLater] = useState(false);
  const last = useSetting<number | undefined>('lastBackup', undefined);
  const items = useItems(); const nav = useNavigate();
  const [snooze, setSnooze] = useState<number>(pref('backupSnooze', 0));
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 1500); return () => clearTimeout(t); }, []);
  const stale = ready && (items?.length ?? 0) > 0 && (!last || Date.now() - last > BACKUP_REMIND_DAYS * 864e5) && Date.now() > snooze;
  if (need && !later) return (
    <div className="fixed inset-0 z-[90] bg-ink/50 flex items-center justify-center p-6 fade-in" role="dialog" aria-modal="true" aria-label={t('New update available')}>
      <div className="bg-paper w-full max-w-sm p-6 text-center shadow-xl">
        <h2 className="font-serif text-3xl leading-tight">{t('New update available')}</h2>
        {(uName || uVer) && <p className="text-[14px] mt-3">{uName}{uVer && <span className="block text-[12px] text-mute mt-1">{t('Version')} {uVer}</span>}</p>}
        <p className="text-[12.5px] text-mute mt-3">{t('Your wardrobe, outfits and trips stay exactly as they are.')}</p>
        <button onClick={() => applyUpdate()} className="mt-5 w-full h-12 bg-ink text-paper text-[14px] tracking-wide">{t('Update')}</button>
        <button onClick={() => setLater(true)} className="mt-2 w-full h-10 text-[13px] text-mute">{t('Later')}</button>
      </div>
    </div>
  );
  if (!stale) return null;
  return (
    <div className="fixed left-1/2 -translate-x-1/2 w-full max-w-md bottom-[calc(76px+env(safe-area-inset-bottom))] z-[45] px-4 fade-in">
      <div className="bg-card border border-line text-[12.5px] px-3 py-2.5 flex items-center justify-between gap-3">
        <span>{last ? t('It has been a while since your last backup.') : t('You haven’t backed up your wardrobe yet.')}</span>
        <span className="flex gap-3 shrink-0"><button className="underline underline-offset-2" onClick={() => nav('/settings')}>{t('Back up')}</button>
          <button aria-label={t('Dismiss')} onClick={() => { const t = Date.now() + 7 * 864e5; setPref('backupSnooze', t); setSnooze(t); }} className="text-mute">✕</button></span>
      </div>
    </div>
  );
}
