// Fractional fifths of a Goal. Only the economic projection floors whole units.
export function overkill(score: bigint, goal: bigint) {
  return { units: goal > 0n && score > goal ? (score - goal) * 5n : 0n, denominator: goal > 0n ? goal : 1n };
}

export function overkillTemper(score: bigint, goal: bigint, cap: number) {
  const { units, denominator } = overkill(score, goal);
  const whole = units / denominator;
  return whole >= cap ? cap : Number(whole);
}

// Five uncapped units give half radiance. No unbounded conversion to Number.
export function radiance(score: bigint, goal: bigint, first = false) {
  if (goal <= 0n || score < goal) return 0;
  const { units, denominator } = overkill(score, goal);
  return Math.max(first ? .42 : 0, Number(10000n * units / (units + 5n * denominator)) / 10000);
}
