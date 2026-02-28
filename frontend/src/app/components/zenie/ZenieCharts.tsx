import React from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, LineChart, Line, ResponsiveContainer } from 'recharts';

interface DonutChartProps {
  value: number;
  color?: string;
  size?: number;
  className?: string;
}

export function DonutChart({ value, color = '#10B981', size = 80, className = '' }: DonutChartProps) {
  const data = [
    { value: value },
    { value: 100 - value }
  ];

  const getColor = (percentage: number) => {
    if (percentage >= 75) return '#10B981';
    if (percentage >= 50) return '#F59E0B';
    return '#EF4444';
  };

  const fillColor = color === 'auto' ? getColor(value) : color;

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="70%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            dataKey="value"
          >
            <Cell fill={fillColor} />
            <Cell fill="#E9E9E9" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-semibold" style={{ color: fillColor }}>{value}%</span>
      </div>
    </div>
  );
}

interface MiniBarChartProps {
  data: number[];
  className?: string;
}

export function MiniBarChart({ data, className = '' }: MiniBarChartProps) {
  const chartData = data.map((value, index) => ({ value, index }));

  return (
    <div className={`h-16 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <Bar dataKey="value" fill="#EDE7FF" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface AnalyticsBarChartProps {
  data: { hour: string; usage: number }[];
  className?: string;
}

export function AnalyticsBarChart({ data, className = '' }: AnalyticsBarChartProps) {
  return (
    <div className={`h-48 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="hour" stroke="#6B7280" />
          <YAxis stroke="#6B7280" />
          <Bar dataKey="usage" fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
          <defs>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A58CFF" />
              <stop offset="100%" stopColor="#79E8E8" />
            </linearGradient>
          </defs>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface AnalyticsPieChartProps {
  data: { name: string; value: number; color: string }[];
  className?: string;
}

export function AnalyticsPieChart({ data, className = '' }: AnalyticsPieChartProps) {
  return (
    <div className={`h-48 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="80%"
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

interface AnalyticsLineChartProps {
  data: { day: string; hours: number }[];
  className?: string;
}

export function AnalyticsLineChart({ data, className = '' }: AnalyticsLineChartProps) {
  return (
    <div className={`h-48 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="day" stroke="#6B7280" />
          <YAxis stroke="#6B7280" />
          <Line 
            type="monotone" 
            dataKey="hours" 
            stroke="#A58CFF" 
            strokeWidth={3}
            dot={{ fill: '#A58CFF', r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
