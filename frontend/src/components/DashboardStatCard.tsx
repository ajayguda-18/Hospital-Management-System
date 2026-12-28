import React from 'react';

interface DashboardStatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  detail?: React.ReactNode;
  tone?: 'teal' | 'blue' | 'green' | 'amber';
}

export const DashboardStatCard: React.FC<DashboardStatCardProps> = ({
  label,
  value,
  icon,
  detail,
  tone = 'teal',
}) => (
  <article className={`dashboard-stat-card dashboard-stat-${tone}`}>
    <span className="dashboard-stat-icon" aria-hidden="true">{icon}</span>
    <div className="dashboard-stat-copy">
      <span className="dashboard-stat-label">{label}</span>
      <strong className="dashboard-stat-value">{value}</strong>
      {detail && <span className="dashboard-stat-detail">{detail}</span>}
    </div>
  </article>
);
