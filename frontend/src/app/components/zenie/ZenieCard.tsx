import React from 'react';

interface ZenieCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'gradient-yellow' | 'gradient-lavender' | 'gradient-mint' | 'dark';
  className?: string;
  radius?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
}

export function ZenieCard({ 
  children, 
  variant = 'default', 
  className = '',
  radius = 'lg',
  onClick
}: ZenieCardProps) {
  const radiusClasses = {
    sm: 'rounded-[12px]',
    md: 'rounded-[20px]',
    lg: 'rounded-[24px]',
    xl: 'rounded-[28px]'
  };

  const variantClasses = {
    default: 'bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]',
    'gradient-yellow': 'zenie-gradient-yellow shadow-[0_2px_8px_rgba(0,0,0,0.04)]',
    'gradient-lavender': 'zenie-gradient-lavender shadow-[0_2px_8px_rgba(0,0,0,0.04)]',
    'gradient-mint': 'zenie-gradient-mint shadow-[0_2px_8px_rgba(0,0,0,0.04)]',
    dark: 'bg-gradient-to-br from-[#0D0F2A] to-[#241F45] shadow-[0_4px_12px_rgba(0,0,0,0.3)]'
  };

  return (
    <div
      onClick={onClick}
      className={`${radiusClasses[radius]} ${variantClasses[variant]} p-4 ${className} ${onClick ? 'cursor-pointer' : ''}`}
    >
      {children}
    </div>
  );
}

interface TaskCardProps {
  title: string;
  progress: number;
  urgency?: 'high' | 'medium' | 'low';
  subtasks?: number;
  className?: string;
}

export function TaskCard({ title, progress, urgency = 'low', subtasks, className = '' }: TaskCardProps) {
  const urgencyColors = {
    high: 'border-l-[#EF4444]',
    medium: 'border-l-[#F59E0B]',
    low: 'border-l-[#10B981]'
  };

  return (
    <ZenieCard className={`border-l-4 ${urgencyColors[urgency]} ${className}`}>
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <h3 className="text-gray-800 font-medium">{title}</h3>
          {subtasks && (
            <span className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-600">
              {subtasks} tasks
            </span>
          )}
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#A58CFF] to-[#79E8E8] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </ZenieCard>
  );
}

interface CountdownCardProps {
  title: string;
  daysLeft: number;
  date: string;
  className?: string;
}

export function CountdownCard({ title, daysLeft, date, className = '' }: CountdownCardProps) {
  return (
    <ZenieCard variant="gradient-yellow" className={className} radius="xl">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm text-gray-600">Upcoming Exam</p>
          <h3 className="text-xl font-semibold text-gray-800">{title}</h3>
          <p className="text-sm text-gray-500">{date}</p>
        </div>
        <div className="text-center bg-white/60 rounded-[16px] px-6 py-4">
          <div className="text-4xl font-bold text-gray-800">{daysLeft}</div>
          <div className="text-sm text-gray-600">days left</div>
        </div>
      </div>
    </ZenieCard>
  );
}
