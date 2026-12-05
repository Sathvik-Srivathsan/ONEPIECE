import ReactECharts from 'echarts-for-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChartMode, ChartType, YScale, ZoomCommand } from '../types/episode';
import {
  buildMainChartOption,
  computeLabelInterval,
  palette,
  percentToEpisodes,
  visibleEpisodeCount,
} from '../utils/chartConfig';
import { formatEquivalent, formatInt } from '../utils/format';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ChartToolbar } from './ChartToolbar';

interface MainChartProps {
  categories: number[];
  values: (number | null)[];
  chapterLists: (number[] | null)[];
  globalMax: number;
  yScale: YScale;
  chartType: ChartType;
  mode: ChartMode;
  focusPct: [number, number] | null;
  zoom: ZoomCommand;
  onZoom: (pct: [number, number]) => void;
  onFullSeries: () => void;
  /** The episode under the cursor in the chart, for the table further down. */
  onHoverEpisode: (episode: number) => void;
}

export function MainChart({
  categories,
  values,
  chapterLists,
  globalMax,
  yScale,
  chartType,
  mode,
  focusPct,
  zoom,
  onZoom,
  onFullSeries,
  onHoverEpisode,
}: MainChartProps) {
  const chartRef = useRef<ReactECharts>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<[number, number]>(zoom.pct);
  const widthRef = useRef(0);
  const readyRef = useRef(false);
  const onZoomRef = useRef(onZoom);
  const onHoverEpisodeRef = useRef(onHoverEpisode);
  const reduceMotion = useReducedMotion();

  const [pct, setPct] = useState<[number, number]>(zoom.pct);
  const [labelInterval, setLabelInterval] = useState(() =>
    computeLabelInterval(categories.length, 0),
  );

  onZoomRef.current = onZoom;
  onHoverEpisodeRef.current = onHoverEpisode;

  const syncLabelInterval = useCallback(
    (target: [number, number], width: number) => {
      const next = computeLabelInterval(
        visibleEpisodeCount(target, categories.length),
        width,
      );
      setLabelInterval((previous) => (previous === next ? previous : next));
    },
    [categories.length],
  );

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;

    const measure = () => {
      widthRef.current = node.clientWidth;
      syncLabelInterval(zoomRef.current, node.clientWidth);
      if (readyRef.current) {
        chartRef.current?.getEchartsInstance()?.resize();
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [syncLabelInterval]);

  const option = useMemo(
    () =>
      buildMainChartOption({
        categories,
        values,
        chapterLists,
        globalMax,
        yScale,
        chartType,
        zoomPct: zoomRef.current,
        labelInterval,
        reduceMotion,
      }),
    [categories, values, chapterLists, globalMax, yScale, chartType, labelInterval, reduceMotion],
  );

  useEffect(() => {
    if (zoom.signal === 0) return;
    const chart = chartRef.current?.getEchartsInstance();
    if (!chart) return;

    zoomRef.current = zoom.pct;
    setPct(zoom.pct);
    chart.setOption({
      dataZoom: [
        { start: zoom.pct[0], end: zoom.pct[1] },
        { start: zoom.pct[0], end: zoom.pct[1] },
      ],
    });
    syncLabelInterval(zoom.pct, widthRef.current);
  }, [zoom, syncLabelInterval]);

  const handleDataZoom = useCallback(
    (event: any) => {
      const batch = event?.batch?.[0] ?? event;
      let next: [number, number] | null = null;

      if (batch && typeof batch.start === 'number' && typeof batch.end === 'number') {
        next = [batch.start, batch.end];
      } else {
        const chart = chartRef.current?.getEchartsInstance();
        const current = chart?.getOption() as
          | { dataZoom?: { start?: number; end?: number }[] }
          | undefined;
        const region = current?.dataZoom?.[0];
        if (region && typeof region.start === 'number' && typeof region.end === 'number') {
          next = [region.start, region.end];
        }
      }

      if (!next) return;
      zoomRef.current = next;
      setPct(next);
      syncLabelInterval(next, widthRef.current);
      onZoomRef.current(next);
    },
    [syncLabelInterval],
  );

  const handleAxisPointer = useCallback(
    (event: any) => {
      const info = Array.isArray(event?.axesInfo) ? event.axesInfo[0] : null;
      const episode = Number(info?.value);
      if (!Number.isFinite(episode)) return;
      onHoverEpisodeRef.current(episode);
    },
    [],
  );

  const handleSeriesHover = useCallback(
    (event: any) => {
      const index = Number(event?.dataIndex);
      if (!Number.isFinite(index) || index < 0) return;
      const episode = categories[index];
      if (typeof episode === 'number') onHoverEpisodeRef.current(episode);
    },
    [categories],
  );

  const events = useMemo(
    () => ({
      dataZoom: handleDataZoom,
      updateAxisPointer: handleAxisPointer,
      mouseover: handleSeriesHover,
    }),
    [handleDataZoom, handleAxisPointer, handleSeriesHover],
  );

  const episodeCount = categories.length;
  const minSpan = episodeCount > 1 ? Math.min(100, (10 / (episodeCount - 1)) * 100) : 100;

  const applyZoom = useCallback(
    (next: [number, number]) => {
      const chart = chartRef.current?.getEchartsInstance();
      const clamped: [number, number] = [
        Math.min(Math.max(next[0], 0), 100),
        Math.min(Math.max(next[1], 0), 100),
      ];

      zoomRef.current = clamped;
      setPct(clamped);
      chart?.setOption({
        dataZoom: [
          { start: clamped[0], end: clamped[1] },
          { start: clamped[0], end: clamped[1] },
        ],
      });
      syncLabelInterval(clamped, widthRef.current);
      onZoomRef.current(clamped);
    },
    [syncLabelInterval],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const [start, end] = zoomRef.current;
      const span = Math.max(end - start, minSpan);
      const nextSpan = Math.min(100, Math.max(minSpan, span * factor));
      const center = (start + end) / 2;
      const nextStart = Math.min(Math.max(center - nextSpan / 2, 0), 100 - nextSpan);
      applyZoom([nextStart, nextStart + nextSpan]);
    },
    [applyZoom, minSpan],
  );

  const resetZoom = useCallback(() => {
    applyZoom(mode === 'range' && focusPct ? focusPct : [0, 100]);
  }, [applyZoom, focusPct, mode]);

  const downloadImage = useCallback(() => {
    const chart = chartRef.current?.getEchartsInstance();
    if (!chart) return;

    const [startEpisode, endEpisode] = percentToEpisodes(zoomRef.current, categories);
    const url = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: palette.bgPrimary,
    });

    const link = document.createElement('a');
    link.href = url;
    link.download = `grand-line-archive-episodes-${startEpisode}-${endEpisode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [categories]);

  const [startEpisode, endEpisode] = percentToEpisodes(pct, categories);
  const visible = visibleEpisodeCount(pct, categories.length);

  const lastIndex = categories.length - 1;
  const startIndex = Math.min(Math.max(Math.round((pct[0] / 100) * lastIndex), 0), lastIndex);
  const endIndex = Math.min(Math.max(Math.round((pct[1] / 100) * lastIndex), 0), lastIndex);
  let peak = 0;
  for (let index = startIndex; index <= endIndex; index += 1) {
    const value = values[index];
    if (typeof value === 'number' && value > peak) peak = value;
  }

  return (
    <div className="chart-stage">
      <div className="chart-stage__head">
        <span className="axis-caption">Chapter equivalents</span>
        <span className="chart-stage__chip">
          {mode === 'range' ? 'Focused range' : 'Full series'}
        </span>
      </div>

      <div
        className="chart-stage__canvas"
        ref={wrapRef}
        role="group"
        aria-label={`${chartType === 'line' ? 'Line' : 'Bar'} chart of manga chapter-equivalents per anime episode, currently showing episodes ${startEpisode} to ${endEpisode}. The same values and their chapter numbers are listed in the episode data explorer.`}
      >
        <ReactECharts
          ref={chartRef}
          option={option}
          notMerge={false}
          autoResize={false}
          style={{ height: '100%', width: '100%' }}
          opts={{ renderer: 'canvas' }}
          onEvents={events}
          onChartReady={() => {
            readyRef.current = true;
            chartRef.current?.getEchartsInstance()?.resize();
          }}
        />
      </div>

      <div className="chart-stage__xaxis">
        <span className="chart-stage__scroll-hint">
          Scrollbar · drag to pan the visible episodes
        </span>
        <span className="axis-caption">Episode number</span>
      </div>

      <footer className="chart-stage__foot">
        <p className="chart-stage__caption">
          <span>
            Showing episodes{' '}
            <strong>
              {formatInt(startEpisode)}–{formatInt(endEpisode)}
            </strong>
          </span>
          <span className="chart-stage__caption-sep" aria-hidden="true">
            /
          </span>
          <span>
            <strong>{formatInt(visible)}</strong> episode positions
          </span>
          <span className="chart-stage__caption-sep" aria-hidden="true">
            /
          </span>
          <span>
            peak <strong>{formatEquivalent(peak)}</strong>
          </span>
          {visible < episodeCount ? (
            <>
              <span className="chart-stage__caption-sep" aria-hidden="true">
                /
              </span>
              <span>
                <strong>{formatInt(episodeCount)}</strong> in the series
              </span>
            </>
          ) : null}
        </p>

        <ChartToolbar
          onZoomIn={() => zoomBy(0.6)}
          onZoomOut={() => zoomBy(1.7)}
          onReset={resetZoom}
          onFullSeries={onFullSeries}
          onDownload={downloadImage}
          inFocus={mode === 'range' && focusPct !== null}
        />
      </footer>
    </div>
  );
}
