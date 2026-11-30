import { useEffect, useRef } from 'react';
import type { IntradayDistance } from './archive';
import { UTC_DAY_MS } from './replay';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const INSET = 4;

export function IntradayDistanceChart({ series, selectedWindow, selectedSample, onSelect }: {
  series: IntradayDistance[][]; selectedWindow: number; selectedSample: number;
  onSelect: (window: number, sample: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const distances = series.flatMap(window => window.map(point => point.km));
  const low = Math.floor(Math.min(...distances));
  const high = Math.max(low + 1, Math.ceil(Math.max(...distances)));
  const midpoint = (high + low) / 2;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    function draw() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      if (width <= 2 * INSET || height <= 2 * INSET) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.round(width * scale);
      canvas!.height = Math.round(height * scale);
      context!.setTransform(scale, 0, 0, scale, 0, 0);
      const x = (offset: number) => INSET + offset / UTC_DAY_MS * (width - 2 * INSET);
      const y = (km: number) => height - INSET - (km - low) / (high - low) * (height - 2 * INSET);
      context!.strokeStyle = '#d7e1d6';
      context!.beginPath();
      for (const level of [low, midpoint, high]) {
        context!.moveTo(INSET, y(level));
        context!.lineTo(width - INSET, y(level));
      }
      context!.stroke();

      series.forEach((samples, window) => {
        const active = window === selectedWindow;
        context!.strokeStyle = active ? '#173e45' : '#759396';
        context!.fillStyle = context!.strokeStyle;
        context!.lineWidth = 1.5;
        context!.beginPath();
        samples.forEach(({ offset, km }, index) => {
          if (index === 0) context!.moveTo(x(offset), y(km));
          else context!.lineTo(x(offset), y(km));
        });
        context!.stroke();
        samples.forEach(({ offset, km }, index) => {
          context!.beginPath();
          context!.arc(x(offset), y(km), active && index === selectedSample ? 3.3 : 1.7, 0, 2 * Math.PI);
          context!.fill();
        });
      });
    }

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, [high, low, midpoint, selectedSample, selectedWindow, series]);

  return <div className="intraday-distance">
    <div className="intraday-distance-axis" aria-hidden="true">
      {[high, midpoint, low].map(value => <span key={value}>{numbers.format(value)} km</span>)}
    </div>
    <canvas ref={ref} role="img" aria-label="Distance within the selected day. Gaps separate shared windows."
      onClick={event => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const offset = UTC_DAY_MS * (event.clientX - bounds.left - INSET) / Math.max(1, bounds.width - 2 * INSET);
        let nearest = Infinity;
        let nextWindow = selectedWindow;
        let nextSample = selectedSample;
        series.forEach((samples, window) => samples.forEach((sample, index) => {
          const delta = Math.abs(sample.offset - offset);
          if (delta >= nearest) return;
          nearest = delta;
          nextWindow = window;
          nextSample = index;
        }));
        onSelect(nextWindow, nextSample);
      }} />
  </div>;
}
