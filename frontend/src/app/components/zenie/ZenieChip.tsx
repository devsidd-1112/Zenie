import React from 'react';

interface ZenieChipProps {
  children: React.ReactNode;
  variant?: 'default' | 'pastel-yellow' | 'pastel-lavender' | 'pastel-mint' | 'neon';
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function ZenieChip({ 
  children, 
  variant = 'default', 
  selected = false,
  onClick,
  className = ''
}: ZenieChipProps) {
  const variantClasses = {
    default: selected 
      ? 'bg-gray-800 text-white' 
      : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    'pastel-yellow': selected
      ? 'bg-[#F9EFAF] text-gray-800'
      : 'bg-[#FFF9E6] text-gray-700 hover:bg-[#F9EFAF]/50',
    'pastel-lavender': selected
      ? 'bg-[#EDE7FF] text-purple-900'
      : 'bg-[#F5F0FF] text-purple-700 hover:bg-[#EDE7FF]/50',
    'pastel-mint': selected
      ? 'bg-[#D5F4E6] text-emerald-900'
      : 'bg-[#ECFDF5] text-emerald-700 hover:bg-[#D5F4E6]/50',
    neon: selected
      ? 'bg-[#A58CFF] text-white'
      : 'bg-[#A58CFF]/20 text-purple-300 hover:bg-[#A58CFF]/30'
  };

  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm transition-all duration-200 ${variantClasses[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
