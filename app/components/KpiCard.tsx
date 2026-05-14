'use client';

interface KpiCardProps {
  value: number | string;
  label: string;
  highlight?: boolean;
}

export default function KpiCard({ value, label, highlight }: KpiCardProps) {
  return (
    <div className={`kpi-card ${highlight ? 'is-highlight' : ''}`}>
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
    </div>
  );
}
