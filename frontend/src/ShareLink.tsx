import { Copy, Link2, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';

export function ShareLink({ title, description, label, getUrl, alternate, disabled = false }: {
  title: string;
  description: string;
  label: string;
  getUrl: () => URL;
  alternate?: { label: string; description: string; getUrl: () => URL | undefined };
  disabled?: boolean;
}) {
  const titleId = useId();
  const fieldId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const copyAttempt = useRef(0);
  const [urls, setUrls] = useState<{ base: string; alternate?: string }>({ base: '' });
  const [chooseAlternate, setChooseAlternate] = useState(false);
  const [result, setResult] = useState('');
  const url = chooseAlternate && urls.alternate ? urls.alternate : urls.base;

  function open() {
    copyAttempt.current++;
    setUrls({ base: getUrl().href, alternate: alternate?.getUrl()?.href });
    setChooseAlternate(false);
    setResult('');
    dialog.current?.showModal();
  }

  async function copy() {
    const attempt = ++copyAttempt.current;
    try {
      await navigator.clipboard.writeText(url);
      if (attempt === copyAttempt.current) setResult('Link copied.');
    } catch {
      if (attempt !== copyAttempt.current) return;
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
      <p>{chooseAlternate && alternate ? alternate.description : description}</p>
      {alternate && urls.alternate && <label className="share-option">
        <input type="checkbox" checked={chooseAlternate} onChange={event => {
          copyAttempt.current++;
          setChooseAlternate(event.target.checked);
          setResult('');
        }} />
        {alternate.label}
      </label>}
      <label htmlFor={fieldId}>{label}</label>
      <div className="share-field">
        <input ref={field} id={fieldId} value={url} readOnly onFocus={event => event.currentTarget.select()} />
        <button className="play-button" type="button" onClick={() => void copy()}><Copy size={15} /> Copy link</button>
      </div>
      {result && <p className="share-result" role="status">{result}</p>}
    </dialog>
  </>;
}
