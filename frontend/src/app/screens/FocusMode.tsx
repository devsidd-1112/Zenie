import React, { useState, useEffect } from 'react';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieChip } from '../components/zenie/ZenieChip';
import { Play, Pause, Music, Coffee, Volume2, Wind, Square } from 'lucide-react';
import { useFocusStore } from '../../stores/useFocusStore';
import { useAPEStore } from '../../stores/useAPEStore';

export function FocusMode() {
  const {
    isActive,
    isPaused,
    timeRemaining,
    phase,
    streak,
    currentSession,
    startFocus,
    pauseFocus,
    resumeFocus,
    endFocus
  } = useFocusStore();

  const apeState = useAPEStore(state => state.state);
  const isExamMode = apeState.examProximity <= 7;

  const [mode, setMode] = useState<'pomodoro' | 'custom'>('pomodoro');
  const [sound, setSound] = useState<string | null>('rain');
  const [customWorkDuration, setCustomWorkDuration] = useState(25);
  const [customBreakDuration, setCustomBreakDuration] = useState(5);

  // Calculate minutes and seconds from timeRemaining
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;

  // Calculate progress percentage
  const getProgressPercentage = () => {
    if (!currentSession) return 0;
    const totalTime = phase === 'work' 
      ? currentSession.workDuration * 60 
      : phase === 'break' 
      ? currentSession.breakDuration * 60 
      : currentSession.longBreakDuration * 60;
    return ((totalTime - timeRemaining) / totalTime) * 100;
  };

  // Calculate stroke dash offset for progress ring
  const circumference = 2 * Math.PI * 110; // radius = 110
  const strokeDashoffset = circumference - (getProgressPercentage() / 100) * circumference;

  // Get phase display text
  const getPhaseText = () => {
    if (!isActive) return 'Ready to start';
    if (isPaused) return 'Paused';
    if (phase === 'work') return 'Focus Time';
    if (phase === 'break') return 'Short Break';
    if (phase === 'long-break') return 'Long Break';
    return 'In Focus';
  };

  // Handle start/pause/resume
  const handleToggle = () => {
    if (!isActive) {
      // Start new session
      if (mode === 'custom') {
        startFocus(customWorkDuration, customBreakDuration);
      } else {
        // Use default Pomodoro or Exam Mode settings
        if (isExamMode) {
          startFocus(30, 3); // Exam Mode: 30 min work, 3 min break
        } else {
          startFocus(); // Default Pomodoro: 25 min work, 5 min break
        }
      }
    } else if (isPaused) {
      resumeFocus();
    } else {
      pauseFocus();
    }
  };

  // Handle stop
  const handleStop = () => {
    endFocus();
  };

  // Get today's session count
  const getTodaySessionCount = () => {
    if (!currentSession) return 0;
    // This would ideally come from analytics or session history
    return currentSession.cycleCount || 0;
  };

  // Get accuracy from current session
  const getAccuracy = () => {
    if (!currentSession) return 0;
    return currentSession.accuracy || 0;
  };

  const sounds = [
    { id: 'rain', label: 'Rain', icon: Volume2 },
    { id: 'coffee', label: 'Coffee Shop', icon: Coffee },
    { id: 'nature', label: 'Nature', icon: Wind },
    { id: 'music', label: 'Lo-Fi', icon: Music },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0D0F2A] to-[#241F45] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-white mb-2">Focus Mode</h1>
          <p className="text-sm text-purple-300">Stay focused, stay productive</p>
        </div>

        {/* Mode Selector */}
        <div className="flex gap-2 justify-center">
          <ZenieChip
            variant="neon"
            selected={mode === 'pomodoro'}
            onClick={() => !isActive && setMode('pomodoro')}
          >
            {isExamMode ? 'Exam Mode (30 min)' : 'Pomodoro (25 min)'}
          </ZenieChip>
          <ZenieChip
            variant="neon"
            selected={mode === 'custom'}
            onClick={() => !isActive && setMode('custom')}
          >
            Custom
          </ZenieChip>
        </div>

        {/* Custom Duration Inputs (only show when custom mode and not active) */}
        {mode === 'custom' && !isActive && (
          <div className="flex gap-4 justify-center">
            <div className="text-center">
              <label className="text-xs text-purple-300 block mb-1">Work (min)</label>
              <input
                type="number"
                min="1"
                max="120"
                value={customWorkDuration}
                onChange={(e) => setCustomWorkDuration(Number(e.target.value))}
                className="w-20 px-3 py-2 bg-[#1A1B2E] text-white rounded-lg text-center"
              />
            </div>
            <div className="text-center">
              <label className="text-xs text-purple-300 block mb-1">Break (min)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={customBreakDuration}
                onChange={(e) => setCustomBreakDuration(Number(e.target.value))}
                className="w-20 px-3 py-2 bg-[#1A1B2E] text-white rounded-lg text-center"
              />
            </div>
          </div>
        )}

        {/* Timer Circle with Breathing Ring */}
        <div className="flex items-center justify-center py-8">
          <div className="relative">
            {/* Outer breathing glow ring */}
            <div className={`absolute inset-0 rounded-full bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] 
              blur-xl opacity-30 ${isActive ? 'animate-pulse' : ''}`} 
              style={{ 
                width: '280px', 
                height: '280px',
                marginLeft: '-20px',
                marginTop: '-20px'
              }}
            />
            
            {/* Main timer circle */}
            <div className="relative w-[240px] h-[240px] rounded-full bg-[#1A1B2E] 
              flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
              {/* Progress ring */}
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="120"
                  cy="120"
                  r="110"
                  stroke="rgba(165, 140, 255, 0.1)"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="110"
                  stroke="url(#timerGradient)"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#A58CFF" />
                    <stop offset="100%" stopColor="#79E8E8" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Time display */}
              <div className="text-center z-10">
                <div className="text-5xl font-bold text-white mb-2">
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </div>
                <div className="text-sm text-purple-300">
                  {getPhaseText()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex justify-center gap-4">
          <button
            onClick={handleToggle}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] 
              flex items-center justify-center shadow-[0_0_24px_rgba(165,140,255,0.5)]
              hover:shadow-[0_0_32px_rgba(165,140,255,0.7)] transition-all duration-300"
          >
            {isActive && !isPaused ? (
              <Pause size={32} className="text-white" />
            ) : (
              <Play size={32} className="text-white ml-1" />
            )}
          </button>
          
          {isActive && (
            <button
              onClick={handleStop}
              className="w-20 h-20 rounded-full bg-[#1A1B2E] border-2 border-[#A58CFF]
                flex items-center justify-center hover:bg-[#2A2B3E] transition-all duration-300"
            >
              <Square size={24} className="text-[#A58CFF]" />
            </button>
          )}
        </div>

        {/* Ambient Sound Selector */}
        <div className="space-y-3">
          <p className="text-sm text-purple-300 text-center">Ambient Sounds</p>
          <div className="flex gap-2 justify-center flex-wrap">
            {sounds.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  onClick={() => setSound(sound === s.id ? null : s.id)}
                  className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all ${
                    sound === s.id
                      ? 'bg-[#A58CFF] text-white'
                      : 'bg-[#1A1B2E] text-purple-300 hover:bg-[#2A2B3E]'
                  }`}
                >
                  <Icon size={16} />
                  <span className="text-sm">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Session Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <p className="text-2xl font-bold text-[#79E8E8]">{streak}</p>
            <p className="text-xs text-purple-300 mt-1">Day Streak</p>
          </div>
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <p className="text-2xl font-bold text-[#A58CFF]">{getTodaySessionCount()}</p>
            <p className="text-xs text-purple-300 mt-1">Today</p>
          </div>
          <div className="bg-[#1A1B2E] rounded-[20px] p-4 text-center">
            <p className="text-2xl font-bold text-[#FF9F66]">{Math.round(getAccuracy())}%</p>
            <p className="text-xs text-purple-300 mt-1">Accuracy</p>
          </div>
        </div>
      </div>
    </div>
  );
}
