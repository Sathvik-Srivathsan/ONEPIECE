import ReactECharts from 'echarts-for-react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { ZoomCommand } from '../types/episode';
import { buildNavigatorOption } from '../utils/chartConfig';

interface OverviewNavigatorProps {
  categories: number[];
  values: (number | null)[];
  globalMax: number;
  zoom: ZoomCommand;
  onZoom: (pct: [number, number]) => void;
}

export function OverviewNavigator({
  categories,
  values,
  globalMax,
  zoom,
  onZoom,
}: OverviewNavigatorProps) {
  const chartRef = useRef<ReactECharts>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<[number, number]>(zoom.pct);
  const readyRef = useRef(false);
  const onZoomRef = useRef(onZoom);

  onZoomRef.current = onZoom;

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;

    const observer = new ResizeObserver(() => {
      if (!readyRef.current) return;
      chartRef.current?.getEchartsInstance()?.resize();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const option = useMemo(
    () => buildNavigatorOption({ categories, values, globalMax, zoomPct: zoomRef.current }),
    [categories, values, globalMax],
  );

  useEffect(() => {
    if (zoom.signal === 0) return;
    const chart = chartRef.current?.getEchartsInstance();
    if (!chart) return;

    zoomRef.current = zoom.pct;
    chart.setOption({ dataZoom: [{ start: zoom.pct[0], end: zoom.pct[1] }] });
  }, [zoom]);

  const handleDataZoom = useCallback((event: any) => {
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
    onZoomRef.current(next);
  }, []);

  const events = useMemo(() => ({ dataZoom: handleDataZoom }), [handleDataZoom]);

  return (
    <div
      className="navigator__canvas"
      ref={wrapRef}
      role="group"
      aria-label="Full-series overview navigator. Drag the handles to select an episode range for the chart above."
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
  );
}
