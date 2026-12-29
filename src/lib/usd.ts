// The shop's own rounded rate, for an estimate on the English page only.
// Rupiah is the real price. Change the rate here, nothing is fetched.
export const IDR_PER_USD = 18000

export function formatUsd(price: number): string {
  return `$${Math.round(price / IDR_PER_USD)}`
}
