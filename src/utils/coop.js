// Coop campaigns are kept apart from solo progress: each one is its own record here and
// never touches PROGRESS_KEY, so the Roadmap, achievements and solo statistics ignore it.
//   { id, lordId, partners, startedAt, endedAt, done, victory, kills }
// A campaign is running until it has an endedAt.

export const COOP_KEY = "tww3_coop";

export const COOP_COLOR = "#38bdf8";

export const isRunning = (c) => !c.endedAt;

export const newCoop = (lordId, partners) => ({
    id: `coop_${Date.now()}`,
    lordId,
    partners: partners.trim(),
    startedAt: Date.now(),
    endedAt: null,
    done: false,
    victory: null,
    kills: null,
});
