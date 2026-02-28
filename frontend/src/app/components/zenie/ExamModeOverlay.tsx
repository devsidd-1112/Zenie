import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { ZenieButton } from './ZenieButton';

interface ExamModeOverlayProps {
  appName: string;
  appIcon?: string;
  message?: string;
  onGoBack: () => void;
  onContinue: () => void;
}

export function ExamModeOverlay({ 
  appName, 
  appIcon = '📱',
  message,
  onGoBack,
  onContinue 
}: ExamModeOverlayProps) {
  // Default fun messages based on app
  const defaultMessages: Record<string, string> = {
    'Instagram': "Bro… 23 min reels?? Your exam is crying 😭📚",
    'YouTube': "Another video? Your future self is judging you rn 👀",
    'TikTok': "One more TikTok = one less mark. Choose wisely 🎯",
    'Twitter': "The tweets can wait. Your grades can't 💀",
    'Netflix': "Bro… 2.5 hrs Netflix?? Your exam is tomorrow 😭",
  };

  const displayMessage = message || defaultMessages[appName] || 
    `Opening ${appName}? But you have a study session scheduled… 🤔`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 
      backdrop-blur-xl" style={{ background: 'rgba(255, 255, 255, 0.7)' }}>
      <div className="max-w-sm w-full">
        {/* Frosted Glass Card */}
        <div className="bg-white/90 backdrop-blur-2xl rounded-[28px] p-8 
          shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-white/50">
          
          {/* App Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-24 h-24 rounded-[24px] bg-gradient-to-br from-gray-100 to-gray-200 
              flex items-center justify-center text-5xl shadow-lg relative overflow-hidden">
              {appIcon}
              <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent" />
            </div>
          </div>

          {/* Message */}
          <div className="text-center mb-8">
            <p className="text-lg font-semibold text-gray-800 leading-relaxed">
              {displayMessage}
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <ZenieButton
              variant="filled"
              color="purple"
              className="w-full flex items-center justify-center gap-2 py-4"
              onClick={onGoBack}
            >
              <ArrowLeft size={18} />
              Go back to study
            </ZenieButton>
            
            <button
              onClick={onContinue}
              className="w-full text-sm text-gray-500 hover:text-gray-700 transition-colors py-2"
            >
              Continue anyway
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}