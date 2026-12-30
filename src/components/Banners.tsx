import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyUpdate, pwa } from '../lib/pwa';
import { useItems, useSetting } from '../db/hooks';
import { pref, setPref } from '../lib/store';
import { useT } from '../lib/i18n';

export const BACKUP_REMIND_DAYS = 30;

/** Update-available banner + gentle backup reminder. Both are dismissible and never block the app. */
export default function Banners() {
  const need = pwa.use((s) => s.needRefresh); const t = useT();
  const last = useSetting<number | undefined>('lastBackup', undefined);
  const items = useItems(); const nav = useNavigate();
  const [snooze, setSnooze] = useState<number>(pref('backupSnooze', 0));
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 1500); return () => clearTimeout(t); }, []);
  const stale = ready && (items?.length ?? 0) > 0 && (!last || Date.now() - last > BACKUP_REMIND_DAYS * 864e5) && Date.now() > snooze;
  if (need) return (
    <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-md z-[85] bg-ink text-paper text-[13px] px-4 pt-[calc(10px+env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-3 fade-in">
      <span>{t('A new version is available.')}</span><button onClick={() => applyUpdate()} className="underline underline-offset-2 font-medium">{t('Update now')}</button>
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
