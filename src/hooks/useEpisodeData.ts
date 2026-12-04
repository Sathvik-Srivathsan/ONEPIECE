import { useCallback, useEffect, useState } from 'react';
import dataUrl from '../data/adaptation.json?url';
import type { ArchiveModel } from '../types/episode';
import { buildDataset, DataError } from '../utils/datasetParser';
import { buildArchiveModel } from '../utils/statistics';

export type DataState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; model: ArchiveModel };

let pending: Promise<ArchiveModel> | null = null;

function loadModel(): Promise<ArchiveModel> {
  if (!pending) {
    pending = fetch(dataUrl)
      .then((response) => {
        if (!response.ok) {
          throw new DataError(
            `The mapping file could not be loaded (HTTP ${response.status}).`,
          );
        }
        return response.json() as Promise<unknown>;
      })
      .then((payload) => buildArchiveModel(buildDataset(payload, 'adaptation.json')))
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
