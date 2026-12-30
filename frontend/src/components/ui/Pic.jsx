import { useState } from 'react';
import Dialog from './Dialog.jsx';
import { cn } from '../../utils/cn';
import { resolveImageUrl } from '../../utils/imageUrl';
import { contest } from '../../content/contest.js';

const copy = contest.questions.images;

// A question or option picture from the API: { url, alt, width, height }.
// width and height reserve the space so the page does not jump while it loads.
// zoom adds a button that opens the picture large (not used inside answer buttons).
export default function Pic({ image, className, imgClassName, zoom = false }) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const src = resolveImageUrl(image?.url);
  if (!image || !src) return null;

  if (failed) {
    return (
      <span className={cn('inline-flex items-center rounded-md border border-dashed border-line bg-alt px-3 py-2 text-xs text-muted', className)}>
        {copy.unavailable}
      </span>
    );
  }

  const img = (
    <img
      src={src}
      alt={image.alt || ''}
      width={image.width || undefined}
      height={image.height || undefined}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={cn('block h-auto max-w-full object-contain', imgClassName)}
    />
  );

  // The wrapper sets no display of its own, so the screen decides (block, flex, centred...).
  if (!zoom) return <span className={cn('max-w-full', className)}>{img}</span>;

  return (
    <span className={cn('max-w-full', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${copy.zoom}${image.alt ? `: ${image.alt}` : ''}`}
        className="inline-block max-w-full cursor-zoom-in rounded-md border-0 bg-transparent p-0"
      >
        {img}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={image.alt || copy.zoom} closeLabel={copy.closeZoom} wide>
        <div className="grid place-items-center">
          <img src={src} alt={image.alt || ''} className="block max-h-[74vh] max-w-full object-contain" />
        </div>
      </Dialog>
    </span>
  );
}
