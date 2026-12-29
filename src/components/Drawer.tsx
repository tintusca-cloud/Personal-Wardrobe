import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Settings, X } from 'lucide-react';
import { useLookups } from '../db/hooks';

export default function Drawer({ open, onClose, catId, subId, onPick }: { open: boolean; onClose: () => void; catId?: string; subId?: string; onPick: (c?: string, s?: string) => void }) {
  const L = useLookups();
  const [exp, setExp] = useState<string | undefined>(catId);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/30 fade-in" onClick={onClose} />
      <aside className="absolute left-0 top-0 bottom-0 w-[84%] max-w-sm bg-paper flex flex-col pt-safe" style={{ animation: 'slidein .28s cubic-bezier(.2,.8,.2,1)' }}>
        <div className="flex items-center justify-between px-5 h-14">
          <span className="font-serif text-2xl tracking-wide2">WARDROBE</span>
          <button onClick={onClose} aria-label="Close menu" className="p-2 -mr-2"><X size={22} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-5 pb-6">
          <button className={`w-full text-left py-3 border-b border-line text-[15px] ${!catId ? 'font-medium' : ''}`} onClick={() => { onPick(); onClose(); }}>All clothing</button>
          {L.roots.map((c) => (
            <div key={c.id} className="border-b border-line">
              <button className="w-full flex items-center justify-between py-3 text-[15px]" onClick={() => setExp(exp === c.id ? undefined : c.id)}>
                <span className={catId === c.id && !subId ? 'font-medium' : ''}>{c.name}</span>
                <ChevronDown size={18} className={`text-mute transition-transform ${exp === c.id ? 'rotate-180' : ''}`} />
              </button>
              {exp === c.id && (
                <ul className="pb-3 pl-3 space-y-0.5 fade-in">
                  <li><button className="py-1.5 text-[14px] text-mute" onClick={() => { onPick(c.id); onClose(); }}>View all {c.name.toLowerCase()}</button></li>
                  {L.subsOf(c.id).map((s) => (
                    <li key={s.id}><button className={`py-1.5 text-[14px] ${subId === s.id ? 'font-medium' : 'text-ink/80'}`} onClick={() => { onPick(c.id, s.id); onClose(); }}>{s.name}</button></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>
        <Link to="/settings" onClick={onClose} className="flex items-center gap-3 px-5 py-4 border-t border-line text-[15px] mb-[env(safe-area-inset-bottom)]"><Settings size={18} /> Settings</Link>
      </aside>
    </div>
  );
}
