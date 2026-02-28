import React from 'react';

interface ZenieLogoProps {
  size?: 'sm' | 'md' | 'lg';
  withGlow?: boolean;
  className?: string;
}

export function ZenieLogo({ size = 'md', withGlow = false, className = '' }: ZenieLogoProps) {
  const sizes = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl'
  };

  return (
    <div className={`${sizes[size]} ${className}`}>
      <div className={`w-full h-full rounded-full bg-gradient-to-br from-[#FFF9E6] to-[#F9EFAF] 
        flex items-center justify-center font-semibold text-gray-800 
        ${withGlow ? 'shadow-[0_0_20px_rgba(249,239,175,0.5)]' : 'shadow-sm'}`}>
        Z
      </div>
    </div>
  );
}

export function ZenieAvatar({ size = 'md', withGlow = true, className = '' }: ZenieLogoProps) {
  return <ZenieLogo size={size} withGlow={withGlow} className={className} />;
}
