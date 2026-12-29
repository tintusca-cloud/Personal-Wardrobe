export default function Soon({ title, note }: { title: string; note: string }) {
  return <div className="pb-nav pt-safe px-8 pt-24 text-center"><h1 className="font-serif text-4xl mb-3">{title}</h1><p className="text-mute text-[14px]">{note}</p></div>;
}
