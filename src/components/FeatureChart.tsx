import ReactECharts from 'echarts-for-react';
import { useEffect, useMemo, useRef } from 'react';
import { buildFeatureChartOption } from '../utils/chartConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface FeatureChartProps {
  categories: number[];
  values: (number | null)[];
  globalMax: number;
}

export function FeatureChart({ categories, values, globalMax }: FeatureChartProps) {
  const chartRef = useRef<ReactECharts>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);
  const reduceMotion = useReducedMotion();

  const option = useMemo(
    () => buildFeatureChartOption({ categories, values, globalMax, reduceMotion }),
    [categories, values, globalMax, reduceMotion],
  );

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

  return (
    <div className="feature__chart" ref={wrapRef} aria-hidden="true">
      <ReactECharts
        ref={chartRef}
        option={option}
        notMerge={false}
        autoResize={false}
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'canvas' }}
        onChartReady={() => {
          readyRef.current = true;
          chartRef.current?.getEchartsInstance()?.resize();
        }}
      />
    </div>
  );
}
