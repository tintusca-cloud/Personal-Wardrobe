import { useEffect, useRef, useState } from 'react';
import { db } from '../db/schema';
import { useBlobUrl } from '../db/hooks';

/** Lazy image: loads the blob only when scrolled near the viewport. Contained, never stretched/cropped. */
export default function Img({ imageId, kind = 'thumb', className = '', alt = '' }: { imageId?: string; kind?: 'thumb' | 'full'; className?: string; alt?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setVis(true), io.disconnect()), { rootMargin: '300px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  const url = useBlobUrl(imageId && `${kind}:${imageId}`, async () => (await db.images.get(imageId!))?.[kind], vis);
  return (
    <div ref={ref} className={`bg-card flex items-center justify-center overflow-hidden ${className}`}>
      {url && <img src={url} alt={alt} draggable={false} className="w-full h-full object-contain fade-in" />}
    </div>
  );
}
