export function formatNaira(amount: number): string {
  return `₦${Number(amount).toFixed(2)}`;
}
