import React from 'react';

interface BoogleLogoProps {
  size?: 'header' | 'hero';
  showIt?: boolean;
  className?: string;
}

export const BoogleLogo: React.FC<BoogleLogoProps> = ({
  size = 'hero',
  showIt = true,
  className = '',
}) => {
  const sizeClass =
    size === 'hero'
      ? 'text-5xl sm:text-6xl md:text-7xl tracking-tight font-extrabold'
      : 'text-xl sm:text-2xl tracking-tight font-extrabold';

  return (
    <span className={`font-display inline-flex items-baseline select-none whitespace-nowrap shrink-0 ${sizeClass} ${className}`}>
      <span className="text-[#2563EB]">B</span>
      <span className="text-[#DC2626]">o</span>
      <span className="text-[#EAB308]">o</span>
      <span className="text-[#2563EB]">g</span>
      <span className="text-[#16A34A]">l</span>
      <span className="text-[#DC2626]">e</span>
      {showIt && (
        <span className="ml-2 font-semibold text-slate-800 dark:text-slate-100">
          It
        </span>
      )}
    </span>
  );
};
