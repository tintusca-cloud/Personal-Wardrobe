import { useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveRestore, Archive as ArchiveIcon, LayoutGrid, MapPin, Menu, Rows3, Search, SlidersHorizontal, X } from 'lucide-react';
import { useItems, useLookups } from '../db/hooks';
import ItemCard from './ItemCard';
import Drawer from './Drawer';
import { ArchiveSheet, LocationSheet } from './Pickers';
import { Btn, Chip, Empty, Sheet, toast, useDebounced } from './ui';
import { activeCount, applyFilters, emptyFilters, type Filters, type Sort } from '../lib/filters';
import { pref, setPref } from '../lib/store';
import { SEASONS } from '../db/seed';
import { unarchiveItems } from '../db/repo';
import { loadSampleData } from '../db/sample';
import { plural } from '../lib/util';
import { useNavigate } from 'react-router-dom';
import { useT } from '../lib/i18n';

const SORTS: [Sort, string][] = [['new', 'Recently added'], ['old', 'Oldest added'], ['brand', 'Brand'], ['name', 'Item name']];

export default function ItemBrowser({ archive }: { archive?: boolean }) {
  const L = useLookups(); const nav = useNavigate(); const t = useT();
  const items = useItems(archive ? 1 : 0);
  const [f, setF] = useState<Filters>(emptyFilters());
  const [sort, setSort] = useState<Sort>(pref('sort', 'new'));
  const [compact, setCompact] = useState<boolean>(pref('compact', false));
  const [menu, setMenu] = useState(false); const [filt, setFilt] = useState(false); const [sortOpen, setSortOpen] = useState(false);
  const [sel, setSel] = useState<Set<string> | null>(null);
  const [moveOpen, setMoveOpen] = useState(false); const [arcOpen, setArcOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(60);
  const dq = useDebounced(f.q, 150);

  const names = useMemo(() => ({
    brand: (id?: string) => (id ? L.brandById.get(id)?.name ?? '' : ''), cat: (id?: string) => (id ? L.catById.get(id)?.name ?? '' : ''),
    loc: (id?: string) => (id ? L.locById.get(id)?.name ?? '' : ''), color: (id: string) => L.colorById.get(id)?.name ?? '', mat: (id: string) => L.materialById.get(id)?.name ?? '',
  }), [L]);
  const shown = useMemo(() => applyFilters(items ?? [], { ...f, q: dq }, sort, names), [items, f, dq, sort, names]);
  useEffect(() => setLimit(60), [f, sort]);

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLimit((l) => l + 60), { rootMargin: '600px' });
    io.observe(el); return () => io.disconnect();
  }, [shown.length]);

  // Facet options from the items in this view
  const facets = useMemo(() => {
    const s = (a: (string | undefined)[]) => [...new Set(a.filter(Boolean) as string[])];
    const it = items ?? [];
    return { brands: s(it.map((i) => i.brandId)), sizes: s(it.map((i) => i.size)).sort(), colors: s(it.flatMap((i) => i.colorIds)), materials: s(it.flatMap((i) => i.materials.map((m) => m.materialId))) };
  }, [items]);

  const toggle = (k: 'brands' | 'sizes' | 'materials' | 'colors' | 'locations' | 'seasons', v: string) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const n = activeCount(f);
  const selIds = [...(sel ?? [])];
  const chips: { label: string; off: () => void }[] = [
    ...f.brands.map((v) => ({ label: names.brand(v), off: () => toggle('brands', v) })), ...f.sizes.map((v) => ({ label: t('Size') + ' ' + v, off: () => toggle('sizes', v) })),
    ...f.materials.map((v) => ({ label: names.mat(v), off: () => toggle('materials', v) })), ...f.colors.map((v) => ({ label: names.color(v), off: () => toggle('colors', v) })),
    ...f.seasons.map((v) => ({ label: t(v), off: () => toggle('seasons', v) })), ...f.locations.map((v) => ({ label: names.loc(v), off: () => toggle('locations', v) })),
  ];
  const title = archive ? t('Archive') : names.cat(f.subcategoryId ?? f.categoryId) || t('All clothing');
  const FS = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mb-6"><div className="eyebrow mb-2">{title}</div><div className="flex flex-wrap gap-2">{children}</div></div>;

  return (
    <div className={sel ? 'pb-[calc(150px+env(safe-area-inset-bottom))]' : 'pb-nav'}>
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur pt-safe">
        <div className="flex items-center justify-between h-14 px-4">
          <button onClick={() => setMenu(true)} aria-label={t('Open menu')} className="p-2 -ml-2"><Menu size={24} /></button>
          <h1 className="font-serif text-[26px] tracking-wide2">{archive ? t('ARCHIVE') : t('WARDROBE')}</h1>
          <button onClick={() => { setCompact(!compact); setPref('compact', !compact); }} aria-label={t('Toggle gallery layout')} className="p-2 -mr-2">{compact ? <LayoutGrid size={22} /> : <Rows3 size={22} />}</button>
        </div>
        <div className="px-4 pb-2 flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3.5 text-mute" />
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder={t('Search brand, colour, material, location…')} className="w-full h-11 pl-9 pr-9 bg-card text-[16px] outline-none placeholder:text-soft placeholder:text-[14px]" />
            {f.q && <button onClick={() => setF({ ...f, q: '' })} aria-label={t('Clear search')} className="absolute right-3 top-3"><X size={18} /></button>}
          </div>
          <button onClick={() => setFilt(true)} aria-label={t('Filters')} className="relative h-11 w-11 bg-card flex items-center justify-center"><SlidersHorizontal size={19} />{n > 0 && <span className="absolute -top-1 -right-1 bg-ink text-paper text-[10px] w-4 h-4 rounded-full flex items-center justify-center">{n}</span>}</button>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-3">
          <Chip className="h-8 text-[12.5px]" on={!f.categoryId} onClick={() => setF({ ...f, categoryId: undefined, subcategoryId: undefined })}>{t('All')}</Chip>
          {L.roots.map((c) => <Chip key={c.id} className="h-8 text-[12.5px]" on={f.categoryId === c.id} onClick={() => setF({ ...f, categoryId: f.categoryId === c.id ? undefined : c.id, subcategoryId: undefined })}>{c.name}</Chip>)}
        </div>
        {f.categoryId && L.subsOf(f.categoryId).length > 0 && (
          <div className="flex gap-4 overflow-x-auto no-scrollbar px-4 pb-3 -mt-1 fade-in">
            {L.subsOf(f.categoryId).map((s) => <button key={s.id} onClick={() => setF({ ...f, subcategoryId: f.subcategoryId === s.id ? undefined : s.id })} className={`shrink-0 text-[13px] pb-0.5 border-b ${f.subcategoryId === s.id ? 'border-ink text-ink' : 'border-transparent text-mute'}`}>{s.name}</button>)}
          </div>
        )}
      </header>

      <div className="px-4 pt-2 pb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-3xl truncate">{title}</h2>
        <div className="flex items-center gap-3 shrink-0 text-[12px] text-mute">
          <span>{plural(shown.length, 'item')}</span>
          <button onClick={() => setSortOpen(true)} className="underline underline-offset-2">{t('Sort')}</button>
          <button onClick={() => setSel(sel ? null : new Set())} className="underline underline-offset-2">{sel ? t('Done') : t('Select')}</button>
        </div>
      </div>
      {(chips.length > 0 || f.locations.length > 0 && false) && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-3 items-center">
          {chips.map((c, i) => <button key={i} onClick={c.off} className="shrink-0 flex items-center gap-1 h-7 px-2.5 bg-card text-[12px]">{c.label}<X size={12} /></button>)}
          <button onClick={() => setF({ ...emptyFilters(), q: f.q })} className="shrink-0 text-[12px] underline text-mute pl-1">{t('Clear all')}</button>
        </div>
      )}

      {items && items.length === 0 ? (
        archive ? <Empty title={t('Nothing archived')} body={t('Pieces you still own but rarely wear can rest here. They keep their location, details and outfits.')} />
        : <Empty title={t('Your boutique awaits')} body={t('Add your first piece with the + button, or explore the app with sample pieces (removable in Settings).')} action={<Btn kind="line" className="mx-auto" disabled={busy} onClick={async () => { setBusy(true); await loadSampleData(); setBusy(false); }}>{busy ? t('Loading…') : t('Load sample wardrobe')}</Btn>} />
      ) : shown.length === 0 ? (
        <Empty title={t('No matches')} body={t('Try removing a filter or changing your search.')} action={<Btn kind="line" className="mx-auto" onClick={() => setF(emptyFilters())}>{t('Reset filters')}</Btn>} />
      ) : (
        <>
          <div className={`grid px-4 ${compact ? 'grid-cols-3 gap-x-2 gap-y-4' : 'grid-cols-2 gap-x-3 gap-y-6'}`}>
            {shown.slice(0, limit).map((i) => <ItemCard key={i.id} item={i} compact={compact} selecting={!!sel} selected={sel?.has(i.id)} onSelect={() => setSel((s) => { const x = new Set(s); x.has(i.id) ? x.delete(i.id) : x.add(i.id); return x; })} />)}
          </div>
          <div ref={sentinel} className="h-8" />
        </>
      )}

      {sel && (
        <div className="fixed left-1/2 -translate-x-1/2 w-full max-w-md bottom-0 z-50 bg-paper border-t border-line px-4 pt-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
          <div className="flex items-center justify-between text-[13px] mb-2">
            <span>{t('{n} selected', { n: sel.size })}</span>
            <button className="underline text-mute" onClick={() => setSel(new Set(shown.map((i) => i.id)))}>{t('Select all {n}', { n: shown.length })}</button>
          </div>
          <div className="flex gap-2">
            <Btn kind="line" className="flex-1 !px-2" disabled={!sel.size} onClick={() => setMoveOpen(true)}><MapPin size={16} />{t('Location')}</Btn>
            {archive
              ? <Btn className="flex-1 !px-2" disabled={!sel.size} onClick={async () => { await unarchiveItems(selIds); toast(t('{n} items restored', { n: selIds.length })); setSel(null); }}><ArchiveRestore size={16} />{t('Restore')}</Btn>
              : <Btn className="flex-1 !px-2" disabled={!sel.size} onClick={() => setArcOpen(true)}><ArchiveIcon size={16} />{t('Archive')}</Btn>}
          </div>
        </div>
      )}
      <LocationSheet open={moveOpen} ids={selIds} onClose={() => setMoveOpen(false)} onDone={() => setSel(null)} />
      <ArchiveSheet open={arcOpen} ids={selIds} onClose={() => setArcOpen(false)} onDone={() => setSel(null)} />
      <Drawer open={menu} onClose={() => setMenu(false)} archive={archive} catId={f.categoryId} subId={f.subcategoryId} onPick={(c, s) => setF({ ...f, categoryId: c, subcategoryId: s })} />

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} title={t('Sort by')}>
        {SORTS.map(([k, l]) => <button key={k} onClick={() => { setSort(k); setPref('sort', k); setSortOpen(false); }} className={`block w-full text-left h-12 border-b border-line text-[15px] ${sort === k ? 'font-semibold' : ''}`}>{t(l)}</button>)}
      </Sheet>

      <Sheet open={filt} onClose={() => setFilt(false)} title={t('Filter')} tall footer={<div className="flex gap-3"><Btn kind="line" className="flex-1" onClick={() => setF({ ...emptyFilters(), q: f.q })}>{t('Clear all')}</Btn><Btn className="flex-[2]" onClick={() => setFilt(false)}>{t('Show {n}', { n: plural(shown.length, 'item') })}</Btn></div>}>
        <FS title={t('Category')}>{L.roots.map((c) => <Chip key={c.id} on={f.categoryId === c.id} onClick={() => setF({ ...f, categoryId: f.categoryId === c.id ? undefined : c.id, subcategoryId: undefined })}>{c.name}</Chip>)}</FS>
        {f.categoryId && L.subsOf(f.categoryId).length > 0 && <FS title={t('Subcategory')}>{L.subsOf(f.categoryId).map((s) => <Chip key={s.id} on={f.subcategoryId === s.id} onClick={() => setF({ ...f, subcategoryId: f.subcategoryId === s.id ? undefined : s.id })}>{s.name}</Chip>)}</FS>}
        <FS title={t('Location')}>{L.locations.map((l) => <Chip key={l.id} on={f.locations.includes(l.id)} onClick={() => toggle('locations', l.id)}>{l.name}</Chip>)}</FS>
        {facets.brands.length > 0 && <FS title={t('Brand')}>{facets.brands.map((b) => <Chip key={b} on={f.brands.includes(b)} onClick={() => toggle('brands', b)}>{names.brand(b)}</Chip>)}</FS>}
        {facets.sizes.length > 0 && <FS title={t('Size')}>{facets.sizes.map((s) => <Chip key={s} on={f.sizes.includes(s)} onClick={() => toggle('sizes', s)}>{s}</Chip>)}</FS>}
        {facets.colors.length > 0 && <FS title={t('Colour')}>{facets.colors.map((c) => <Chip key={c} on={f.colors.includes(c)} onClick={() => toggle('colors', c)}><i className="inline-block w-3 h-3 rounded-full border border-line mr-1.5 align-[-1px]" style={{ background: L.colorById.get(c)?.hex }} />{names.color(c)}</Chip>)}</FS>}
        {facets.materials.length > 0 && <FS title={t('Material')}>{facets.materials.map((m) => <Chip key={m} on={f.materials.includes(m)} onClick={() => toggle('materials', m)}>{names.mat(m)}</Chip>)}</FS>}
        <FS title={t('Season')}>{SEASONS.map((s) => <Chip key={s} on={f.seasons.includes(s)} onClick={() => toggle('seasons', s)}>{t(s)}</Chip>)}</FS>
      </Sheet>
    </div>
  );
}
