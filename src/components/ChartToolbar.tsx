interface ChartToolbarProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onFullSeries: () => void;
  onDownload: () => void;
  inFocus: boolean;
}

export function ChartToolbar({
  onZoomIn,
  onZoomOut,
  onReset,
  onFullSeries,
  onDownload,
  inFocus,
}: ChartToolbarProps) {
  return (
    <div className="toolbar" role="group" aria-label="Chart controls">
      <button type="button" className="toolbar__btn" onClick={onZoomOut} title="Zoom out">
        <span className="toolbar__glyph" aria-hidden="true">
          −
        </span>
        Zoom out
      </button>
      <button type="button" className="toolbar__btn" onClick={onZoomIn} title="Zoom in">
        <span className="toolbar__glyph" aria-hidden="true">
          +
        </span>
        Zoom in
      </button>
      <button
        type="button"
        className="toolbar__btn"
        onClick={onReset}
        title={inFocus ? 'Return to the applied range' : 'Reset to the full series'}
      >
        <span className="toolbar__glyph" aria-hidden="true">
          ⟲
        </span>
        Reset zoom
      </button>
      <button
        type="button"
        className="toolbar__btn"
        onClick={onFullSeries}
        title="Leave the focus range and show the full series"
      >
        <span className="toolbar__glyph" aria-hidden="true">
          ⇤
        </span>
        Full series
      </button>
      <button type="button" className="toolbar__btn" onClick={onDownload} title="Download the chart as a PNG image">
        <span className="toolbar__glyph" aria-hidden="true">
          ↓
        </span>
        PNG
      </button>
    </div>
  );
}
