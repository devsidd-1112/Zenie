import React from 'react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { useNavigate } from 'react-router';
import { ArrowLeft, Home, Target, MessageCircle, CheckSquare, BarChart3, StickyNote, BookOpen, Calendar, Eye, Shield, Zap, User, GraduationCap } from 'lucide-react';

export function AllScreens() {
  const navigate = useNavigate();

  const screens = [
    {
      name: 'Home Dashboard',
      path: '/home',
      icon: Home,
      description: 'Light mode • Greeting, top tasks, exam countdown, stats',
      color: 'from-[#FFF9E6] to-[#F9EFAF]'
    },
    {
      name: 'Focus Mode',
      path: '/focus',
      icon: Target,
      description: 'Dark mode • Timer, breathing ring, ambient sounds',
      color: 'from-[#0D0F2A] to-[#241F45]',
      dark: true
    },
    {
      name: 'Zenie AI Assistant',
      path: '/assistant',
      icon: MessageCircle,
      description: 'Light mode • Chat, mood slider, suggestions',
      color: 'from-[#F5F0FF] to-[#EDE7FF]'
    },
    {
      name: 'Tasks & Planner',
      path: '/tasks',
      icon: CheckSquare,
      description: 'Light mode • Weekly calendar, auto-sorted tasks',
      color: 'from-[#ECFDF5] to-[#D5F4E6]'
    },
    {
      name: 'Attendance Tracker',
      path: '/attendance',
      icon: BookOpen,
      description: 'Light mode • Subject cards, donut charts, warnings',
      color: 'from-[#EDE7FF] to-[#F5F0FF]'
    },
    {
      name: 'Usage Analytics',
      path: '/analytics',
      icon: BarChart3,
      description: 'Dark mode • Charts, insights, productivity roast',
      color: 'from-[#0D0F2A] to-[#241F45]',
      dark: true
    },
    {
      name: 'Exam Mode',
      path: '/exam-mode',
      icon: GraduationCap,
      description: 'Amber theme • Revision modules, PYQ, focus timer',
      color: 'from-[#FEF3C7] to-[#FCD34D]'
    },
    {
      name: 'Weekly Planner',
      path: '/planner',
      icon: Calendar,
      description: 'Light mode • Weekly schedule grid, task bubbles',
      color: 'from-[#F5F0FF] to-[#E9D5FF]'
    },
    {
      name: 'Quick Notes',
      path: '/notes',
      icon: StickyNote,
      description: 'Light mode • Note editor, tags, saved notes',
      color: 'from-[#FFF9E6] to-[#F9EFAF]'
    },
    {
      name: 'Lazy Mode',
      path: '/lazy-mode',
      icon: Zap,
      description: 'Light mode • Generate tiny 1-3 minute tasks',
      color: 'from-[#FFF9E6] to-[#D5F4E6]'
    },
    {
      name: 'Profile & Settings',
      path: '/profile',
      icon: User,
      description: 'Light mode • APE settings, CANE config, preferences',
      color: 'from-[#F5F0FF] to-[#FFE5ED]'
    },
    {
      name: 'CANE Demo',
      path: '/cane-demo',
      icon: Shield,
      description: 'Interactive • Context-aware nudge overlay demo',
      color: 'from-[#FFE5ED] to-[#FCD34D]'
    },
    {
      name: 'Component Library',
      path: '/components',
      icon: Eye,
      description: 'Complete design system showcase',
      color: 'from-[#FDFDFD] to-[#E9E9E9]'
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-8">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="text-sm">Back to Welcome</span>
          </button>
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">All Screens</h1>
            <p className="text-sm text-gray-500">Navigate to any screen in the Zenie app</p>
            <p className="text-xs text-gray-400 mt-1">✨ Complete 12-screen mobile app</p>
          </div>
        </div>

        {/* Screen Cards */}
        <div className="space-y-3">
          {screens.map((screen) => {
            const Icon = screen.icon;
            return (
              <button
                key={screen.path}
                onClick={() => navigate(screen.path)}
                className="w-full"
              >
                <div className={`bg-gradient-to-br ${screen.color} rounded-[20px] p-4 
                  shadow-sm hover:shadow-md transition-all cursor-pointer`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-12 h-12 rounded-[12px] ${
                      screen.dark ? 'bg-white/10' : 'bg-white/60'
                    } flex items-center justify-center`}>
                      <Icon 
                        size={24} 
                        className={screen.dark ? 'text-white' : 'text-gray-700'} 
                      />
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className={`font-semibold mb-1 ${
                        screen.dark ? 'text-white' : 'text-gray-800'
                      }`}>
                        {screen.name}
                      </h3>
                      <p className={`text-sm ${
                        screen.dark ? 'text-purple-200' : 'text-gray-600'
                      }`}>
                        {screen.description}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Design System Info */}
        <ZenieCard variant="gradient-lavender" radius="xl">
          <div className="text-center space-y-2">
            <p className="text-sm font-medium text-purple-900">🎨 Zenie Design System</p>
            <p className="text-xs text-purple-700">
              Soft pastel gradients • iOS 17 polish • Clean scientific aesthetic
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <div className="w-8 h-8 rounded-full bg-[#F9EFAF]" />
              <div className="w-8 h-8 rounded-full bg-[#EDE7FF]" />
              <div className="w-8 h-8 rounded-full bg-[#D5F4E6]" />
              <div className="w-8 h-8 rounded-full bg-[#A58CFF]" />
              <div className="w-8 h-8 rounded-full bg-[#79E8E8]" />
            </div>
          </div>
        </ZenieCard>
      </div>
    </div>
  );
}