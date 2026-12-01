import { Printer, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './legPrint.css';

export function LegPrintPreview<T extends readonly string[]>({ label, heading, prepare, children, close }: {
  label: string;
  heading: string;
  prepare: (signal: AbortSignal) => Promise<T>;
  children: (maps: T) => ReactNode;
  close: () => void;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [maps, setMaps] = useState<T | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const ready = maps && maps !== 'failed';

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const result = await prepare(signal);
        signal.throwIfAborted();
        await Promise.all(result.map(source => {
          const image = new Image();
          image.src = source;
          return image.decode();
        }));
        if (!signal.aborted) setMaps(result);
      } catch {
        if (!signal.aborted) {
          controller.abort();
          setMaps('failed');
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, prepare]);

  return createPortal(<dialog ref={dialog} className="atlas-dialog leg-print-dialog" aria-labelledby={titleId}
    data-ready={ready || undefined} onClose={close}>
    <header className="leg-print-header">
      <div>
        <p>{label}</p>
        <h2 id={titleId}>{heading}</h2>
      </div>
      <div className="leg-print-controls">
        <button type="button" className="atlas-action" disabled={!ready} onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Print or save PDF
        </button>
        <button type="button" className="dialog-close" aria-label="Close print preview" autoFocus
          onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </div>
    </header>
    {ready ? children(maps) : maps === 'failed' ? <div className="leg-print-status">
      <p role="status">The route maps couldn’t load.</p>
      <button type="button" className="atlas-action" onClick={() => {
        setMaps(undefined);
        setAttempt(count => count + 1);
      }}>Retry maps</button>
    </div> : <p className="leg-print-status" role="status">Preparing route maps…</p>}
  </dialog>, document.body);
}
