export const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
export const daysAgo = (n, from = new Date()) => new Date(from.getTime() - n * 86400000);
export function periodStart(period) {
  const now = new Date();
  if (period === 'weekly') return daysAgo(7, now);
  if (period === 'monthly') return daysAgo(30, now);
  return null;
}
