import ReactECharts from 'echarts-for-react';
import { useEffect, useMemo, useRef } from 'react';
import type { ArchiveModel } from '../types/episode';
import { buildDistributionOption } from '../utils/chartConfig';
import { formatInt } from '../utils/format';
import { buildBinEpisodes } from '../utils/statistics';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { SectionHead } from './SectionHead';

interface DistributionSectionProps {
  model: ArchiveModel;
}

export function DistributionSection({ model }: DistributionSectionProps) {
  const { bins, insights, dataset } = model;
  const reduceMotion = useReducedMotion();
  const total = dataset.records.length;
  const binEpisodes = useMemo(
    () => buildBinEpisodes(dataset.records, bins),
    [dataset.records, bins],
  );

  const chartRef = useRef<ReactECharts>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);

  const option = useMemo(
    () => buildDistributionOption({ bins, binEpisodes, total, reduceMotion }),
    [bins, binEpisodes, total, reduceMotion],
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

  const binned = bins.reduce((sum, bin) => sum + bin.count, 0);

  return (
    <section className="section" id="distribution">
      <div className="shell">
        <SectionHead
          index="03"
          label="Adaptation Distribution"
          title="How often each chapter-equivalent score occurs"
          lede="The main chart shows where in the series each score sits; this histogram shows how common each score is. Both are counted from the same validated records, so the chapter-equivalents add up."
        />

        <div className="distribution">
          <div className="distribution__chart">
            <header className="panel__head">
              <h3 className="panel__title">Episodes by chapter-equivalent score</h3>
              <p className="panel__meta">Half-chapter bins · {formatInt(total)} episodes</p>
            </header>

            <div
              className="distribution__canvas"
              ref={wrapRef}
              role="img"
              aria-label={`Histogram of ${formatInt(total)} episodes grouped by chapter-equivalents: ${bins
                .map((bin) => `${bin.label}, ${bin.count} episodes`)
                .join('; ')}.`}
            >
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

            <p className="panel__caption">
              Zero is its own bin; the rest are half-chapter bands up to four, with an
              open-ended tail, because chapters are split into fractions. Hover a bar for its
              range and share of the dataset.
            </p>
          </div>

          <aside className="distribution__notes">
            <h3 className="distribution__notes-title">Reading the shape</h3>
            <dl className="insight-list">
              {insights.map((insight) => (
                <div className="insight" key={insight.text}>
                  <dt>{insight.value}</dt>
                  <dd>{insight.text}</dd>
                </div>
              ))}
            </dl>
            <p className="panel__caption">
              All {formatInt(binned)} validated episodes fall into one of these {bins.length} bins,
              so the counts add up to the same denominator as the main chart.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
