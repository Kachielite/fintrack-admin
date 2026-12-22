export const fmt = {
  num: (n: number) => n.toLocaleString('en-US'),
  numK: (n: number): string => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 10_000)    return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k';
    if (n >= 1_000)     return (n / 1_000).toFixed(2).replace(/\.?0+$/, '') + 'k';
    return n.toLocaleString('en-US');
  },
  usd: (n: number, dp = 2) =>
    '$' + n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }),
  pct: (n: number, dp = 1) => n.toFixed(dp) + '%',
  cpt: (n: number) => '$' + n.toFixed(6),
  ago: (s: string | null) => {
    if (!s) return 'never';
    const hours = Math.floor((Date.now() - new Date(s).getTime()) / 3_600_000);
    if (hours < 1) return '<1h ago';
    if (hours < 48) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  },
  date: (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
};
