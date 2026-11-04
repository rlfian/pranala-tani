import React from 'react';

interface BentoCardProps {
  tag?: string;
  title?: string;
  badge?: React.ReactNode;
  colSpan?: 1 | 2 | 3 | 4;
  className?: string;
  children: React.ReactNode;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  tag,
  title,
  badge,
  colSpan = 1,
  className = '',
  children,
}) => {
  const colSpanClasses = {
    1: 'col-span-1',
    2: 'col-span-1 lg:col-span-2',
    3: 'col-span-1 lg:col-span-3',
    4: 'col-span-1 lg:col-span-4',
  }[colSpan];

  return (
    <div
      className={`relative p-5 md:p-6 rounded-3xl bg-[#111315] border border-white/[0.07] hover:border-white/[0.18] transition-colors duration-300 overflow-hidden backdrop-blur-xl flex flex-col justify-between ${colSpanClasses} ${className}`}
      style={{
        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.02)',
      }}
    >
      {/* Subtle Specular Radial Light on Top */}
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.03) 0%, transparent 60%)',
        }}
      />

      {/* Card Header */}
      {(tag || title || badge) && (
        <div className="relative z-10 flex items-start justify-between gap-4 mb-4 pb-3 border-b border-white/[0.05]">
          <div className="space-y-1">
            {tag && (
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#10B981]">
                {tag}
              </span>
            )}
            {title && (
              <h3 className="text-lg md:text-xl font-bold tracking-tight text-white break-words">
                {title}
              </h3>
            )}
          </div>
          {badge && <div className="relative z-10 shrink-0">{badge}</div>}
        </div>
      )}

      {/* Card Content Slot */}
      <div className="relative z-10 flex-1 flex flex-col justify-between">
        {children}
      </div>
    </div>
  );
};
