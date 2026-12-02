import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ status, className }) => {
  const s = status ? status.toUpperCase() : '';

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  // Warranty Statuses
  if (s === 'ACTIVE') {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium';
  } else if (s === 'EXPIRING_SOON') {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200 font-medium animate-pulse';
  } else if (s === 'EXPIRED') {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200 font-medium';
  } else if (s === 'VOID') {
    colorClasses = 'bg-slate-200 text-slate-800 border-slate-300 line-through';
  }

  // Claim Statuses
  else if (s === 'SUBMITTED') {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200 font-medium';
  } else if (s === 'UNDER_REVIEW') {
    colorClasses = 'bg-indigo-50 text-indigo-700 border-indigo-200 font-medium';
  } else if (s === 'APPROVED') {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium';
  } else if (s === 'IN_REPAIR') {
    colorClasses = 'bg-purple-50 text-purple-700 border-purple-200 font-medium';
  } else if (s === 'RESOLVED') {
    colorClasses = 'bg-teal-50 text-teal-700 border-teal-200 font-medium';
  } else if (s === 'REJECTED') {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200 font-medium';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wide uppercase',
        colorClasses,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {s.replace('_', ' ')}
    </span>
  );
};
