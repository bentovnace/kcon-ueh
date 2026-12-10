import React from 'react';

export interface KpiStatCardProps {
  value: React.ReactNode;
  label: string;
  sublabel: string;
  valueColor?: string;
}

export const KpiStatCard: React.FC<KpiStatCardProps> = ({
  value,
  label,
  sublabel,
  valueColor,
}) => (
  <div className="admin-stat-tile">
    <b style={valueColor ? { color: valueColor } : undefined}>{value}</b>
    <span>{label}</span>
    <small>{sublabel}</small>
  </div>
);
