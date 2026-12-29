// The shop's own rate for the English page. It is below the market rate on purpose, to cover exchange and payment costs.
// Rupiah is the real price. Change the rate here, nothing is fetched.
export const IDR_PER_USD = 16000

export function formatUsd(price: number): string {
  return `$${Math.round(price / IDR_PER_USD)}`
}
