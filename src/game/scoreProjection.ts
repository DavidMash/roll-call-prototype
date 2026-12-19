// Only bounded display coordinates cross the bigint / number boundary.
export const goalPercent = (score: bigint, target: bigint) =>
  target <= 0n || score <= 0n ? 0 : Number(((score >= target ? target : score) * 10000n) / target) / 100;

export function goalProjection(displayed: bigint, target: bigint, endpoint: bigint | null) {
  if (endpoint === null || endpoint <= displayed || displayed >= target) return null;
  return {
    endpoint,
    from: goalPercent(displayed, target),
    to: goalPercent(endpoint, target),
    reaches: endpoint >= target,
  };
}

// Keep normal equations intact. Very large formatted integers can otherwise
// displace the controls. Accessible strings still use the complete equation.
export function fitScoreText(text: string) {
  return text.replace(/\b\d{1,3}(?:,\d{3}){10,}\b/g, (token) => {
    const digits = token.replaceAll(',', '');
    return digits[0] + '.' + digits.slice(1, 4) + 'e' + (digits.length - 1);
  });
}
