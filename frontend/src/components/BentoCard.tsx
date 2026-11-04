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
    2: 'col-span-1 md:col-span-2',
    3: 'col-span-1 md:col-span-3',
    4: 'col-span-1 md:col-span-4',
  }[colSpan];

  return (
    <div
      className={`relative p-6 rounded-3xl bg-[#0A0A0A] border border-white/5 hover:border-white/20 transition-colors duration-500 overflow-hidden backdrop-blur-xl group flex flex-col justify-between ${colSpanClasses} ${className}`}
      style={{
        boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.03), 0 20px 50px -20px rgba(0, 0, 0, 0.7)',
      }}
    >
      {/* Specular Radial Glow on Hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.05) 0%, transparent 70%)',
        }}
      />

      {/* Subtle Dot Grid Background */}
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Card Header (if tag or title provided) */}
      {(tag || title || badge) && (
        <div className="relative z-10 flex items-start justify-between mb-4">
          <div className="space-y-1">
            {tag && (
              <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#00F5FF]">
                {tag}
              </span>
            )}
            {title && (
              <h3 className="text-xl font-black uppercase tracking-tight text-white overflow-wrap-break-word">
                {title}
              </h3>
            )}
          </div>
          {badge && <div className="relative z-10">{badge}</div>}
        </div>
      )}

      {/* Card Content Slot */}
      <div className="relative z-10 flex-1 flex flex-col justify-between">
        {children}
      </div>
    </div>
  );
};
