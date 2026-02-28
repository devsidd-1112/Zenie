import React, { useState } from 'react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { DonutChart } from '../components/zenie/ZenieCharts';
import { AlertTriangle, TrendingUp, Calendar, Plus } from 'lucide-react';
import { useAttendanceStore } from '../../stores/useAttendanceStore';

export function AttendancePage() {
  const { subjects, markAttendance, createSubject } = useAttendanceStore();
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectTotal, setNewSubjectTotal] = useState('50');

  // Calculate overall attendance
  const overallAttendance = subjects.length > 0
    ? Math.round(subjects.reduce((sum, s) => sum + s.percentage, 0) / subjects.length)
    : 0;

  // Calculate stats
  const above75 = subjects.filter(s => s.percentage > 75).length;
  const atRisk = subjects.filter(s => s.percentage >= 65 && s.percentage <= 75).length;
  const below75 = subjects.filter(s => s.percentage < 65).length;

  // Find subject that needs most attention
  const needsAttention = subjects
    .filter(s => s.percentage < 75)
    .sort((a, b) => a.percentage - b.percentage)[0];

  const getBgColor = (percentage: number) => {
    if (percentage >= 75) return 'bg-gradient-to-br from-[#ECFDF5] to-[#D5F4E6]';
    if (percentage >= 65) return 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A]';
    return 'bg-gradient-to-br from-[#FEE2E2] to-[#FECACA]';
  };

  const getChartColor = (percentage: number) => {
    if (percentage >= 75) return '#10B981';
    if (percentage >= 65) return '#F59E0B';
    return '#EF4444';
  };

  const handleMarkAttendance = async (subjectId: string, present: boolean) => {
    try {
      await markAttendance(subjectId, present);
      setSelectedSubject(null);
    } catch (error) {
      console.error('Mark attendance error:', error);
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim() || !newSubjectTotal) return;

    try {
      await createSubject({
        name: newSubjectName.trim(),
        totalClasses: parseInt(newSubjectTotal),
        presentClasses: 0
      });
      setNewSubjectName('');
      setNewSubjectTotal('50');
      setShowAddSubject(false);
    } catch (error) {
      console.error('Add subject error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Attendance Tracker</h1>
            <p className="text-sm text-gray-500">Monitor your class attendance</p>
          </div>
          <button 
            className="w-10 h-10 rounded-full bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] 
              flex items-center justify-center shadow-sm hover:shadow-md transition-all"
            onClick={() => setShowAddSubject(!showAddSubject)}
          >
            <Plus size={20} className="text-white" />
          </button>
        </div>

        {/* Add Subject Form */}
        {showAddSubject && (
          <ZenieCard radius="xl">
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-800">Add New Subject</h3>
              <input
                type="text"
                placeholder="Subject name"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
              <input
                type="number"
                placeholder="Total classes"
                value={newSubjectTotal}
                onChange={(e) => setNewSubjectTotal(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddSubject}
                  disabled={!newSubjectName.trim() || !newSubjectTotal}
                  className="flex-1 py-2 bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] text-white rounded-[12px] font-medium disabled:opacity-50"
                >
                  Add Subject
                </button>
                <button
                  onClick={() => setShowAddSubject(false)}
                  className="px-4 py-2 bg-gray-100 rounded-[12px] text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </ZenieCard>
        )}

        {/* Overall Attendance Card */}
        <ZenieCard variant="gradient-lavender" radius="xl">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm text-purple-600 mb-2">Overall Attendance</p>
              <div className="text-3xl font-bold text-purple-900">{overallAttendance}%</div>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp size={14} className="text-emerald-600" />
                <span className="text-xs text-emerald-600">+3% from last month</span>
              </div>
            </div>
            <DonutChart value={overallAttendance} color="auto" size={100} />
          </div>
        </ZenieCard>

        {/* 75% Requirement Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-[20px] p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-600 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-800">Minimum Requirement</p>
            <p className="text-xs text-amber-700 mt-1">
              You need at least 75% attendance in each subject to be eligible for exams.
            </p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-emerald-600">{above75}</div>
            <div className="text-xs text-gray-600 mt-1">Above 75%</div>
          </div>
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-amber-600">{atRisk}</div>
            <div className="text-xs text-gray-600 mt-1">At Risk</div>
          </div>
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-red-600">{below75}</div>
            <div className="text-xs text-gray-600 mt-1">Below 75%</div>
          </div>
        </div>

        {/* Subjects List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Subjects</h2>
            <span className="text-sm text-gray-600">{subjects.length} subject{subjects.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="space-y-3">
            {subjects.length > 0 ? (
              subjects.map((subject) => (
                <div
                  key={subject.id}
                  onClick={() => setSelectedSubject(subject.id === selectedSubject ? null : subject.id)}
                  className="cursor-pointer"
                >
                  <div className={`${getBgColor(subject.percentage)} rounded-[20px] p-4 transition-all ${
                    selectedSubject === subject.id ? 'ring-2 ring-purple-300' : ''
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800">{subject.name}</h3>
                        <p className="text-xs text-gray-600 mt-1">
                          {subject.presentClasses} / {subject.totalClasses} classes attended
                        </p>
                        {subject.percentage < 75 && (
                          <div className="flex items-center gap-1 mt-2">
                            <AlertTriangle size={12} className="text-red-600" />
                            <span className="text-xs text-red-600">
                              Need {subject.classesNeeded} more class{subject.classesNeeded !== 1 ? 'es' : ''}
                            </span>
                          </div>
                        )}
                      </div>
                      <DonutChart value={subject.percentage} color={getChartColor(subject.percentage)} size={80} />
                    </div>

                    {/* Mark Present/Absent */}
                    {selectedSubject === subject.id && (
                      <div className="mt-4 pt-4 border-t border-white/50 flex gap-2">
                        <button 
                          className="flex-1 py-2 bg-white/60 hover:bg-white/80 rounded-[12px] 
                            text-sm font-medium text-emerald-700 transition-all"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAttendance(subject.id, true);
                          }}
                        >
                          Mark Present
                        </button>
                        <button 
                          className="flex-1 py-2 bg-white/60 hover:bg-white/80 rounded-[12px] 
                            text-sm font-medium text-red-700 transition-all"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAttendance(subject.id, false);
                          }}
                        >
                          Mark Absent
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No subjects yet</p>
                <button
                  onClick={() => setShowAddSubject(true)}
                  className="mt-2 text-sm text-[#A58CFF] hover:text-[#9A7EFF]"
                >
                  Add your first subject
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI Insights */}
        {needsAttention && (
          <ZenieCard variant="gradient-yellow" radius="xl">
            <div className="flex items-start gap-3">
              <span className="text-2xl">💡</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800 mb-1">Smart Insight</p>
                <p className="text-sm text-gray-700">
                  Your {needsAttention.name} attendance is at {needsAttention.percentage.toFixed(1)}%. 
                  You need to attend at least {needsAttention.classesNeeded} more 
                  class{needsAttention.classesNeeded !== 1 ? 'es' : ''} without missing to meet the 75% requirement.
                </p>
              </div>
            </div>
          </ZenieCard>
        )}
      </div>
    </div>
  );
}
