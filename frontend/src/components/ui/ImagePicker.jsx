import { useEffect, useRef, useState } from 'react';
import Button from './Button.jsx';
import { Input } from './Input.jsx';
import Pic from './Pic.jsx';
import { checkImageFile, uploadImage, IMAGE_TYPES } from '../../services/images';
import { contest } from '../../content/contest.js';

const copy = contest.questions.images;

// One picture slot. value is null or { imageId, url, alt, width, height }.
// onChange(value) gives the new picture (or null). onBusy(true/false) tells the form an upload is running.
export default function ImagePicker({ id, label, value, onChange, onBusy, maxBytes, disabled = false, disabledNote }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true; // set again on mount: React runs mount, unmount, mount in development
    return () => { alive.current = false; };
  }, []);

  const setBusyBoth = (state) => {
    if (alive.current) setBusy(state);
    onBusy?.(state);
  };

  async function pick(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // the same file can be chosen again later
    if (!file) return;
    const problem = checkImageFile(file, maxBytes);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setBusyBoth(true);
    try {
      const uploaded = await uploadImage(file);
      if (alive.current) onChange({ ...uploaded, alt: value?.alt || uploaded.alt || '' });
    } catch (failure) {
      if (alive.current) setError(failure.message || 'The picture could not be uploaded.');
    } finally {
      setBusyBoth(false);
    }
  }

  const mb = Math.round(((maxBytes || 2097152) / 1048576) * 10) / 10;

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-page p-3">
      <span className="text-sm font-semibold">{label}</span>

      {value ? (
        <div className="flex flex-wrap items-start gap-3">
          <Pic image={value} imgClassName="max-h-28 rounded-sm border border-line bg-white" />
          <div className="flex min-w-[10rem] flex-1 flex-col gap-2">
            <Input
              id={`${id}-alt`}
              label={copy.alt}
              maxLength={copy.altMax}
              value={value.alt || ''}
              onChange={(event) => onChange({ ...value, alt: event.target.value })}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" disabled={busy || disabled} onClick={() => input.current?.click()}>
                {busy ? copy.uploading : copy.replace}
              </Button>
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => onChange(null)}>
                {copy.remove}
              </Button>
            </div>
          </div>
        </div>
      ) : disabled ? (
        <p className="text-sm text-muted">{disabledNote}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? copy.uploading : copy.add}
          </Button>
          <span className="text-xs text-muted">{copy.limits(mb)}</span>
        </div>
      )}

      <input ref={input} id={id} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-label={label} onChange={pick} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
