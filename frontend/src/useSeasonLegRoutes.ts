import { useEffect, useState } from 'react';
import { loadSeasonLegRoutes, type CrossingDirection, type SeasonLegRoute } from './archive';

export function useSeasonLegRoutes(season: string, direction: CrossingDirection, from: number, to: number) {
  const [routes, setRoutes] = useState<SeasonLegRoute[] | 'failed'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonLegRoutes(season, direction, from, to, controller.signal).then(result => {
      if (!controller.signal.aborted) setRoutes(result);
    }, () => {
      if (!controller.signal.aborted) setRoutes('failed');
    });
    return () => controller.abort();
  }, [season, direction, from, to, attempt]);

  return { routes, retry: () => {
    setRoutes(undefined);
    setAttempt(count => count + 1);
  } };
}
