import { useId } from 'react';
import { PAIRED_REPLAY_SPEEDS } from './replay';

export function PairedReplaySpeed({ speed, onChange }: { speed: number; onChange: (speed: number) => void }) {
  const id = useId();
  return <div className="paired-replay-speed">
    <label htmlFor={id}>Replay speed</label>
    <select id={id} value={speed} onChange={event => onChange(Number(event.target.value))}>
      {PAIRED_REPLAY_SPEEDS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </div>;
}
