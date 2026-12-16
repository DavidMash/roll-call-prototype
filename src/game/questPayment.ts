/** Round an exact rational Gold amount once, using its unrounded tier. */
export function roundQuestPayment(numerator: bigint, denominator = 1n): number {
  if (numerator < 0n || denominator <= 0n) throw new Error('Invalid Quest payment.');
  if (numerator === 0n) return 0;
  const step = numerator < 100n * denominator ? 5n : numerator < 500n * denominator ? 10n
    : numerator < 1000n * denominator ? 50n : 100n;
  const divisor = step * denominator;
  const rounded = (2n * numerator + divisor) / (2n * divisor) * step;
  if (rounded === 0n) return 5;
  return Number(rounded > BigInt(Number.MAX_SAFE_INTEGER) ? BigInt(Number.MAX_SAFE_INTEGER) : rounded);
}
