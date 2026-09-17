const UNIT_MULTIPLIERS_MS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/** Parses JWT-style durations ("15m", "7d", "3600s") into milliseconds. */
export const durationToMs = (duration: string): number => {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());

  if (!match) {
    throw new Error(
      `Unsupported duration "${duration}". Expected a value like 15m, 24h or 7d.`,
    );
  }

  return Number(match[1]) * UNIT_MULTIPLIERS_MS[match[2]];
};

export const durationToSeconds = (duration: string): number =>
  Math.floor(durationToMs(duration) / 1000);
