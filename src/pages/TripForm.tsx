import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import { db } from '../db/schema';
import { saveTrip } from '../db/trips';
import { processImage } from '../lib/image';
import { Btn, Field, Header, inputCls, toast } from '../components/ui';
import { useBlobUrl } from '../db/hooks';
import { useT } from '../lib/i18n';

export default function TripForm() {
  const { id } = useParams(); const nav = useNavigate(); const t = useT(); const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(''); const [dest, setDest] = useState(''); const [a, setA] = useState(''); const [b, setB] = useState('');
  const [cover, setCover] = useState<Blob | null | undefined>(undefined); const [existing, setExisting] = useState<Blob>(); const [err, setErr] = useState('');
  useEffect(() => { if (id) db.trips.get(id).then((t) => { if (t) { setName(t.name); setDest(t.destination ?? ''); setA(t.startDate ?? ''); setB(t.endDate ?? ''); setExisting(t.cover); } }); }, [id]);
  const shown = cover === null ? undefined : cover ?? existing;
  const url = useBlobUrl(shown ? 'tf:' + shown.size + (id ?? 'new') : undefined, async () => shown);
  return (
    <div className="pb-32 fade-in">
      <Header title={id ? t('Edit trip') : t('New trip')} back={() => nav(-1)} />
      <div className="px-5 pt-5">
        <div className="eyebrow mb-2">{t('Cover image (optional)')}</div>
        <button onClick={() => file.current?.click()} className="relative w-full aspect-[16/10] bg-card flex items-center justify-center overflow-hidden mb-6">
          {url ? <img src={url} className="w-full h-full object-cover" alt="" /> : <span className="flex flex-col items-center gap-1 text-[12px] text-mute"><ImagePlus size={22} />{t('Add a cover photo')}</span>}
          {url && <span role="button" aria-label={t('Remove')} onClick={(e) => { e.stopPropagation(); setCover(null); }} className="absolute top-2 right-2 p-1.5 bg-paper/90"><X size={16} /></span>}
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setCover((await processImage(f, 1100, 300)).full); } catch { toast(t('Could not read this image')); } e.target.value = ''; }} />
        <Field label={t('Trip name *')}><input className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} placeholder={t('e.g. Milan weekend')} maxLength={60} />{err && <span className="text-danger text-[12.5px]">{err}</span>}</Field>
        <Field label={t('Destination')}><input className={inputCls} value={dest} onChange={(e) => setDest(e.target.value)} placeholder={t('City, country')} maxLength={60} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('From')}><input type="date" className={inputCls} value={a} onChange={(e) => { setA(e.target.value); if (b && e.target.value > b) setB(e.target.value); }} /></Field>
          <Field label={t('To')}><input type="date" className={inputCls} value={b} min={a} onChange={(e) => setB(e.target.value)} /></Field>
        </div>
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-paper border-t border-line px-5 pt-3 z-40" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <Btn className="w-full" onClick={async () => { if (!name.trim()) return setErr(t('Give your trip a name')); const tid = await saveTrip(id, { name, destination: dest, startDate: a, endDate: b, cover }); toast(id ? t('Trip updated') : t('Trip created')); nav(`/trips/${tid}`, { replace: true }); }}>{id ? t('Save changes') : t('Create trip')}</Btn>
      </div>
    </div>
  );
}
