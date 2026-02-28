import React, { useEffect } from 'react';
import { ZenieCard, TaskCard, CountdownCard } from '../components/zenie/ZenieCard';
import { ZenieAvatar } from '../components/zenie/ZenieLogo';
import { DonutChart, MiniBarChart } from '../components/zenie/ZenieCharts';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useUserStore } from '../../stores/useUserStore';
import { useAPEStore } from '../../stores/useAPEStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useFocusStore } from '../../stores/useFocusStore';
import { useExamStore } from '../../stores/useExamStore';
import { useAttendanceStore } from '../../stores/useAttendanceStore';
import { useAnalyticsStore } from '../../stores/useAnalyticsStore';

export function HomeDashboard() {
  // Subscribe to stores
  const profile = useUserStore(state => state.profile);
  const apeState = useAPEStore(state => state.state);
  const { tasks, dailyPlan } = useTaskStore();
  const { streak, totalFocusTime } = useFocusStore();
  const exams = useExamStore(state => state.exams);
  const subjects = useAttendanceStore(state => state.subjects);
  const dailyData = useAnalyticsStore(state => state.dailyData);

  // Get user's first name
  const firstName = profile?.name?.split(' ')[0] || 'Student';

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    if (hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  // Get current date
  const getCurrentDate = () => {
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      day: days[now.getDay()],
      date: `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`
    };
  };

  const currentDate = getCurrentDate();

  // Get top 3 tasks from daily plan
  const topTasks = dailyPlan.slice(0, 3);

  // Get nearest exam
  const upcomingExams = exams
    .filter(exam => exam.date > Date.now())
    .sort((a, b) => a.date - b.date);
  const nearestExam = upcomingExams[0];

  // Calculate days until exam
  const getDaysUntilExam = (examDate: number) => {
    const days = Math.floor((examDate - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };

  // Calculate overall attendance
  const calculateOverallAttendance = () => {
    if (subjects.length === 0) return 0;
    const totalPercentage = subjects.reduce((sum, subject) => {
      const percentage = (subject.presentClasses / subject.totalClasses) * 100;
      return sum + percentage;
    }, 0);
    return Math.round(totalPercentage / subjects.length);
  };

  // Get focus data for the week (last 7 days)
  const getFocusDataForWeek = () => {
    const last7Days = dailyData.slice(0, 7).reverse();
    return last7Days.map(day => Math.round((day.focusTime || 0) / 60)); // Convert to hours
  };

  const focusData = getFocusDataForWeek();
  const weeklyFocusHours = focusData.reduce((sum, hours) => sum + hours, 0);

  // Get task progress (mock for now - would need to calculate from subtasks)
  const getTaskProgress = (task: any) => {
    // Simple estimation based on status
    if (task.status === 'completed') return 100;
    if (task.status === 'in-progress') return 50;
    return 0;
  };

  // Get task urgency based on priority
  const getTaskUrgency = (priority: number): 'high' | 'medium' | 'low' => {
    if (priority >= 8) return 'high';
    if (priority >= 5) return 'medium';
    return 'low';
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ZenieAvatar size="md" withGlow />
            <div>
              <p className="text-sm text-gray-500">{getGreeting()},</p>
              <h1 className="text-xl font-semibold text-gray-800">{firstName}</h1>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">{currentDate.day}</p>
            <p className="text-sm font-medium text-gray-700">{currentDate.date}</p>
          </div>
        </div>

        {/* Exam Countdown Card */}
        {nearestExam && (
          <CountdownCard
            title={nearestExam.name}
            daysLeft={getDaysUntilExam(nearestExam.date)}
            date={new Date(nearestExam.date).toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric' 
            })}
          />
        )}

        {/* Today's Top 3 Tasks */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Today's Top 3 Tasks</h2>
            <Link to="/tasks">
              <button className="text-sm text-[#A58CFF] hover:text-[#9A7EFF]">
                View all
              </button>
            </Link>
          </div>
          <div className="space-y-3">
            {topTasks.length > 0 ? (
              topTasks.map(task => (
                <TaskCard
                  key={task.id}
                  title={task.title}
                  progress={getTaskProgress(task)}
                  urgency={getTaskUrgency(task.priority || 5)}
                  subtasks={task.subtasks?.length || 0}
                />
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No tasks for today</p>
                <Link to="/tasks">
                  <button className="mt-2 text-sm text-[#A58CFF] hover:text-[#9A7EFF]">
                    Add a task
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3">
          {/* Attendance Summary */}
          <ZenieCard variant="gradient-lavender" radius="md">
            <div className="space-y-3">
              <p className="text-sm text-purple-700">Attendance</p>
              <div className="flex items-center justify-between">
                <DonutChart value={calculateOverallAttendance()} color="#A58CFF" size={60} />
                <div className="text-right">
                  <p className="text-xs text-purple-600">Overall</p>
                  <Link to="/attendance">
                    <button className="text-xs text-purple-700 hover:text-purple-900 underline">
                      View details
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </ZenieCard>

          {/* Focus Summary */}
          <ZenieCard variant="gradient-mint" radius="md">
            <div className="space-y-3">
              <p className="text-sm text-emerald-700">Focus This Week</p>
              <MiniBarChart data={focusData} />
              <p className="text-xs text-emerald-600">{weeklyFocusHours} hours total</p>
            </div>
          </ZenieCard>
        </div>

        {/* Quick Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/exam-mode">
            <button className="w-full flex flex-col items-center justify-center p-4 bg-gradient-to-br 
              from-amber-100 to-orange-100 rounded-[20px] shadow-sm hover:shadow-md transition-shadow 
              border border-amber-200">
              <span className="text-2xl mb-2">🎯</span>
              <span className="text-sm text-gray-700 font-medium">Exam Mode</span>
            </button>
          </Link>
          <Link to="/lazy-mode">
            <button className="w-full flex flex-col items-center justify-center p-4 bg-gradient-to-br 
              from-yellow-100 to-mint-100 rounded-[20px] shadow-sm hover:shadow-md transition-shadow 
              border border-yellow-200">
              <span className="text-2xl mb-2">✨</span>
              <span className="text-sm text-gray-700 font-medium">Lazy Mode</span>
            </button>
          </Link>
        </div>

        {/* Quick Notes Button */}
        <Link to="/notes">
          <button className="w-full flex items-center justify-between p-4 bg-white 
            rounded-[20px] shadow-sm hover:shadow-md transition-shadow border border-gray-100">
            <span className="text-gray-700 font-medium">Quick Notes</span>
            <Plus size={20} className="text-gray-400" />
          </button>
        </Link>

        {/* AI Assistant Suggestion */}
        <ZenieCard variant="gradient-yellow" radius="xl">
          <div className="flex items-start gap-3">
            <ZenieAvatar size="sm" withGlow />
            <div className="flex-1">
              <p className="text-sm text-gray-700 mb-2">
                {apeState.tone === 'sarcastic' 
                  ? `"Hey ${firstName}! I see you have ${topTasks.length} tasks today. Feeling productive or just browsing?"`
                  : apeState.tone === 'gentle'
                  ? `"Hi ${firstName}. Take your time with your ${topTasks.length} tasks today. I'm here if you need help breaking them down."`
                  : `"Hey ${firstName}! You have ${topTasks.length} tasks today. Want me to help you prioritize them?"`
                }
              </p>
              <Link to="/assistant">
                <button className="text-sm text-gray-800 font-medium hover:text-gray-900 underline">
                  Open Zenie Assistant →
                </button>
              </Link>
            </div>
          </div>
        </ZenieCard>
      </div>
    </div>
  );
}