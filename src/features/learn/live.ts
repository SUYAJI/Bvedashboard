// The series and the episode that is live, and where it is found. Kept apart from the catalog so
// the bar that follows the member between screens does not carry the whole catalog with it.
export const LIVE = { series: 'orchestrator', episode: 'stone-soup' } as const;
export const livePath = `/learn/${LIVE.series}/${LIVE.episode}`;
export const liveSeriesPath = `/learn/${LIVE.series}`;
