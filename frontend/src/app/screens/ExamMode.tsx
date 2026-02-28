import React, { useState, useMemo } from 'react';
import { BookOpen, FileText, Target, Zap, Clock, Plus } from 'lucide-react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieLogo } from '../components/zenie/ZenieLogo';
import { useExamStore } from '../../stores/useExamStore';
import { useAPEStore } from '../../stores/useAPEStore';
import { useFocusStore } from '../../stores/useFocusStore';

export function ExamMode() {
  const { exams, createExam } = useExamStore();
  const apeState = useAPEStore(state => state.state);
  const { totalFocusToday } = useFocusStore();
  
  const [showAddExam, setShowAddExam] = useState(false);
  const [newExamName, setNewExamName] = useState('');
  const [newExamDate, setNewExamDate] = useState('');

  // Get nearest upcoming exam
  const nearestExam = useMemo(() => {
    const upcoming = exams
      .filter(e => e.date > Date.now())
      .sort((a, b) => a.date - b.date);
    return upcoming[0] || null;
  }, [exams]);

  // Calculate days left
  const daysLeft = useMemo(() => {
    if (!nearestExam) return 0;
    return Math.floor((nearestExam.date - Date.now()) / (24 * 60 * 60 * 1000));
  }, [nearestExam]);

  // Calculate preparation progress
  const prepProgress = useMemo(() => {
    if (!nearestExam || !nearestExam.revisionSchedule) return 0;
    const completed = nearestExam.revisionSchedule.filter(r => r.completed).length;
    const total = nearestExam.revisionSchedule.length;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }, [nearestExam]);

  // Get revision modules
  const revisionModules = useMemo(() => {
    if (!nearestExam || !nearestExam.revisionSchedule) return [];
    
    // Group by unit/topic
    const grouped = nearestExam.revisionSchedule.reduce((acc, item) => {
      const unit = item.unit || 'General';
      if (!acc[unit]) {
        acc[unit] = { items: [], completed: 0, total: 0 };
      }
      acc[unit].items.push(item);
      acc[unit].total++;
      if (item.completed) acc[unit].completed++;
      return acc;
    }, {} as Record<string, { items: any[], completed: number, total: number }>);

    return Object.entries(grouped).map(([unit, data], index) => ({
      id: index,
      title: unit,
      progress: Math.round((data.completed / data.total) * 100),
      color: index % 3 === 0 ? 'from-amber-100 to-amber-200' : 
             index % 3 === 1 ? 'from-orange-100 to-orange-200' : 
             'from-yellow-100 to-yellow-200'
    }));
  }, [nearestExam]);

  // Format exam date
  const formatExamDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  // Format focus time
  const formatFocusTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours} hour${hours !== 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`;
  };

  const handleAddExam = async () => {
    if (!newExamName.trim() || !newExamDate) return;

    try {
      await createExam({
        name: newExamName.trim(),
        date: new Date(newExamDate).getTime(),
        syllabusUnits: []
      });
      setNewExamName('');
      setNewExamDate('');
      setShowAddExam(false);
    } catch (error) {
      console.error('Add exam error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 pb-24 pt-8">
      <div className="max-w-md mx-auto px-4 space-y-6">
        
        {/* Exam Mode Badge */}
        {apeState.examMode && (
          <div className="flex justify-center mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full 
              bg-gradient-to-r from-amber-400 to-orange-400 text-white shadow-lg">
              <Target size={16} className="animate-pulse" />
              <span className="text-sm font-semibold tracking-wide">EXAM MODE ACTIVE</span>
            </div>
          </div>
        )}

        {/* Header with Zenie Avatar */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <ZenieLogo size="lg" />
              {apeState.examMode && (
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 
                  opacity-20 blur-xl animate-pulse" />
              )}
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            {nearestExam ? 'Focus Time' : 'Exam Planner'}
          </h1>
          <p className="text-sm text-gray-600">
            {nearestExam 
              ? "You're in the zone. Let's crush this exam! 🔥" 
              : 'Add your upcoming exams to get started'}
          </p>
        </div>

        {/* Add Exam Button */}
        {!nearestExam && (
          <div className="flex justify-center mb-6">
            <ZenieButton 
              variant="filled" 
              color="orange"
              onClick={() => setShowAddExam(!showAddExam)}
            >
              <Plus size={18} className="mr-2" />
              Add Exam
            </ZenieButton>
          </div>
        )}

        {/* Add Exam Form */}
        {showAddExam && (
          <ZenieCard className="bg-white border-amber-200 mb-6">
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-800">Add New Exam</h3>
              <input
                type="text"
                placeholder="Exam name"
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <input
                type="date"
                value={newExamDate}
                onChange={(e) => setNewExamDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddExam}
                  disabled={!newExamName.trim() || !newExamDate}
                  className="flex-1 py-2 bg-gradient-to-r from-amber-400 to-orange-400 text-white rounded-[12px] font-medium disabled:opacity-50"
                >
                  Add Exam
                </button>
                <button
                  onClick={() => setShowAddExam(false)}
                  className="px-4 py-2 bg-gray-100 rounded-[12px] text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </ZenieCard>
        )}

        {/* Exam Info Card */}
        {nearestExam && (
          <ZenieCard className="bg-gradient-to-br from-white to-amber-50 border-amber-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">{nearestExam.name}</h3>
                <p className="text-sm text-gray-600">{formatExamDate(nearestExam.date)}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-amber-600">{daysLeft}</div>
                <div className="text-xs text-gray-500">day{daysLeft !== 1 ? 's' : ''} left</div>
              </div>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full" 
                style={{ width: `${prepProgress}%` }} />
            </div>
            <p className="text-xs text-gray-500 mt-2">{prepProgress}% preparation complete</p>
          </ZenieCard>
        )}

        {/* Revision Modules */}
        {nearestExam && revisionModules.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-800 mb-3 px-1">
              Revision Modules
            </h2>
            <div className="space-y-3">
              {revisionModules.map((module) => (
                <ZenieCard 
                  key={module.id}
                  className={`bg-gradient-to-br ${module.color} border-amber-200/50 
                    hover:shadow-md transition-all duration-300 cursor-pointer`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-800">{module.title}</h3>
                    <span className="text-sm font-semibold text-gray-700">{module.progress}%</span>
                  </div>
                  <div className="h-2 bg-white/50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full 
                        transition-all duration-500"
                      style={{ width: `${module.progress}%` }}
                    />
                  </div>
                </ZenieCard>
              ))}
            </div>
          </div>
        )}

        {/* Quick Revision Shortcuts */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-3 px-1">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <ZenieCard className="bg-white hover:shadow-md transition-all duration-300 cursor-pointer">
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 
                  flex items-center justify-center mb-2">
                  <FileText size={24} className="text-amber-600" />
                </div>
                <span className="text-sm font-semibold text-gray-800">PYQ Practice</span>
                <span className="text-xs text-gray-500 mt-1">12 questions</span>
              </div>
            </ZenieCard>

            <ZenieCard className="bg-white hover:shadow-md transition-all duration-300 cursor-pointer">
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 
                  flex items-center justify-center mb-2">
                  <Target size={24} className="text-orange-600" />
                </div>
                <span className="text-sm font-semibold text-gray-800">Mock Test</span>
                <span className="text-xs text-gray-500 mt-1">Full length</span>
              </div>
            </ZenieCard>

            <ZenieCard className="bg-white hover:shadow-md transition-all duration-300 cursor-pointer">
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-100 to-yellow-200 
                  flex items-center justify-center mb-2">
                  <Zap size={24} className="text-yellow-600" />
                </div>
                <span className="text-sm font-semibold text-gray-800">Quick Revision</span>
                <span className="text-xs text-gray-500 mt-1">15 min</span>
              </div>
            </ZenieCard>

            <ZenieCard className="bg-white hover:shadow-md transition-all duration-300 cursor-pointer">
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-orange-200 
                  flex items-center justify-center mb-2">
                  <BookOpen size={24} className="text-amber-700" />
                </div>
                <span className="text-sm font-semibold text-gray-800">Study Notes</span>
                <span className="text-xs text-gray-500 mt-1">View all</span>
              </div>
            </ZenieCard>
          </div>
        </div>

        {/* Focus Timer */}
        <ZenieCard className="bg-gradient-to-br from-white to-orange-50 border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-800 mb-1">Today's Focus Time</h3>
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-orange-500" />
                <span className="text-sm text-gray-600">{formatFocusTime(totalFocusToday)}</span>
              </div>
            </div>
            <ZenieButton variant="filled" color="orange" size="sm">
              Start Session
            </ZenieButton>
          </div>
        </ZenieCard>

        {/* Zenie Quote */}
        <ZenieCard className="bg-gradient-to-br from-amber-100 to-orange-100 border-amber-300">
          <div className="flex gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10">
                <ZenieLogo size="sm" />
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-700 italic mb-2">
                "Success is the sum of small efforts repeated day in and day out."
              </p>
              <p className="text-xs text-gray-500">– Stay focused, you've got this! 💪</p>
            </div>
          </div>
        </ZenieCard>

      </div>
    </div>
  );
}
