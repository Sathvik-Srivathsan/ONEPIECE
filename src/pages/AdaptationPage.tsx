import { useState } from 'react';
import { useEpisodeData } from '../hooks/useEpisodeData';
import { ChartSection } from '../components/ChartSection';
import { DistributionSection } from '../components/DistributionSection';
import { EpisodeExplorer } from '../components/EpisodeExplorer';
import { Hero } from '../components/Hero';
import { PageFrame } from '../components/PageFrame';
import { StateScreen } from '../components/StateScreen';
import { StatsSection } from '../components/StatsSection';
import { formatInt } from '../utils/format';

export function AdaptationPage() {
  const { state, retry } = useEpisodeData();
  // Hovering a chart point sets the episode the table at the end highlights.
  const [focusEpisode, setFocusEpisode] = useState<number | null>(null);

  if (state.status === 'loading') {
    return (
      <StateScreen
        variant="loading"
        title="Reading the episode map"
        body="Reading the episode-to-chapter records, splitting each chapter across the episodes that adapt it, and validating every row before anything is drawn."
      />
    );
  }

  if (state.status === 'error') {
    return (
      <StateScreen
        variant="error"
        title="The mapping file could not be read"
        body={`${state.message} Nothing is being invented to fill the gap, so the archive stays empty until the file loads.`}
        onRetry={retry}
      />
    );
  }

  const { model } = state;

  if (model.dataset.records.length === 0) {
    return (
      <StateScreen
        variant="error"
        title="No valid episode records were found"
        body="The file loaded, but no row contained both a readable episode number and a readable chapter list. Check the source file and try again."
        onRetry={retry}
      />
    );
  }

  const { dataset, stats } = model;

  return (
    <PageFrame
      footerExtra={
        <p className="site-footer__fine">
          Source: {dataset.sourceLabel} — {formatInt(dataset.rawRowCount)} data rows,{' '}
          {formatInt(stats.episodeCount)} validated records, {formatInt(dataset.rejected.length)}{' '}
          excluded. Each manga chapter contributes one unit, divided across the episodes that adapt
          it, so {formatInt(stats.distinctChapters)} mapped chapters add up to{' '}
          {formatInt(stats.distinctChapters)} chapter-equivalents. A zero is a recorded value, not
          a missing one, and a missing episode is a gap rather than a zero bar.
        </p>
      }
    >
      <Hero dataset={dataset} stats={stats} />
      <StatsSection model={model} />
      <ChartSection model={model} onHoverEpisode={setFocusEpisode} />
      <DistributionSection model={model} />
      <EpisodeExplorer records={dataset.records} focusEpisode={focusEpisode} />
    </PageFrame>
  );
}
