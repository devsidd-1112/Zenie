import React, { useEffect } from 'react';
import { User, Bell, Palette, Brain, Shield, Sliders, ChevronRight } from 'lucide-react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieChip } from '../components/zenie/ZenieChip';
import { useUserStore } from '../../stores/useUserStore';
import { useAPEStore } from '../../stores/useAPEStore';
import { auth } from '../../firebase.config';

export function ProfileSettings() {
  const { profile, preferences, updatePreferences } = useUserStore();
  const apeState = useAPEStore(state => state.state);

  const [moodAdaptation, setMoodAdaptation] = React.useState(preferences?.moodAdaptation ?? true);
  const [toneAdaptation, setToneAdaptation] = React.useState(preferences?.toneAdaptation ?? true);
  const [colorThemeAdaptation, setColorThemeAdaptation] = React.useState(preferences?.themeLock === false);
  const [notificationIntensity, setNotificationIntensity] = React.useState(preferences?.nudgeIntensity ?? 2);
  const [caneIntensity, setCaneIntensity] = React.useState(preferences?.nudgeIntensity ?? 2);

  // Sync local state with preferences
  useEffect(() => {
    if (preferences) {
      setMoodAdaptation(preferences.moodAdaptation ?? true);
      setToneAdaptation(preferences.toneAdaptation ?? true);
      setColorThemeAdaptation(preferences.themeLock === false);
      setNotificationIntensity(preferences.nudgeIntensity ?? 2);
      setCaneIntensity(preferences.nudgeIntensity ?? 2);
    }
  }, [preferences]);

  // Update preferences when settings change
  const handleMoodAdaptationChange = async (value: boolean) => {
    setMoodAdaptation(value);
    await updatePreferences({ moodAdaptation: value });
  };

  const handleToneAdaptationChange = async (value: boolean) => {
    setToneAdaptation(value);
    await updatePreferences({ toneAdaptation: value });
  };

  const handleColorThemeChange = async (value: boolean) => {
    setColorThemeAdaptation(value);
    await updatePreferences({ themeLock: !value });
  };

  const handleNotificationIntensityChange = async (value: number) => {
    setNotificationIntensity(value);
    await updatePreferences({ nudgeIntensity: value });
  };

  const handleCaneIntensityChange = async (value: number) => {
    setCaneIntensity(value);
    await updatePreferences({ nudgeIntensity: value });
  };

  const allowedApps = ['Instagram', 'YouTube', 'Twitter', 'TikTok'];

  return (
    <div className="min-h-screen bg-gray-50 pb-24 pt-8">
      <div className="max-w-md mx-auto px-4 space-y-6">
        
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Profile & Settings</h1>
          <p className="text-sm text-gray-600">Customize your Zenie experience</p>
        </div>

        {/* Personal Info */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1">
            Personal Info
          </h2>
          <ZenieCard className="bg-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-200 to-pink-200 
                flex items-center justify-center">
                <User size={28} className="text-purple-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800">{profile?.name || 'User'}</h3>
                <p className="text-sm text-gray-500">{auth.currentUser?.email || 'No email'}</p>
                <p className="text-xs text-gray-400 mt-1">{profile?.bio || 'No bio yet'}</p>
              </div>
              <ChevronRight size={20} className="text-gray-400" />
            </div>
          </ZenieCard>
        </div>

        {/* APE Adaptation Settings */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1 
            flex items-center gap-2">
            <Brain size={16} />
            APE Adaptation
          </h2>
          
          <div className="space-y-3">
            {/* Mood Adaptation */}
            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-800">Mood Adaptation</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Zenie adjusts responses based on your mood
                  </p>
                </div>
                <button
                  onClick={() => handleMoodAdaptationChange(!moodAdaptation)}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                    moodAdaptation ? 'bg-purple-500' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-300 ${
                      moodAdaptation ? 'translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>
            </ZenieCard>

            {/* Tone Adaptation */}
            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-800">Tone Adaptation</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Friendly vs. professional language style
                  </p>
                </div>
                <button
                  onClick={() => handleToneAdaptationChange(!toneAdaptation)}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                    toneAdaptation ? 'bg-purple-500' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-300 ${
                      toneAdaptation ? 'translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>
            </ZenieCard>

            {/* Color Theme Adaptation */}
            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-800">Color Theme Adaptation</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-adjust colors based on time of day
                  </p>
                </div>
                <button
                  onClick={() => handleColorThemeChange(!colorThemeAdaptation)}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                    colorThemeAdaptation ? 'bg-purple-500' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-300 ${
                      colorThemeAdaptation ? 'translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>
            </ZenieCard>

            {/* Notification Intensity */}
            <ZenieCard className="bg-white">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800">Notification Intensity</h3>
                  <span className="text-sm text-purple-600 font-semibold">
                    {notificationIntensity === 0 ? 'Off' : 
                     notificationIntensity === 1 ? 'Low' : 
                     notificationIntensity === 2 ? 'Medium' : 'High'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3"
                  value={notificationIntensity}
                  onChange={(e) => handleNotificationIntensityChange(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 
                    [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full 
                    [&::-webkit-slider-thumb]:bg-purple-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Off</span>
                  <span>Low</span>
                  <span>Medium</span>
                  <span>High</span>
                </div>
              </div>
            </ZenieCard>
          </div>
        </div>

        {/* CANE Settings */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1 
            flex items-center gap-2">
            <Shield size={16} />
            CANE Settings
          </h2>
          
          <div className="space-y-3">
            {/* Allowed Apps */}
            <ZenieCard className="bg-white">
              <h3 className="font-semibold text-gray-800 mb-3">Monitored Apps</h3>
              <p className="text-xs text-gray-500 mb-3">
                These apps will trigger focus nudges during study time
              </p>
              <div className="flex flex-wrap gap-2">
                {allowedApps.map((app) => (
                  <ZenieChip key={app} size="md">
                    {app}
                  </ZenieChip>
                ))}
                <button className="px-3 py-1 rounded-full border-2 border-dashed border-gray-300 
                  text-xs text-gray-500 hover:border-gray-400 transition-colors">
                  + Add app
                </button>
              </div>
            </ZenieCard>

            {/* Nudge Intensity */}
            <ZenieCard className="bg-white">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800">Nudge Intensity</h3>
                  <span className="text-sm text-purple-600 font-semibold">
                    {caneIntensity === 0 ? 'Off' : 
                     caneIntensity === 1 ? 'Gentle' : 
                     caneIntensity === 2 ? 'Standard' : 'Strict'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3"
                  value={caneIntensity}
                  onChange={(e) => handleCaneIntensityChange(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 
                    [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full 
                    [&::-webkit-slider-thumb]:bg-purple-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Off</span>
                  <span>Gentle</span>
                  <span>Standard</span>
                  <span>Strict</span>
                </div>
              </div>
            </ZenieCard>
          </div>
        </div>

        {/* Study Preferences */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1 
            flex items-center gap-2">
            <Sliders size={16} />
            Study Preferences
          </h2>
          
          <div className="space-y-3">
            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">Default Focus Duration</h3>
                  <p className="text-xs text-gray-500 mt-1">25 minutes (Pomodoro)</p>
                </div>
                <ChevronRight size={20} className="text-gray-400" />
              </div>
            </ZenieCard>

            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">Study Goals</h3>
                  <p className="text-xs text-gray-500 mt-1">3 hours per day</p>
                </div>
                <ChevronRight size={20} className="text-gray-400" />
              </div>
            </ZenieCard>

            <ZenieCard className="bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">Break Reminders</h3>
                  <p className="text-xs text-gray-500 mt-1">Every 50 minutes</p>
                </div>
                <ChevronRight size={20} className="text-gray-400" />
              </div>
            </ZenieCard>
          </div>
        </div>

        {/* App Info */}
        <div className="pt-4 pb-8 text-center space-y-2">
          <p className="text-xs text-gray-400">Zenie v1.0.0</p>
          <div className="flex justify-center gap-4 text-xs text-gray-500">
            <button className="hover:text-gray-700">Privacy Policy</button>
            <span>•</span>
            <button className="hover:text-gray-700">Terms of Service</button>
          </div>
        </div>

      </div>
    </div>
  );
}
