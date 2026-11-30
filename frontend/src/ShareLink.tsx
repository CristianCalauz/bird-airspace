import { Copy, Link2, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';

export function ShareLink({ title, description, label, getUrl, disabled = false }: {
  title: string;
  description: string;
  label: string;
  getUrl: () => URL;
  disabled?: boolean;
}) {
  const titleId = useId();
  const fieldId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [result, setResult] = useState('');

  function open() {
    setUrl(getUrl().href);
    setResult('');
    dialog.current?.showModal();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult('Link copied.');
    } catch {
      field.current?.focus();
      field.current?.select();
      setResult('Link selected for copying.');
    }
  }

  return <>
    <button className="atlas-action" type="button" disabled={disabled} onClick={open} aria-haspopup="dialog">
      <Link2 size={17} /> {title}
    </button>
    <dialog ref={dialog} className="atlas-dialog share-dialog" aria-labelledby={titleId}>
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <button className="dialog-close" type="button" aria-label="Close share dialog" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <p>{description}</p>
      <label htmlFor={fieldId}>{label}</label>
      <div className="share-field">
        <input ref={field} id={fieldId} value={url} readOnly onFocus={event => event.currentTarget.select()} />
        <button className="play-button" type="button" onClick={() => void copy()}><Copy size={15} /> Copy link</button>
      </div>
      {result && <p className="share-result" role="status">{result}</p>}
    </dialog>
  </>;
}
