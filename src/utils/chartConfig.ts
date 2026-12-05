import type { EChartsOption } from 'echarts';
import type { ChartType, YScale } from '../types/episode';
import { formatChapterList, formatEquivalent, formatInt, formatPercent } from './format';

export const palette = {
  bgPrimary: '#10171B',
  bgSecondary: '#172329',
  bgElevated: '#203039',
  accent: '#27B8A4',
  accentSoft: '#75D6C6',
  gold: '#D7AA62',
  coral: '#E17B73',
  textPrimary: '#F3F1E9',
  textSecondary: '#A2B0B5',
  textMuted: '#71838A',
  border: '#293A40',
  grid: '#223238',
  axis: '#35474E',
};

export const MONO_FONT =
  "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export const SANS_FONT =
  "'Inter', -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Half-chapter ticks print as 0, 0.5, 1, … with no float-artifact digits. */
export function formatAxisTick(value: number): string {
  const rounded = Math.round(value * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function visibleEpisodeCount(pct: [number, number], total: number): number {
  if (total <= 1) return Math.max(total, 1);
  const startIndex = Math.round((clamp(pct[0], 0, 100) / 100) * (total - 1));
  const endIndex = Math.round((clamp(pct[1], 0, 100) / 100) * (total - 1));
  return Math.max(1, endIndex - startIndex + 1);
}

export function labelIntervalFor(visible: number): number {
  if (visible > 800) return 100;
  if (visible > 600) return 75;
  if (visible > 300) return 50;
  if (visible > 100) return 15;
  if (visible > 30) return 5;
  return 0;
}

export function computeLabelInterval(visible: number, width: number): number {
  const base = labelIntervalFor(visible);
  if (!Number.isFinite(width) || width <= 0) return base;

  const maxLabels = Math.max(2, Math.floor(width / 58));
  const spacing = Math.max(0, Math.ceil(visible / maxLabels) - 1);
  return Math.max(base, spacing);
}

export function percentToEpisodes(
  pct: [number, number],
  categories: number[],
): [number, number] {
  if (categories.length === 0) return [0, 0];
  const last = categories.length - 1;
  const startIndex = clamp(Math.round((pct[0] / 100) * last), 0, last);
  const endIndex = clamp(Math.round((pct[1] / 100) * last), 0, last);
  return [categories[startIndex], categories[endIndex]];
}

export function episodesToPercent(
  startEpisode: number,
  endEpisode: number,
  episodeMin: number,
  episodeMax: number,
): [number, number] {
  if (episodeMax <= episodeMin) return [0, 100];
  const span = episodeMax - episodeMin;
  return [
    clamp(((startEpisode - episodeMin) / span) * 100, 0, 100),
    clamp(((endEpisode - episodeMin) / span) * 100, 0, 100),
  ];
}

function tooltipCard(options: {
  eyebrow: string;
  heading: string;
  value: string;
  unit: string;
  footnote?: string;
  notes?: string[];
}): string {
  const footnote = options.footnote
    ? `<span class="chart-tooltip__footnote">${options.footnote}</span>`
    : '';
  const notes = (options.notes ?? [])
    .filter(Boolean)
    .map((note) => `<span class="chart-tooltip__footnote">${note}</span>`)
    .join('');

  return `
    <div class="chart-tooltip__card">
      <span class="chart-tooltip__eyebrow">${options.eyebrow}</span>
      <span class="chart-tooltip__heading">${options.heading}</span>
      <span class="chart-tooltip__rule" aria-hidden="true"></span>
      <span class="chart-tooltip__metric"><strong>${options.value}</strong><span>${options.unit}</span></span>
      ${footnote}
      ${notes}
    </div>
  `;
}

export interface MainChartInput {
  categories: number[];
  values: (number | null)[];
  /** The actual manga chapters per episode, aligned with `categories`. */
  chapterLists: (number[] | null)[];
  globalMax: number;
  yScale: YScale;
  chartType: ChartType;
  zoomPct: [number, number];
  labelInterval: number;
  reduceMotion: boolean;
}

export function buildMainChartOption(input: MainChartInput): EChartsOption {
  const {
    categories,
    values,
    chapterLists,
    globalMax,
    yScale,
    chartType,
    zoomPct,
    labelInterval,
    reduceMotion,
  } = input;

  const series =
    chartType === 'line'
      ? {
          name: 'Chapter equivalents',
          type: 'line' as const,
          data: values,
          connectNulls: false,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { color: palette.accent, width: 1.8 },
          itemStyle: { color: palette.accent },
          // Hovering emphasises only the one point under the cursor: with no
          // emphasis.lineStyle the whole series line never recolours.
          emphasis: {
            scale: false,
            itemStyle: {
              color: palette.gold,
              borderColor: palette.bgPrimary,
              borderWidth: 2,
            },
          },
          animationDuration: 650,
        }
      : {
          name: 'Chapter equivalents',
          type: 'bar' as const,
          data: values,
          barWidth: '84%',
          itemStyle: { color: palette.accent },
          emphasis: { itemStyle: { color: palette.gold } },
          blur: { itemStyle: { opacity: 0.35 } },
          animationDuration: 600,
          animationDelay: (index: number) =>
            reduceMotion ? 0 : Math.min(index * 0.4, 220),
        };

  return {
    animation: !reduceMotion,
    animationDuration: 650,
    animationEasing: 'cubicOut',
    backgroundColor: 'transparent',
    textStyle: { fontFamily: SANS_FONT },
    grid: { left: 54, right: 18, top: 44, bottom: 46, containLabel: false },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      className: 'chart-tooltip',
      extraCssText: 'box-shadow: none; border-radius: 0;',
      axisPointer:
        chartType === 'line'
          ? {
              type: 'line',
              lineStyle: { color: 'rgba(215, 170, 98, 0.55)', width: 1, type: 'dashed' },
            }
          : {
              type: 'shadow',
              shadowStyle: { color: 'rgba(39, 184, 164, 0.08)' },
            },
      formatter: (params: any) => {
        const item = Array.isArray(params) ? params[0] : params;
        if (!item) return '';
        if (item.value === null || item.value === undefined) return '';

        const chapters = Number(item.value);
        const episode = Number(item.name);
        if (!Number.isFinite(chapters) || !Number.isFinite(episode)) return '';

        const index = Number(item.dataIndex);
        const chapterList = chapterLists[index] ?? [];

        return tooltipCard({
          eyebrow: 'Episode',
          heading: formatInt(episode),
          value: formatEquivalent(chapters),
          unit: 'chapter-equivalents',
          notes: [
            `Raw count: ${formatInt(chapterList.length)} distinct ${chapterList.length === 1 ? 'chapter' : 'chapters'}`,
            `Manga chapters: ${chapterList.length > 0 ? chapterList.map((chapter) => formatInt(chapter)).join(', ') : 'none'}`,
          ],
        });
      },
    },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      axisLine: { lineStyle: { color: palette.axis } },
      axisTick: { show: false },
      axisLabel: {
        color: palette.textMuted,
        fontFamily: MONO_FONT,
        fontSize: 10,
        interval: labelInterval,
        margin: 14,
        hideOverlap: true,
      },
      axisPointer: {
        lineStyle: { color: 'transparent' },
        label: {
          backgroundColor: palette.bgElevated,
          borderColor: palette.border,
          borderWidth: 1,
          padding: [5, 8],
          color: palette.textPrimary,
          fontFamily: MONO_FONT,
          fontSize: 10,
          formatter: (params: any) => `EP ${formatInt(Number(params.value))}`,
        },
      },
    },
    yAxis: {
      type: 'value',
      name: 'Chapter-equivalent content',
      nameLocation: 'end',
      nameGap: 18,
      nameTextStyle: {
        color: palette.textMuted,
        fontFamily: MONO_FONT,
        fontSize: 10,
        align: 'left',
      },
      min: 0,
      // Episode scores are fractions (1/|E(c)|), so tick the axis every half
      // chapter. A fixed interval is what actually keeps the labels decimal:
      // with only max+splitNumber, ECharts rounds the interval up to whole
      // numbers and a 0.33 bar reads as if it snapped to an integer.
      max: yScale === 'zero' ? Math.ceil(globalMax * 2) / 2 : undefined,
      interval: 0.5,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: palette.textMuted,
        fontFamily: MONO_FONT,
        fontSize: 10,
        margin: 12,
        formatter: (value: number) => formatAxisTick(value),
      },
      splitLine: { lineStyle: { color: palette.grid, width: 1 } },
    },
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: 0,
        start: zoomPct[0],
        end: zoomPct[1],
        filterMode: 'filter',
        zoomOnMouseWheel: true,
        moveOnMouseMove: true,
        moveOnMouseWheel: false,
        preventDefaultMouseMove: false,
      },
      {
        // A slim horizontal scrollbar for panning along the series.
        type: 'slider',
        xAxisIndex: 0,
        start: zoomPct[0],
        end: zoomPct[1],
        filterMode: 'filter',
        height: 11,
        bottom: 4,
        showDetail: false,
        showDataShadow: false,
        brushSelect: false,
        borderColor: 'transparent',
        backgroundColor: 'rgba(32, 48, 57, 0.85)',
        fillerColor: 'rgba(215, 170, 98, 0.4)',
        handleSize: '80%',
        handleStyle: {
          color: palette.gold,
          borderColor: 'rgba(16, 23, 27, 0.9)',
          borderWidth: 1,
        },
        moveHandleSize: 0,
        dataBackground: { lineStyle: { color: 'transparent' }, areaStyle: { color: 'transparent' } },
        selectedDataBackground: { lineStyle: { color: 'transparent' }, areaStyle: { color: 'transparent' } },
        labelFormatter: '',
        textStyle: { color: 'transparent' },
      },
    ],
    series: [series],
  };
}

export interface NavigatorInput {
  categories: number[];
  values: (number | null)[];
  globalMax: number;
  zoomPct: [number, number];
}

export function buildNavigatorOption(input: NavigatorInput): EChartsOption {
  const { categories, values, globalMax, zoomPct } = input;

  return {
    animation: false,
    backgroundColor: 'transparent',
    grid: { left: 0, right: 0, top: 4, bottom: 44, containLabel: false },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      show: false,
    },
    yAxis: { type: 'value', show: false, min: 0, max: globalMax },
    dataZoom: [
      {
        type: 'slider',
        xAxisIndex: 0,
        start: zoomPct[0],
        end: zoomPct[1],
        height: 32,
        bottom: 6,
        filterMode: 'none',
        showDetail: false,
        showDataShadow: false,
        brushSelect: false,
        borderColor: 'transparent',
        backgroundColor: 'rgba(32, 48, 57, 0.55)',
        fillerColor: 'rgba(39, 184, 164, 0.14)',
        handleSize: '95%',
        handleStyle: {
          color: palette.gold,
          borderColor: palette.gold,
          borderWidth: 1,
        },
        moveHandleStyle: { color: palette.textMuted, opacity: 0.5 },
        dataBackground: {
          lineStyle: { color: 'rgba(39, 184, 164, 0.25)', width: 1 },
          areaStyle: { color: 'rgba(39, 184, 164, 0.08)' },
        },
        selectedDataBackground: {
          lineStyle: { color: palette.accent, width: 1 },
          areaStyle: { color: 'rgba(39, 184, 164, 0.16)' },
        },
      },
    ],
    series: [
      {
        type: 'bar',
        data: values,
        barWidth: '96%',
        silent: true,
        clip: true,
        emphasis: { disabled: true },
        animation: false,
        itemStyle: { color: 'rgba(117, 214, 198, 0.45)' },
      },
    ],
  };
}

export interface FeatureChartInput {
  categories: number[];
  values: (number | null)[];
  globalMax: number;
  reduceMotion: boolean;
}

export function buildFeatureChartOption(input: FeatureChartInput): EChartsOption {
  const { categories, values, globalMax, reduceMotion } = input;

  return {
    animation: !reduceMotion,
    animationDuration: 700,
    animationEasing: 'cubicOut',
    backgroundColor: 'transparent',
    grid: { left: 0, right: 0, top: 8, bottom: 8, containLabel: false },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      className: 'chart-tooltip',
      extraCssText: 'box-shadow: none; border-radius: 0;',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(39, 184, 164, 0.1)' } },
      formatter: (params: any) => {
        const item = Array.isArray(params) ? params[0] : params;
        if (!item || item.value === null || item.value === undefined) return '';

        const chapters = Number(item.value);
        const episode = Number(item.name);
        if (!Number.isFinite(chapters) || !Number.isFinite(episode)) return '';

        return tooltipCard({
          eyebrow: 'Episode',
          heading: formatInt(episode),
          value: formatEquivalent(chapters),
          unit: 'chapter-equivalents',
        });
      },
    },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      show: false,
    },
    yAxis: {
      type: 'value',
      show: false,
      min: 0,
      max: globalMax,
      splitNumber: 3,
    },
    series: [
      {
        type: 'bar',
        data: values,
        barWidth: '88%',
        itemStyle: { color: palette.accent },
        emphasis: { itemStyle: { color: palette.gold } },
        animationDuration: 640,
      },
    ],
  };
}

export interface DistributionInput {
  bins: { label: string; count: number; min: number; max: number | null }[];
  /** The validated episodes inside each bin, aligned with `bins`. */
  binEpisodes: { episode: number; chapters: number[] }[][];
  total: number;
  reduceMotion: boolean;
}

export function buildDistributionOption(input: DistributionInput): EChartsOption {
  const { bins, binEpisodes, total, reduceMotion } = input;

  const rangeLabel = (index: number): string => {
    const bin = bins[index];
    if (!bin) return '';
    if (bin.max === null) return `${bin.label} chapter-equivalents`;
    if (bin.min === 0 && bin.max === 0) return 'no manga chapters adapted';
    return `${bin.label} chapter-equivalents`;
  };

  return {
    animation: !reduceMotion,
    animationDuration: 520,
    animationEasing: 'cubicOut',
    backgroundColor: 'transparent',
    textStyle: { fontFamily: SANS_FONT },
    grid: { left: 10, right: 14, top: 26, bottom: 10, containLabel: true },
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      className: 'chart-tooltip',
      extraCssText: 'box-shadow: none; border-radius: 0;',
      formatter: (params: any) => {
        const index = Number(params.dataIndex);
        const bin = bins[index];
        if (!bin) return '';

        // A bin holds many episodes, so the chapters are shown for the first few
        // in that bin and the rest are counted, never invented.
        const episodes = binEpisodes[index] ?? [];
        const sample = episodes.slice(0, 3);
        const notes = sample.map(
          (record) =>
            `EP ${formatInt(record.episode)} → ${
              record.chapters.length === 0
                ? 'no manga chapters'
                : `ch. ${formatChapterList(record.chapters)}`
            }`,
        );
        if (episodes.length > sample.length) {
          notes.push(`+${formatInt(episodes.length - sample.length)} more episodes in this bin`);
        }

        return tooltipCard({
          eyebrow: rangeLabel(index),
          heading: `${formatInt(bin.count)} ${bin.count === 1 ? 'episode' : 'episodes'}`,
          value: formatPercent(total > 0 ? bin.count / total : 0),
          unit: 'of validated episodes',
          notes,
        });
      },
    },
    xAxis: {
      type: 'category',
      data: bins.map((bin) => bin.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: palette.axis } },
      axisLabel: {
        color: palette.textMuted,
        fontFamily: MONO_FONT,
        fontSize: 10,
        interval: 0,
        margin: 12,
        hideOverlap: false,
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      minInterval: 1,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: palette.textMuted,
        fontFamily: MONO_FONT,
        fontSize: 10,
        margin: 10,
      },
      splitLine: { lineStyle: { color: palette.grid, width: 1 } },
    },
    series: [
      {
        name: 'Episodes',
        type: 'bar',
        data: bins.map((bin) => bin.count),
        barWidth: '56%',
        itemStyle: { color: palette.accent },
        emphasis: { itemStyle: { color: palette.gold } },
      },
    ],
  };
}
