import { useCallback, useEffect, useState } from 'react';
import csvUrl from '../../one_piece_episodes_mapping.csv?url';
import type { ArchiveModel } from '../types/episode';
import { parseEpisodeCsv } from '../utils/csvParser';
import { buildArchiveModel } from '../utils/statistics';

export type DataState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; model: ArchiveModel };

let pending: Promise<ArchiveModel> | null = null;

function loadModel(): Promise<ArchiveModel> {
  if (!pending) {
    pending = fetch(csvUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`The mapping file could not be loaded (HTTP ${response.status}).`);
        }
        return response.text();
      })
      .then((text) => buildArchiveModel(parseEpisodeCsv(text, 'one_piece_episodes_mapping.csv')))
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }

  return pending;
}

export function useEpisodeData() {
  const [state, setState] = useState<DataState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    loadModel()
      .then((model) => {
        if (!cancelled) setState({ status: 'ready', model });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'The mapping file could not be read.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    pending = null;
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
