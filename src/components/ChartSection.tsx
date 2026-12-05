import { useCallback, useMemo, useRef, useState } from 'react';
import type { ArchiveModel, ChartMode, ChartType, YScale, ZoomCommand } from '../types/episode';
import { episodesToPercent } from '../utils/chartConfig';
import { formatEquivalent, formatInt } from '../utils/format';
import { ChartModeSelector } from './ChartModeSelector';
import { MainChart } from './MainChart';
import { OverviewNavigator } from './OverviewNavigator';
import { RangeSelector } from './RangeSelector';
import { SectionHead } from './SectionHead';

const near = (a: [number, number], b: [number, number]) =>
  Math.abs(a[0] - b[0]) <= 0.4 && Math.abs(a[1] - b[1]) <= 0.4;

interface ChartSectionProps {
  model: ArchiveModel;
  /** Reports the episode pointed at in the chart, for the table below. */
  onHoverEpisode: (episode: number) => void;
}

export function ChartSection({ model, onHoverEpisode }: ChartSectionProps) {
  const { dataset, stats } = model;
  const { categories, episodeMin, episodeMax } = dataset;

  const { values, chapterLists } = useMemo(() => {
    const byEpisode = new Map<number, { equivalents: number; chapters: number[] }>();
    for (const record of dataset.records) {
      byEpisode.set(record.episode, record);
    }

    return {
      values: categories.map((episode) => byEpisode.get(episode)?.equivalents ?? null),
      chapterLists: categories.map((episode) => byEpisode.get(episode)?.chapters ?? null),
    };
  }, [dataset, categories]);

  const defaultRange = useMemo(
    () =>
      episodeMax >= 500
        ? { start: '400', end: '500' }
        : { start: String(episodeMin), end: String(episodeMax) },
    [episodeMax, episodeMin],
  );

  const [mode, setMode] = useState<ChartMode>('explore');
  const [yScale, setYScale] = useState<YScale>('zero');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [draft, setDraft] = useState(defaultRange);
  const [applied, setApplied] = useState<[number, number] | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [mainZoom, setMainZoom] = useState<ZoomCommand>({ pct: [0, 100], signal: 0 });
  const [navZoom, setNavZoom] = useState<ZoomCommand>({ pct: [0, 100], signal: 0 });

  const mainPct = useRef<[number, number]>([0, 100]);
  const navPct = useRef<[number, number]>([0, 100]);

  const focusPct = useMemo<[number, number] | null>(
    () =>
      applied ? episodesToPercent(applied[0], applied[1], episodeMin, episodeMax) : null,
    [applied, episodeMax, episodeMin],
  );

  const pushBoth = useCallback((pct: [number, number]) => {
    mainPct.current = pct;
    navPct.current = pct;
    setMainZoom((prev) => ({ pct, signal: prev.signal + 1 }));
    setNavZoom((prev) => ({ pct, signal: prev.signal + 1 }));
  }, []);

  const handleMainZoom = useCallback((pct: [number, number]) => {
    mainPct.current = pct;
    if (near(pct, navPct.current)) return;
    navPct.current = pct;
    setNavZoom((prev) => ({ pct, signal: prev.signal + 1 }));
  }, []);

  const handleNavigatorZoom = useCallback((pct: [number, number]) => {
    navPct.current = pct;
    if (near(pct, mainPct.current)) return;
    mainPct.current = pct;
    setMainZoom((prev) => ({ pct, signal: prev.signal + 1 }));
  }, []);

  const handleModeChange = useCallback(
    (next: ChartMode) => {
      if (next === mode) return;
      setMode(next);
      setRangeError(null);

      if (next === 'explore') {
        setApplied(null);
        setYScale('zero');
        pushBoth([0, 100]);
      } else if (applied) {
        pushBoth(episodesToPercent(applied[0], applied[1], episodeMin, episodeMax));
      }
    },
    [applied, episodeMax, episodeMin, mode, pushBoth],
  );

  const handleApply = useCallback(() => {
    const startText = draft.start.trim();
    const endText = draft.end.trim();

    if (!startText || !endText) {
      setRangeError('Enter both a start and an end episode.');
      return;
    }

    if (!/^\d+$/.test(startText) || !/^\d+$/.test(endText)) {
      setRangeError('Episode numbers must be whole numbers.');
      return;
    }

    const start = Number(startText);
    const end = Number(endText);

    if (start < episodeMin || start > episodeMax) {
      setRangeError(
        `Start must fall between episode ${formatInt(episodeMin)} and ${formatInt(episodeMax)}.`,
      );
      return;
    }

    if (end < episodeMin || end > episodeMax) {
      setRangeError(
        `End must fall between episode ${formatInt(episodeMin)} and ${formatInt(episodeMax)}.`,
      );
      return;
    }

    if (start > end) {
      setRangeError('Start must not be after end.');
      return;
    }

    setRangeError(null);
    setApplied([start, end]);
    setMode('range');
    pushBoth(episodesToPercent(start, end, episodeMin, episodeMax));
  }, [draft, episodeMax, episodeMin, pushBoth]);

  const handleResetRange = useCallback(() => {
    setDraft(defaultRange);
    setApplied(null);
    setRangeError(null);
    setYScale('zero');
    pushBoth([0, 100]);
  }, [defaultRange, pushBoth]);

  const handleFullSeries = useCallback(() => {
    setMode('explore');
    setApplied(null);
    setRangeError(null);
    setYScale('zero');
    pushBoth([0, 100]);
  }, [pushBoth]);

  return (
    <section className="section" id="chart">
      <div className="shell">
        <SectionHead
          index="02"
          label="Episode-by-Episode"
          title="One bar for every anime episode"
          lede="Each episode is one bar — or one point on the line when you toggle the view — and its height is its chapter-equivalents: manga chapters, each split evenly across the episodes that adapt it, so no chapter is counted twice. Zoom, pan or focus on a range without losing your place in the full series."
        />

        <div className="chart-panel">
          <header className="chart-panel__head">
            <div className="chart-panel__titles">
              <h3 className="chart-panel__title">Chapter-equivalents per episode</h3>
              <p className="chart-panel__meta">
                {formatInt(dataset.categories.length)} episode positions · {formatInt(stats.distinctChapters)} chapters mapped
              </p>
            </div>
            <ChartModeSelector mode={mode} onChange={handleModeChange} />
          </header>

          {mode === 'range' ? (
            <RangeSelector
              episodeMin={episodeMin}
              episodeMax={episodeMax}
              start={draft.start}
              end={draft.end}
              onChange={setDraft}
              onApply={handleApply}
              onReset={handleResetRange}
              error={rangeError}
              applied={applied}
            />
          ) : null}

          <div className="chart-panel__scale">
            <div className="chart-panel__control">
              <span className="axis-caption">Chart</span>
              <div className="segmented segmented--tiny" role="group" aria-label="Chart type">
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={chartType === 'bar'}
                  onClick={() => setChartType('bar')}
                >
                  Bars
                </button>
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={chartType === 'line'}
                  onClick={() => setChartType('line')}
                >
                  Line
                </button>
              </div>
            </div>

            <div className="chart-panel__control">
              <span className="axis-caption">Y-axis</span>
              <div className="segmented segmented--tiny" role="group" aria-label="Y-axis scale">
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={yScale === 'zero'}
                  onClick={() => setYScale('zero')}
                >
                  0 → max
                </button>
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={yScale === 'fit'}
                  onClick={() => setYScale('fit')}
                >
                  Auto-fit
                </button>
              </div>
            </div>

            <span className="chart-panel__scale-note">
              {yScale === 'zero'
                ? `Zero-based, so ranges stay comparable. The series peak is ${formatEquivalent(stats.max)} chapter-equivalents; most episodes sit at or below one, so choose Auto-fit to read their differences.`
                : 'Scaled to the episodes in view so small differences read clearly. Heights are not comparable with another range — choose 0 → max to compare.'}
            </span>
          </div>

          <MainChart
            categories={categories}
            values={values}
            chapterLists={chapterLists}
            globalMax={stats.max}
            yScale={yScale}
            chartType={chartType}
            mode={mode}
            focusPct={focusPct}
            zoom={mainZoom}
            onZoom={handleMainZoom}
            onFullSeries={handleFullSeries}
            onHoverEpisode={onHoverEpisode}
          />

          <div className="navigator">
            <div className="navigator__head">
              <span className="navigator__title">Overview navigator</span>
              <span className="navigator__hint">
                The full series, always — drag either handle to move the window
              </span>
            </div>
            <OverviewNavigator
              categories={categories}
              values={values}
              globalMax={stats.max}
              zoom={navZoom}
              onZoom={handleNavigatorZoom}
            />
            <div className="navigator__axis">
              <span>EP {formatInt(episodeMin)}</span>
              <span>EP {formatInt(episodeMax)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
