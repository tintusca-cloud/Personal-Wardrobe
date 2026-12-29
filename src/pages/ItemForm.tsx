import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Camera, ImagePlus, Pencil, Star, Trash2, X } from 'lucide-react';
import { db } from '../db/schema';
import { useLookups } from '../db/hooks';
import { saveItem, type ImageDraft } from '../db/repo';
import { processImage, retainUrl, releaseUrl } from '../lib/image';
import { Btn, Chip, Field, Header, inputCls, toast, confirmDialog } from '../components/ui';
import ImageEditor from '../components/ImageEditor';
import { SEASONS, UNSPECIFIED } from '../db/seed';
import { normKey, tidy, uid } from '../lib/util';

const SIZE_GROUPS: Record<string, string[]> = {
  Letter: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size'],
  UK: ['UK 4', 'UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18'],
  EU: ['EU 34', 'EU 36', 'EU 38', 'EU 40', 'EU 42', 'EU 44', 'EU 46'],
  'Shoes EU': ['EU 35', 'EU 36', 'EU 37', 'EU 38', 'EU 39', 'EU 40', 'EU 41', 'EU 42'],
};
interface Draft extends ImageDraft { }
interface MatRow { name: string; percent: string }

export default function ItemForm() {
  const { id } = useParams(); const nav = useNavigate(); const L = useLookups();
  const editing = !!id;
  const [imgs, setImgs] = useState<Draft[]>([]); const [main, setMain] = useState<string>();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [name, setName] = useState(''); const [cat, setCat] = useState(''); const [sub, setSub] = useState('');
  const [brand, setBrand] = useState(''); const [brandFocus, setBrandFocus] = useState(false);
  const [size, setSize] = useState(''); const [sizeTab, setSizeTab] = useState('Letter');
  const [colors, setColors] = useState<string[]>([]); const [mats, setMats] = useState<MatRow[]>([]);
  const [loc, setLoc] = useState(UNSPECIFIED); const [seasons, setSeasons] = useState<string[]>([]); const [notes, setNotes] = useState('');
  const [meta, setMeta] = useState<{ createdAt?: number; archived?: 0 | 1; archivedAt?: number; archiveReason?: string; sample?: boolean }>({});
  const [errors, setErrors] = useState<{ img?: string; cat?: string }>({});
  const [editor, setEditor] = useState<Draft>(); const [saving, setSaving] = useState(false); const [loaded, setLoaded] = useState(!editing);
  const [addColor, setAddColor] = useState(false); const [cName, setCName] = useState(''); const [cHex, setCHex] = useState('#8b6f4e');
  const lib = useRef<HTMLInputElement>(null); const camera = useRef<HTMLInputElement>(null);

  const url = (d: Draft) => { const k = 'form:' + d.id; return retainUrl(k, d.thumb); };
  useEffect(() => { setUrls(Object.fromEntries(imgs.map((d) => [d.id, url(d)]))); return () => imgs.forEach((d) => releaseUrl('form:' + d.id)); }, [imgs]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const it = await db.items.get(id); if (!it) { nav('/', { replace: true }); return; }
      const ims = await db.images.where('itemId').equals(id).toArray();
      setImgs(ims.sort((a, b) => a.order - b.order).map((i) => ({ id: i.id, full: i.full, thumb: i.thumb, w: i.w, h: i.h, hasAlpha: i.hasAlpha, dirty: false })));
      setMain(it.mainImageId); setName(it.name); setCat(it.categoryId); setSub(it.subcategoryId ?? '');
      setBrand((await db.brands.get(it.brandId ?? ''))?.name ?? ''); setSize(it.size ?? ''); setColors(it.colorIds);
      setMats(await Promise.all(it.materials.map(async (m) => ({ name: (await db.materials.get(m.materialId))?.name ?? '', percent: m.percent != null ? String(m.percent) : '' }))));
      setLoc(it.locationId); setSeasons(it.seasons); setNotes(it.notes ?? '');
      setMeta({ createdAt: it.createdAt, archived: it.archived, archivedAt: it.archivedAt, archiveReason: it.archiveReason, sample: it.sample });
      setLoaded(true);
    })();
  }, [id, nav]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const out: Draft[] = [];
    for (const f of Array.from(files)) {
      try { out.push({ id: uid(), dirty: true, ...(await processImage(f)) }); } catch { toast(`Could not read “${f.name}”. Try a JPEG or PNG.`); }
    }
    if (out.length) { setImgs((x) => [...x, ...out]); setMain((m) => m ?? out[0].id); setErrors((e) => ({ ...e, img: undefined })); }
    if (lib.current) lib.current.value = ''; if (camera.current) camera.current.value = '';
  }
  const brandSugg = brand.trim() ? L.brands.filter((b) => normKey(b.name).includes(normKey(brand)) && normKey(b.name) !== normKey(brand)).slice(0, 5) : [];
  const dupBrand = L.brands.find((b) => normKey(b.name) === normKey(brand));
  const toggle = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);

  async function submit(another: boolean) {
    const e: typeof errors = {};
    if (!imgs.length) e.img = 'Add at least one photo'; if (!cat) e.cat = 'Choose a category';
    setErrors(e); if (e.img || e.cat) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const total = mats.filter((m) => m.percent).reduce((s, m) => s + (+m.percent || 0), 0);
    if (total > 100 && !(await confirmDialog('Material adds up to ' + total + '%', 'Save anyway?', 'Save anyway', false))) return;
    setSaving(true);
    try {
      const itemId = id ?? uid();
      await saveItem({
        id: itemId, name, categoryId: cat, subcategoryId: sub || undefined, brandName: brand, size: tidy(size) || undefined, colorIds: colors,
        materialInputs: mats.filter((m) => tidy(m.name)).map((m) => ({ name: m.name, percent: m.percent === '' ? undefined : Math.min(100, Math.max(0, +m.percent)) })),
        locationId: loc, seasons, notes: notes.trim() || undefined, mainImageId: main, ...meta,
      }, imgs);
      toast(editing ? 'Changes saved' : 'Added to your wardrobe');
      if (another) { setImgs([]); setMain(undefined); setName(''); setBrand(''); setSize(''); setColors([]); setMats([]); setNotes(''); window.scrollTo({ top: 0 }); }
      else nav(`/item/${itemId}`, { replace: true });
    } catch (err) { toast('Could not save: ' + (err as Error).message); } finally { setSaving(false); }
  }
  if (!loaded) return <div className="p-8 text-mute">Loading…</div>;
  const subs = cat ? L.subsOf(cat) : [];
  const sizeChoices = SIZE_GROUPS[sizeTab] ?? [];

  return (
    <div className="pb-40 fade-in">
      <Header title={editing ? 'Edit item' : 'New item'} back={() => nav(-1)} />
      <div className="px-5 pt-5">
        <div className="eyebrow mb-2">Photos</div>
        <div className="grid grid-cols-3 gap-2">
          {imgs.map((d) => (
            <div key={d.id} className="relative aspect-[3/4] bg-card flex items-center justify-center">
              {urls[d.id] && <img src={urls[d.id]} className="w-full h-full object-contain" alt="" />}
              <button aria-label="Set as main image" onClick={() => setMain(d.id)} className={`absolute top-1 left-1 p-1 ${main === d.id ? 'bg-ink text-paper' : 'bg-paper/80'}`}><Star size={13} fill={main === d.id ? 'currentColor' : 'none'} /></button>
              <button aria-label="Edit image" onClick={() => setEditor(d)} className="absolute bottom-1 left-1 p-1 bg-paper/80"><Pencil size={13} /></button>
              <button aria-label="Remove image" onClick={() => { setImgs(imgs.filter((x) => x.id !== d.id)); if (main === d.id) setMain(imgs.find((x) => x.id !== d.id)?.id); }} className="absolute top-1 right-1 p-1 bg-paper/80"><Trash2 size={13} /></button>
            </div>
          ))}
          <button onClick={() => lib.current?.click()} className={`aspect-[3/4] border border-dashed flex flex-col items-center justify-center gap-1 text-[12px] text-mute ${errors.img ? 'border-danger text-danger' : 'border-soft'}`}><ImagePlus size={22} />Library</button>
          <button onClick={() => camera.current?.click()} className="aspect-[3/4] border border-dashed border-soft flex flex-col items-center justify-center gap-1 text-[12px] text-mute"><Camera size={22} />Camera</button>
        </div>
        {errors.img && <p className="text-danger text-[12.5px] mt-1.5">{errors.img}</p>}
        <p className="text-[11.5px] text-mute mt-2 mb-6">PNG cut-outs keep their transparent background. ★ marks the main image.</p>
        <input ref={lib} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files)} />

        <Field label="Category *">
          <div className="flex flex-wrap gap-2">{L.roots.map((c) => <Chip key={c.id} on={cat === c.id} onClick={() => { setCat(c.id); setSub(''); setErrors((x) => ({ ...x, cat: undefined })); }}>{c.name}</Chip>)}</div>
          {errors.cat && <p className="text-danger text-[12.5px] mt-1.5">{errors.cat}</p>}
        </Field>
        {subs.length > 0 && <Field label="Subcategory"><div className="flex flex-wrap gap-2">{subs.map((s) => <Chip key={s.id} on={sub === s.id} onClick={() => setSub(sub === s.id ? '' : s.id)}>{s.name}</Chip>)}</div></Field>}
        <Field label="Item name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wool overcoat" maxLength={80} /></Field>
        <Field label="Brand" hint={dupBrand && dupBrand.name !== tidy(brand) ? `Will use existing “${dupBrand.name}”` : undefined}>
          <div className="relative">
            <input className={inputCls} value={brand} onChange={(e) => setBrand(e.target.value)} onFocus={() => setBrandFocus(true)} onBlur={() => setTimeout(() => setBrandFocus(false), 150)} placeholder="Type to search or add" autoCapitalize="words" maxLength={60} />
            {brandFocus && brandSugg.length > 0 && <ul className="absolute z-10 left-0 right-0 bg-paper border border-line shadow-sm">{brandSugg.map((b) => <li key={b.id}><button type="button" className="w-full text-left px-3 h-11 text-[15px]" onMouseDown={() => setBrand(b.name)} onTouchStart={() => setBrand(b.name)}>{b.name}</button></li>)}</ul>}
          </div>
        </Field>
        <Field label="Size">
          <div className="flex gap-4 mb-2 text-[12.5px]">{Object.keys(SIZE_GROUPS).map((g) => <button key={g} onClick={() => setSizeTab(g)} className={sizeTab === g ? 'underline underline-offset-4 font-medium' : 'text-mute'}>{g}</button>)}</div>
          <div className="flex flex-wrap gap-2 mb-2">{sizeChoices.map((s) => <Chip key={s} on={size === s} onClick={() => setSize(size === s ? '' : s)}>{s}</Chip>)}</div>
          <input className={inputCls} value={size} onChange={(e) => setSize(e.target.value)} placeholder="Or custom: W28 L30, 38.5, …" maxLength={30} />
        </Field>
        <Field label="Colours">
          <div className="flex flex-wrap gap-3">
            {L.colors.map((c) => (
              <button key={c.id} type="button" aria-label={c.name} aria-pressed={colors.includes(c.id)} onClick={() => setColors(toggle(colors, c.id))} className="flex flex-col items-center gap-1 w-12">
                <i className={`w-8 h-8 rounded-full border ${colors.includes(c.id) ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper border-transparent' : 'border-line'}`} style={{ background: c.hex }} />
                <span className="text-[10px] text-mute truncate w-full text-center">{c.name}</span>
              </button>
            ))}
            <button type="button" onClick={() => setAddColor(!addColor)} className="w-12 flex flex-col items-center gap-1"><i className="w-8 h-8 rounded-full border border-dashed border-soft flex items-center justify-center text-mute not-italic">+</i><span className="text-[10px] text-mute">Custom</span></button>
          </div>
          {addColor && (
            <div className="flex gap-2 mt-3 items-center">
              <input type="color" value={cHex} onChange={(e) => setCHex(e.target.value)} className="w-11 h-11 p-0 border-0 bg-transparent" aria-label="Colour" />
              <input className={inputCls} value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Colour name" />
              <Btn className="!h-11" onClick={async () => {
                const n = tidy(cName); if (!n) return toast('Name the colour');
                const ex = L.colors.find((c) => normKey(c.name) === normKey(n)); if (ex) { setColors([...new Set([...colors, ex.id])]); setAddColor(false); return; }
                const cid = uid(); await db.colors.add({ id: cid, name: n, hex: cHex, order: 100 + L.colors.length, custom: true });
                setColors([...colors, cid]); setCName(''); setAddColor(false);
              }}>Add</Btn>
            </div>
          )}
        </Field>
        <Field label="Material composition" hint="Percentages are optional.">
          {mats.map((m, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input className={inputCls} list="materials-list" value={m.name} onChange={(e) => setMats(mats.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Cotton" />
              <input className={inputCls + ' !w-20 text-center'} inputMode="numeric" value={m.percent} onChange={(e) => setMats(mats.map((x, j) => (j === i ? { ...x, percent: e.target.value.replace(/\D/g, '').slice(0, 3) } : x)))} placeholder="%" />
              <button aria-label="Remove material" onClick={() => setMats(mats.filter((_, j) => j !== i))} className="px-2"><X size={18} /></button>
            </div>
          ))}
          <datalist id="materials-list">{L.materials.map((m) => <option key={m.id} value={m.name} />)}</datalist>
          <button type="button" className="text-[13px] underline underline-offset-2" onClick={() => setMats([...mats, { name: '', percent: '' }])}>+ Add material</button>
        </Field>
        <Field label="Physical location"><div className="flex flex-wrap gap-2">{L.locations.map((l) => <Chip key={l.id} on={loc === l.id} onClick={() => setLoc(l.id)}>{l.name}</Chip>)}</div></Field>
        <Field label="Season"><div className="flex flex-wrap gap-2">{SEASONS.map((s) => <Chip key={s} on={seasons.includes(s)} onClick={() => setSeasons(toggle(seasons, s))}>{s}</Chip>)}</div></Field>
        <Field label="Notes"><textarea className={inputCls + ' !h-24 py-2'} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Care, fit, where you bought it…" /></Field>
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-paper border-t border-line px-5 pt-3 z-40 flex gap-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        {!editing && <Btn kind="line" className="flex-1" disabled={saving} onClick={() => submit(true)}>Save + add another</Btn>}
        <Btn className="flex-1" disabled={saving} onClick={() => submit(false)}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save item'}</Btn>
      </div>
      {editor && <ImageEditor blob={editor.full} onCancel={() => setEditor(undefined)} onApply={(p) => { setImgs(imgs.map((d) => (d.id === editor.id ? { ...d, ...p, dirty: true } : d))); setEditor(undefined); }} />}
    </div>
  );
}
