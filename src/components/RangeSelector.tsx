import { formatInt } from '../utils/format';

interface RangeSelectorProps {
  episodeMin: number;
  episodeMax: number;
  start: string;
  end: string;
  onChange: (next: { start: string; end: string }) => void;
  onApply: () => void;
  onReset: () => void;
  error: string | null;
  applied: [number, number] | null;
}

function clampToRange(value: string, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.round(parsed), min), max);
}

export function RangeSelector({
  episodeMin,
  episodeMax,
  start,
  end,
  onChange,
  onApply,
  onReset,
  error,
  applied,
}: RangeSelectorProps) {
  const sliderStart = clampToRange(start, episodeMin, episodeMin, episodeMax);
  const sliderEnd = clampToRange(end, episodeMax, episodeMin, episodeMax);

  return (
    <div className="range">
      <div className="range__fields">
        <label className="field">
          <span className="field__label">Start episode</span>
          <input
            className="field__input"
            type="number"
            inputMode="numeric"
            min={episodeMin}
            max={episodeMax}
            step={1}
            value={start}
            onChange={(event) => onChange({ start: event.target.value, end })}
            aria-describedby={error ? 'range-feedback' : undefined}
          />
        </label>
        <span className="range__dash" aria-hidden="true">
          —
        </span>
        <label className="field">
          <span className="field__label">End episode</span>
          <input
            className="field__input"
            type="number"
            inputMode="numeric"
            min={episodeMin}
            max={episodeMax}
            step={1}
            value={end}
            onChange={(event) => onChange({ start, end: event.target.value })}
            aria-describedby={error ? 'range-feedback' : undefined}
          />
        </label>
        <div className="range__actions">
          <button type="button" className="btn btn--primary" onClick={onApply}>
            Apply range
          </button>
          <button type="button" className="btn btn--ghost" onClick={onReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="range__sliders">
        <label className="slider">
          <span className="slider__label">
            <span>Range start</span>
            <span className="slider__value">{formatInt(sliderStart)}</span>
          </span>
          <input
            className="slider__input"
            type="range"
            min={episodeMin}
            max={episodeMax}
            step={1}
            value={sliderStart}
            onChange={(event) => onChange({ start: event.target.value, end })}
            aria-label={`Range start episode, currently ${formatInt(sliderStart)}`}
          />
        </label>
        <label className="slider">
          <span className="slider__label">
            <span>Range end</span>
            <span className="slider__value">{formatInt(sliderEnd)}</span>
          </span>
          <input
            className="slider__input"
            type="range"
            min={episodeMin}
            max={episodeMax}
            step={1}
            value={sliderEnd}
            onChange={(event) => onChange({ start, end: event.target.value })}
            aria-label={`Range end episode, currently ${formatInt(sliderEnd)}`}
          />
        </label>
      </div>

      {error ? (
        <p className="range__error" id="range-feedback" role="alert">
          <span>{error}</span>
        </p>
      ) : null}

      <p className="range__status">
        {applied
          ? `Focused on episodes ${formatInt(applied[0])}–${formatInt(applied[1])}.`
          : 'No range applied — the chart is showing the full series.'}
      </p>
    </div>
  );
}
