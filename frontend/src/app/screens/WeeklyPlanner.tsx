import React from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieChip } from '../components/zenie/ZenieChip';

interface ScheduleItem {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  type: 'study' | 'task' | 'exam' | 'break';
  color: string;
}

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const timeSlots = [
  '6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM', 
  '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', 
  '6 PM', '7 PM', '8 PM', '9 PM', '10 PM', '11 PM'
];

export function WeeklyPlanner() {
  const [currentWeek, setCurrentWeek] = React.useState('Feb 9 - Feb 15, 2026');

  const scheduleItems: Record<string, ScheduleItem[]> = {
    'Mon': [
      { id: '1', title: 'Data Structures Lecture', startTime: '9 AM', endTime: '11 AM', type: 'study', color: 'from-purple-100 to-purple-200' },
      { id: '2', title: 'Algorithm Assignment', startTime: '2 PM', endTime: '4 PM', type: 'task', color: 'from-blue-100 to-blue-200' },
    ],
    'Tue': [
      { id: '3', title: 'Database Systems', startTime: '10 AM', endTime: '12 PM', type: 'study', color: 'from-green-100 to-green-200' },
      { id: '4', title: 'Project Work', startTime: '3 PM', endTime: '5 PM', type: 'task', color: 'from-yellow-100 to-yellow-200' },
    ],
    'Wed': [
      { id: '5', title: 'Operating Systems', startTime: '9 AM', endTime: '11 AM', type: 'study', color: 'from-orange-100 to-orange-200' },
      { id: '6', title: 'Study Group', startTime: '4 PM', endTime: '6 PM', type: 'study', color: 'from-pink-100 to-pink-200' },
    ],
    'Thu': [
      { id: '7', title: 'Midterm Review', startTime: '1 PM', endTime: '3 PM', type: 'study', color: 'from-purple-100 to-purple-200' },
    ],
    'Fri': [
      { id: '8', title: 'DS Midterm', startTime: '10 AM', endTime: '12 PM', type: 'exam', color: 'from-red-100 to-red-200' },
    ],
    'Sat': [
      { id: '9', title: 'Mock Test Practice', startTime: '2 PM', endTime: '4 PM', type: 'study', color: 'from-teal-100 to-teal-200' },
    ],
    'Sun': [],
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'study': return 'Study Session';
      case 'task': return 'Task';
      case 'exam': return 'Exam';
      case 'break': return 'Break';
      default: return type;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 pt-8">
      <div className="max-w-4xl mx-auto px-4 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-1">Weekly Planner</h1>
            <p className="text-sm text-gray-600">Plan your study sessions & tasks</p>
          </div>
          <button className="w-10 h-10 rounded-full bg-purple-500 text-white flex items-center 
            justify-center shadow-lg hover:bg-purple-600 transition-colors">
            <Plus size={20} />
          </button>
        </div>

        {/* Week Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ChevronLeft size={20} className="text-gray-600" />
          </button>
          <div className="text-center">
            <h2 className="font-semibold text-gray-800">{currentWeek}</h2>
            <p className="text-xs text-gray-500">This Week</p>
          </div>
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ChevronRight size={20} className="text-gray-600" />
          </button>
        </div>

        {/* Weekly Overview Cards */}
        <div className="grid grid-cols-7 gap-2 mb-6">
          {weekDays.map((day, index) => {
            const itemsForDay = scheduleItems[day] || [];
            const hasExam = itemsForDay.some(item => item.type === 'exam');
            const isToday = index === 2; // Wednesday is "today" for this example

            return (
              <div key={day} className="text-center">
                <div className={`text-xs text-gray-500 mb-2 ${isToday ? 'font-semibold text-purple-600' : ''}`}>
                  {day}
                </div>
                <div className={`aspect-square rounded-xl bg-white border-2 
                  ${isToday ? 'border-purple-500' : 'border-gray-200'} 
                  flex flex-col items-center justify-center relative p-1 
                  hover:shadow-md transition-all cursor-pointer`}>
                  <div className={`text-lg font-semibold ${isToday ? 'text-purple-600' : 'text-gray-800'}`}>
                    {9 + index}
                  </div>
                  {hasExam && (
                    <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
                  )}
                  {itemsForDay.length > 0 && (
                    <div className="flex gap-0.5 mt-1">
                      {itemsForDay.slice(0, 3).map((_, i) => (
                        <div key={i} className="w-1 h-1 rounded-full bg-purple-400" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Schedule Grid */}
        <div className="space-y-4">
          {weekDays.map((day) => {
            const items = scheduleItems[day] || [];
            if (items.length === 0) return null;

            return (
              <div key={day}>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 px-1">
                  {day === 'Mon' && 'Monday'}
                  {day === 'Tue' && 'Tuesday'}
                  {day === 'Wed' && 'Wednesday'}
                  {day === 'Thu' && 'Thursday'}
                  {day === 'Fri' && 'Friday'}
                  {day === 'Sat' && 'Saturday'}
                  {day === 'Sun' && 'Sunday'}
                </h3>
                <div className="space-y-2">
                  {items.map((item) => (
                    <ZenieCard 
                      key={item.id}
                      className={`bg-gradient-to-br ${item.color} border-gray-200 
                        hover:shadow-md transition-all cursor-pointer`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <ZenieChip size="sm" className="text-xs">
                              {item.startTime} - {item.endTime}
                            </ZenieChip>
                            {item.type === 'exam' && (
                              <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                                Exam
                              </span>
                            )}
                          </div>
                          <h4 className="font-semibold text-gray-800">{item.title}</h4>
                          <p className="text-xs text-gray-500 mt-1">{getTypeLabel(item.type)}</p>
                        </div>
                      </div>
                    </ZenieCard>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Week Summary */}
        <ZenieCard className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200 mt-8">
          <h3 className="font-semibold text-gray-800 mb-3">This Week's Summary</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">12</div>
              <div className="text-xs text-gray-600">Study Sessions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">8</div>
              <div className="text-xs text-gray-600">Tasks</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">1</div>
              <div className="text-xs text-gray-600">Exam</div>
            </div>
          </div>
        </ZenieCard>

      </div>
    </div>
  );
}
