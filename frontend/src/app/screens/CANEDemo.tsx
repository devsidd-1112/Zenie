import React from 'react';
import { ExamModeOverlay } from '../components/zenie/ExamModeOverlay';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieButton } from '../components/zenie/ZenieButton';

export function CANEDemo() {
  const [showOverlay, setShowOverlay] = React.useState(false);
  const [selectedApp, setSelectedApp] = React.useState({ name: 'Instagram', icon: '📷' });

  const apps = [
    { name: 'Instagram', icon: '📷' },
    { name: 'YouTube', icon: '📺' },
    { name: 'TikTok', icon: '🎵' },
    { name: 'Twitter', icon: '🐦' },
    { name: 'Netflix', icon: '🎬' },
  ];

  const handleAppClick = (app: { name: string; icon: string }) => {
    setSelectedApp(app);
    setShowOverlay(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 pt-8">
      <div className="max-w-md mx-auto px-4 space-y-6">
        
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">CANE Demo</h1>
          <p className="text-sm text-gray-600">
            Context-Aware Nudge Engine - Try clicking on an app to see the nudge overlay
          </p>
        </div>

        {/* Info Card */}
        <ZenieCard className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
          <h3 className="font-semibold text-gray-800 mb-2">How CANE Works</h3>
          <p className="text-sm text-gray-600 mb-3">
            When you try to open a distracting app during study time, CANE gently nudges 
            you back to focus with a fun, friendly message.
          </p>
          <div className="text-xs text-gray-500">
            Tap any app below to see the nudge in action 👇
          </div>
        </ZenieCard>

        {/* App Grid */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1">
            Monitored Apps
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {apps.map((app) => (
              <button
                key={app.name}
                onClick={() => handleAppClick(app)}
                className="aspect-square bg-white rounded-[20px] shadow-sm hover:shadow-md 
                  transition-all flex flex-col items-center justify-center gap-2 
                  border border-gray-200 active:scale-95"
              >
                <div className="text-4xl">{app.icon}</div>
                <div className="text-xs text-gray-700 font-medium">{app.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Current Status */}
        <ZenieCard className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 
              flex items-center justify-center">
              <span className="text-2xl">📚</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Study Session Active</h3>
              <p className="text-sm text-gray-600">45 minutes remaining</p>
            </div>
          </div>
        </ZenieCard>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <ZenieCard className="bg-white text-center py-4">
            <div className="text-2xl font-bold text-purple-600">12</div>
            <div className="text-xs text-gray-600">Nudges Today</div>
          </ZenieCard>
          <ZenieCard className="bg-white text-center py-4">
            <div className="text-2xl font-bold text-green-600">8</div>
            <div className="text-xs text-gray-600">Times Refocused</div>
          </ZenieCard>
          <ZenieCard className="bg-white text-center py-4">
            <div className="text-2xl font-bold text-orange-600">67%</div>
            <div className="text-xs text-gray-600">Success Rate</div>
          </ZenieCard>
        </div>

      </div>

      {/* CANE Overlay */}
      {showOverlay && (
        <ExamModeOverlay
          appName={selectedApp.name}
          appIcon={selectedApp.icon}
          onGoBack={() => setShowOverlay(false)}
          onContinue={() => setShowOverlay(false)}
        />
      )}
    </div>
  );
}
