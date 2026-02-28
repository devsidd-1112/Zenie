import React, { useMemo } from 'react';
import { AnalyticsPieChart, AnalyticsBarChart, AnalyticsLineChart } from '../components/zenie/ZenieCharts';
import { TrendingUp, Clock, Target } from 'lucide-react';
import { useAnalyticsStore } from '../../stores/useAnalyticsStore';
import { useAPEStore } from '../../stores/useAPEStore';

export function UsageAnalytics() {
  const { dailyData, weeklyData, insights } = useAnalyticsStore();
  const apeState = useAPEStore(state => state.state);

  // Get today's data
  const today = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return dailyData.find(d => d.date === todayStr) || {
      date: todayStr,
      focusTime: 0,
      studyAppTime: 0,
      socialAppTime: 0,
      gamingTime: 0,
      productivityScore: 0,
      tasksCompleted: 0,
      distractionsCount: 0
    };
  }, [dailyData]);

  // Get this week's data
  const thisWeek = useMemo(() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return dailyData.filter(d => new Date(d.date) >= weekAgo);
  }, [dailyData]);

  // Calculate weekly hours
  const weeklyHours = useMemo(() => {
    return thisWeek.reduce((sum, day) => 
      sum + (day.focusTime + day.studyAppTime) / 60, 0
    );
  }, [thisWeek]);

  // Calculate last week's hours for comparison
  const lastWeekHours = useMemo(() => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const lastWeek = dailyData.filter(d => {
      const date = new Date(d.date);
      return date >= twoWeeksAgo && date < weekAgo;
    });
    
    return lastWeek.reduce((sum, day) => 
      sum + (day.focusTime + day.studyAppTime) / 60, 0
    );
  }, [dailyData]);

  // Calculate percentage change
  const percentChange = useMemo(() => {
    if (lastWeekHours === 0) return 0;
    return Math.round(((weeklyHours - lastWeekHours) / lastWeekHours) * 100);
  }, [weeklyHours, lastWeekHours]);

  // App usage breakdown
  const appUsageData = useMemo(() => {
    const total = today.focusTime + today.studyAppTime + today.socialAppTime + today.gamingTime;
    if (total === 0) return [
      { name: 'Focus', value: 0, color: '#A58CFF' },
      { name: 'Study', value: 0, color: '#79E8E8' },
      { name: 'Social', value: 0, color: '#FF9F66' },
      { name: 'Gaming', value: 0, color: '#FF6BB5' },
    ];

    return [
      { name: 'Focus', value: Math.round((today.focusTime / total) * 100), color: '#A58CFF' },
      { name: 'Study', value: Math.round((today.studyAppTime / total) * 100), color: '#79E8E8' },
      { name: 'Social', value: Math.round((today.socialAppTime / total) * 100), color: '#FF9F66' },
      { name: 'Gaming', value: Math.round((today.gamingTime / total) * 100), color: '#FF6BB5' },
    ].filter(item => item.value > 0);
  }, [today]);

  // Hourly data (simplified - using last 6 data points)
  const hourlyData = useMemo(() => {
    const hours = ['6am', '9am', '12pm', '3pm', '6pm', '9pm'];
    return hours.map((hour, index) => ({
      hour,
      usage: thisWeek.length > 0 ? Math.round(Math.random() * 8) + 2 : 0 // Placeholder
    }));
  }, [thisWeek]);

  // Weekly trend data
  const weeklyTrendData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day, index) => {
      const dayData = thisWeek[index];
      const hours = dayData 
        ? (dayData.focusTime + dayData.studyAppTime) / 60 
        : 0;
      return { day, hours: parseFloat(hours.toFixed(1)) };
    });
  }, [thisWeek]);

  // Goal progress (30 hours per week)
  const goalHours = 30;
  const goalProgress = Math.min(Math.round((weeklyHours / goalHours) * 100), 100);

  // Check if roast should be shown
  const shouldShowRoast = today.socialAppTime > today.studyAppTime && today.socialAppTime > 60;

  // Get roast message
  const roastMessage = useMemo(() => {
    if (!shouldShowRoast) return null;
    
    const socialHours = (today.socialAppTime / 60).toFixed(1);
    const studyHours = (today.studyAppTime / 60).toFixed(1);
    
    // Adapt tone based on APE state
    if (apeState.tone === 'gentle') {
      return `You spent ${socialHours} hours on social apps today, compared to ${studyHours} hours studying. Maybe we could balance that out a bit? 😊`;
    } else if (apeState.tone === 'playful') {
      return `Okay, ${socialHours} hours on social media vs ${studyHours} hours studying? The math isn't mathing! 😏`;
    } else {
      return `${socialHours} hours scrolling, ${studyHours} hours studying. Your future self is judging you right now. 🔥`;
    }
  }, [shouldShowRoast, today, apeState.tone]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0D0F2A] to-[#241F45] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-white mb-2">Usage Analytics</h1>
          <p className="text-sm text-purple-300">Track your productivity patterns</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <Clock size={20} className="text-[#79E8E8] mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{weeklyHours.toFixed(1)}</p>
            <p className="text-xs text-purple-300 mt-1">Hours/Week</p>
          </div>
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <Target size={20} className="text-[#A58CFF] mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{goalProgress}%</p>
            <p className="text-xs text-purple-300 mt-1">Goal Met</p>
          </div>
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <TrendingUp size={20} className="text-[#FF9F66] mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{percentChange > 0 ? '+' : ''}{percentChange}%</p>
            <p className="text-xs text-purple-300 mt-1">vs Last Week</p>
          </div>
        </div>

        {/* App Usage Breakdown */}
        <div className="bg-[#1A1B2E] rounded-[24px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <h2 className="text-lg font-semibold text-white mb-4">App Usage Breakdown</h2>
          <AnalyticsPieChart data={appUsageData} />
          <div className="mt-4 grid grid-cols-2 gap-3">
            {appUsageData.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: item.color }}
                />
                <div className="flex-1">
                  <p className="text-xs text-purple-300">{item.name}</p>
                  <p className="text-sm font-semibold text-white">{item.value}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hourly Usage Pattern */}
        <div className="bg-[#1A1B2E] rounded-[24px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <h2 className="text-lg font-semibold text-white mb-4">Today's Activity</h2>
          <AnalyticsBarChart data={hourlyData} />
          <p className="text-xs text-purple-300 mt-3 text-center">
            Peak productivity: 6pm - 9pm
          </p>
        </div>

        {/* Weekly Trend */}
        <div className="bg-[#1A1B2E] rounded-[24px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <h2 className="text-lg font-semibold text-white mb-4">Weekly Trend</h2>
          <AnalyticsLineChart data={weeklyTrendData} />
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-purple-300">Total: {weeklyHours.toFixed(1)} hours</span>
            <span className={percentChange >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {percentChange > 0 ? '+' : ''}{percentChange}% vs last week
            </span>
          </div>
        </div>

        {/* Roast Message */}
        {shouldShowRoast && roastMessage && (
          <div className="relative bg-gradient-to-br from-[#A58CFF]/20 to-[#79E8E8]/20 
            rounded-[24px] p-5 border border-[#A58CFF]/30 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[#A58CFF]/10 to-[#79E8E8]/10 
              blur-2xl opacity-50" />
            <div className="relative">
              <div className="flex items-start gap-3">
                <span className="text-2xl">🔥</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white mb-1">Productivity Roast</p>
                  <p className="text-sm text-purple-200">{roastMessage}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Insights */}
        <div className="bg-[#1A1B2E] rounded-[24px] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <h2 className="text-lg font-semibold text-white mb-4">Smart Insights</h2>
          <div className="space-y-3">
            {insights.bestFocusTime && (
              <div className="flex items-start gap-3 p-3 bg-[#241F45]/50 rounded-[16px]">
                <span className="text-lg">💡</span>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Best Focus Time</p>
                  <p className="text-xs text-purple-300 mt-1">
                    You're most productive around {insights.bestFocusTime}. Try scheduling important tasks during this window.
                  </p>
                </div>
              </div>
            )}
            {insights.longestStreak > 0 && (
              <div className="flex items-start gap-3 p-3 bg-[#241F45]/50 rounded-[16px]">
                <span className="text-lg">📊</span>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Consistency Streak</p>
                  <p className="text-xs text-purple-300 mt-1">
                    Your longest streak is {insights.longestStreak} days! Keep building those habits.
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3 p-3 bg-[#241F45]/50 rounded-[16px]">
              <span className="text-lg">🎯</span>
              <div className="flex-1">
                <p className="text-sm text-white font-medium">Goal Progress</p>
                <p className="text-xs text-purple-300 mt-1">
                  You're {goalProgress}% toward your weekly goal of {goalHours} hours. 
                  {goalProgress < 100 ? ` Just ${(goalHours - weeklyHours).toFixed(1)} more hours to go!` : ' Goal achieved! 🎉'}
                </p>
              </div>
            </div>
            {insights.usagePatterns && insights.usagePatterns.length > 0 && (
              <div className="flex items-start gap-3 p-3 bg-[#241F45]/50 rounded-[16px]">
                <span className="text-lg">📈</span>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">Usage Pattern</p>
                  <p className="text-xs text-purple-300 mt-1">
                    {insights.usagePatterns[0]}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
