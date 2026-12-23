import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

const SPANS = ['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4'];

// The first photo is large (2 x 2). The last one stretches so the grid has no gap.
const tileClass = (i, count) => {
  if (i === 0) return 'sm:col-span-2 sm:row-span-2';
  if (i !== count - 1) return '';
  const left = (4 - ((count + 3) % 4)) % 4;
  return `${count % 2 === 0 ? 'sm:col-span-2' : ''} ${count > 4 ? SPANS[left + 1] : count === 4 ? 'lg:col-span-2' : 'lg:col-span-2 lg:row-span-1'}`;
};

export const ImageLightbox = ({ images: all, name }) => {
  const [broken, setBroken] = useState([]);
  const images = all.filter((src) => !broken.includes(src));
  const [index, setIndex] = useState(null);
  const ref = useRef(null);
  const open = index !== null;
  const move = (step) => setIndex((i) => (i + step + images.length) % images.length);

  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);

  if (!images.length) return null;
  const control = 'grid place-items-center size-12 rounded bg-ink text-foam hover:bg-boat hover:text-ink transition-colors';
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[15rem]">
        {images.map((src, i) => (
          <button key={`${src}-${i}`} type="button" onClick={() => setIndex(i)} aria-label={`Open photo ${i + 1} of ${images.length}`} className={`group overflow-hidden rounded bg-deep ${tileClass(i, images.length)}`}>
            <img src={src} alt="" loading="lazy" onError={() => setBroken((list) => [...list, src])} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          </button>
        ))}
      </div>
      <dialog ref={ref} className="sheet w-[min(70rem,calc(100vw-2rem))]" aria-label={`Photos of ${name}`} onClose={() => setIndex(null)} onClick={(e) => e.target === ref.current && setIndex(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}>
        {open && (
          <div className="grid gap-3">
            <img src={images[index]} alt={`${name}, photo ${index + 1}`} className="w-full max-h-[78svh] object-contain" />
            <div className="flex items-center justify-between text-foam">
              <div className="flex gap-2"><button type="button" className={control} onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft /></button><button type="button" className={control} onClick={() => move(1)} aria-label="Next photo"><ChevronRight /></button></div>
              <span className="figures">{index + 1} of {images.length}</span>
              <button type="button" className={control} onClick={() => setIndex(null)} aria-label="Close photos"><X /></button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
};

export default ImageLightbox;
