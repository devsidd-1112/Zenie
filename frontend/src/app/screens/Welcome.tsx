import React, { useState } from 'react';
import { ZenieLogo } from '../components/zenie/ZenieLogo';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { useNavigate } from 'react-router';
import { useUserStore } from '../../stores/useUserStore';

export function Welcome() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const handleDemoLogin = async () => {
    setIsLoading(true);
    try {
      // Try to login with demo account
      await useUserStore.getState().login('demo@zenie.app', 'demo123');
      navigate('/home');
    } catch (error) {
      // If demo account doesn't exist, create it
      try {
        await useUserStore.getState().signup('demo@zenie.app', 'demo123', 'Demo Student');
        navigate('/home');
      } catch (signupError) {
        console.error('Demo login failed:', signupError);
        alert('Demo login failed. Please check console.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF9E6] via-[#F5F0FF] to-[#ECFDF5] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Logo */}
        <div className="flex justify-center">
          <ZenieLogo size="lg" withGlow className="!w-24 !h-24" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-gray-800">Zenie</h1>
          <p className="text-lg text-gray-600">Your AI-Powered Productivity Companion</p>
          <p className="text-sm text-gray-500">Clean. Scientific. Calming.</p>
        </div>

        {/* Features */}
        <div className="space-y-3 bg-white/60 backdrop-blur-sm rounded-[24px] p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EDE7FF] flex items-center justify-center">
              <span className="text-lg">🎯</span>
            </div>
            <div className="text-left flex-1">
              <p className="text-sm font-medium text-gray-800">Smart Focus Mode</p>
              <p className="text-xs text-gray-600">AI-powered distraction blocking</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F9EFAF] flex items-center justify-center">
              <span className="text-lg">✨</span>
            </div>
            <div className="text-left flex-1">
              <p className="text-sm font-medium text-gray-800">AI Assistant</p>
              <p className="text-xs text-gray-600">Break down tasks automatically</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#D5F4E6] flex items-center justify-center">
              <span className="text-lg">📊</span>
            </div>
            <div className="text-left flex-1">
              <p className="text-sm font-medium text-gray-800">Smart Analytics</p>
              <p className="text-xs text-gray-600">Track patterns, optimize time</p>
            </div>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="space-y-3">
          <ZenieButton
            variant="filled"
            color="purple"
            className="w-full"
            onClick={() => navigate('/login')}
          >
            Sign In
          </ZenieButton>
          <ZenieButton
            variant="outlined"
            color="purple"
            className="w-full"
            onClick={() => navigate('/signup')}
          >
            Create Account
          </ZenieButton>
          <ZenieButton
            variant="ghost"
            color="mint"
            className="w-full"
            onClick={handleDemoLogin}
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : 'Try Demo'}
          </ZenieButton>
        </div>

        {/* Footer Links */}
        <div className="flex justify-center gap-4 text-sm text-gray-500">
          <button
            onClick={() => navigate('/screens')}
            className="hover:text-gray-700"
          >
            View Screens
          </button>
          <span>•</span>
          <button
            onClick={() => navigate('/components')}
            className="hover:text-gray-700"
          >
            Design System
          </button>
        </div>
      </div>
    </div>
  );
}