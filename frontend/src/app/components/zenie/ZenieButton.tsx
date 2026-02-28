import React from 'react';

interface ZenieButtonProps {
  children: React.ReactNode;
  variant?: 'filled' | 'ghost' | 'pastel' | 'outlined';
  color?: 'yellow' | 'lavender' | 'mint' | 'purple' | 'cyan';
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export function ZenieButton({ 
  children, 
  variant = 'filled', 
  color = 'yellow',
  onClick,
  className = '',
  size = 'md',
  disabled = false,
  type = 'button'
}: ZenieButtonProps) {
  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3',
    lg: 'px-8 py-4 text-lg'
  };

  const baseClasses = `${sizeClasses[size]} rounded-[20px] transition-all duration-300`;
  
  const variantClasses = {
    filled: {
      yellow: 'bg-[#F9EFAF] text-gray-800 hover:bg-[#F5E89D] shadow-sm',
      lavender: 'bg-[#EDE7FF] text-purple-900 hover:bg-[#E5DDFF] shadow-sm',
      mint: 'bg-[#D5F4E6] text-emerald-900 hover:bg-[#C5F0DC] shadow-sm',
      purple: 'bg-[#A58CFF] text-white hover:bg-[#9A7EFF] shadow-sm',
      cyan: 'bg-[#79E8E8] text-gray-900 hover:bg-[#6FE2E2] shadow-sm',
    },
    outlined: {
      yellow: 'bg-transparent border-2 border-[#F9EFAF] text-gray-800 hover:bg-[#F9EFAF]/10',
      lavender: 'bg-transparent border-2 border-[#EDE7FF] text-purple-700 hover:bg-[#EDE7FF]/10',
      mint: 'bg-transparent border-2 border-[#D5F4E6] text-emerald-700 hover:bg-[#D5F4E6]/10',
      purple: 'bg-transparent border-2 border-[#A58CFF] text-purple-600 hover:bg-[#A58CFF]/10',
      cyan: 'bg-transparent border-2 border-[#79E8E8] text-cyan-600 hover:bg-[#79E8E8]/10',
    },
    ghost: {
      yellow: 'bg-transparent text-gray-700 hover:bg-[#F9EFAF]/20',
      lavender: 'bg-transparent text-purple-700 hover:bg-[#EDE7FF]/20',
      mint: 'bg-transparent text-emerald-700 hover:bg-[#D5F4E6]/20',
      purple: 'bg-transparent text-purple-400 hover:bg-[#A58CFF]/20',
      cyan: 'bg-transparent text-cyan-400 hover:bg-[#79E8E8]/20',
    },
    pastel: {
      yellow: 'bg-[#FFF9E6] text-gray-700 hover:bg-[#F9EFAF]/50',
      lavender: 'bg-[#F5F0FF] text-purple-700 hover:bg-[#EDE7FF]/50',
      mint: 'bg-[#ECFDF5] text-emerald-700 hover:bg-[#D5F4E6]/50',
      purple: 'bg-[#A58CFF]/10 text-purple-300 hover:bg-[#A58CFF]/20',
      cyan: 'bg-[#79E8E8]/10 text-cyan-300 hover:bg-[#79E8E8]/20',
    }
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant][color]} ${className} ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      {children}
    </button>
  );
}
