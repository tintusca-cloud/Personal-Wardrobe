import { lang, setLang, type Lang } from '../lib/i18n';
import { useT } from '../lib/i18n';

const UK = (
  <svg viewBox="0 0 60 40" className="w-full h-full" aria-hidden>
    <rect width="60" height="40" fill="#012169" />
    <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
    <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3" />
    <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13" />
    <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="8" />
  </svg>
);
const IT = (
  <svg viewBox="0 0 60 40" className="w-full h-full" aria-hidden>
    <rect width="20" height="40" fill="#009246" /><rect x="20" width="20" height="40" fill="#fff" /><rect x="40" width="20" height="40" fill="#CE2B37" />
  </svg>
);

/** English / Italian switch shown in the side menu. */
export default function Flags() {
  const t = useT(); const cur = lang.use((s) => s.lang);
  const B = ({ l, flag, label }: { l: Lang; flag: React.ReactElement; label: string }) => (
    <button onClick={() => setLang(l)} aria-label={label} aria-pressed={cur === l} className={`flex items-center gap-2 h-9 px-2.5 border text-[13px] ${cur === l ? 'border-ink' : 'border-line opacity-60'}`}>
      <span className="w-6 h-4 block overflow-hidden border border-line">{flag}</span>{l === 'en' ? 'English' : 'Italiano'}
    </button>
  );
  return (
    <div className="px-5 pt-3 pb-2" role="group" aria-label={t('Language')}>
      <div className="flex gap-2"><B l="en" flag={UK} label="English" /><B l="it" flag={IT} label="Italiano" /></div>
    </div>
  );
}
