import type { ChartMode } from '../types/episode';

interface ChartModeSelectorProps {
  mode: ChartMode;
  onChange: (mode: ChartMode) => void;
}

export function ChartModeSelector({ mode, onChange }: ChartModeSelectorProps) {
  return (
    <div className="segmented" role="group" aria-label="Chart viewing mode">
      <button
        type="button"
        className="segmented__option"
        aria-pressed={mode === 'explore'}
        onClick={() => onChange('explore')}
      >
        Explore all episodes
      </button>
      <button
        type="button"
        className="segmented__option"
        aria-pressed={mode === 'range'}
        onClick={() => onChange('range')}
      >
        Focus on a range
      </button>
    </div>
  );
}
