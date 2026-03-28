/** Parses "₹1,499", "1499", "₹149" into integer rupees. */
export function parseRupeesToNumber(raw: string | number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  const s = String(raw).replace(/[₹,\s]/g, '');
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : 0;
}

export function formatRupeeInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
