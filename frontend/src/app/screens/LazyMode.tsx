import React from 'react';
import { Sparkles } from 'lucide-react';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieLogo } from '../components/zenie/ZenieLogo';

const tinyTasks = [
  "Review 5 flashcards",
  "Read 2 pages of notes",
  "Solve 1 practice problem",
  "Watch a 3-min concept video",
  "Organize your desk",
  "Stretch for 2 minutes",
  "Write down 3 key terms",
  "Skim tomorrow's lecture slides",
];

export function LazyMode() {
  const [currentTask, setCurrentTask] = React.useState<string | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const generateTask = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const randomTask = tinyTasks[Math.floor(Math.random() * tinyTasks.length)];
      setCurrentTask(randomTask);
      setIsGenerating(false);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-white to-mint-50 pb-24 pt-8">
      <div className="max-w-md mx-auto px-4">
        
        {/* Header with Zenie Avatar */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6 mt-12">
            <div className="relative">
              <ZenieLogo size="xl" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-300 to-mint-300 
                opacity-30 blur-2xl animate-pulse" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-3">
            Feeling lazy?
          </h1>
          <p className="text-base text-gray-600 max-w-xs mx-auto">
            No worries! Let me generate a tiny task for you.
          </p>
        </div>

        {/* Main Card */}
        <div className="space-y-6 mt-12">
          
          {/* Task Display Card */}
          {currentTask && (
            <ZenieCard 
              className="bg-gradient-to-br from-yellow-50 to-mint-50 border-yellow-200 
                animate-in fade-in duration-500"
            >
              <div className="text-center py-8">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-200 to-mint-200 
                    flex items-center justify-center">
                    <Sparkles size={32} className="text-yellow-600" />
                  </div>
                </div>
                <h3 className="text-sm text-gray-500 mb-2">Your micro-task:</h3>
                <p className="text-2xl font-bold text-gray-800 mb-6">
                  {currentTask}
                </p>
                <div className="text-xs text-gray-500">
                  ⏱️ Should take 1-3 minutes
                </div>
              </div>
            </ZenieCard>
          )}

          {/* Generate Button */}
          <ZenieButton
            variant="filled"
            color="yellow"
            className="w-full py-6 text-lg font-semibold shadow-lg"
            onClick={generateTask}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating...
              </span>
            ) : currentTask ? (
              "Give me another one"
            ) : (
              "Give me a 1-3 minute task"
            )}
          </ZenieButton>

          {/* Info Cards */}
          <div className="grid grid-cols-2 gap-4 mt-8">
            <ZenieCard className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
              <div className="text-center py-4">
                <div className="text-3xl font-bold text-yellow-600 mb-1">✨</div>
                <div className="text-xs text-gray-600">Tiny steps</div>
                <div className="text-xs text-gray-600">big impact</div>
              </div>
            </ZenieCard>
            
            <ZenieCard className="bg-gradient-to-br from-mint-50 to-mint-100 border-mint-200">
              <div className="text-center py-4">
                <div className="text-3xl font-bold text-mint-600 mb-1">🎯</div>
                <div className="text-xs text-gray-600">Build</div>
                <div className="text-xs text-gray-600">momentum</div>
              </div>
            </ZenieCard>
          </div>

          {/* Motivation Card */}
          <ZenieCard className="bg-gradient-to-br from-white to-yellow-50 border-yellow-100">
            <div className="flex gap-3 items-start">
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10">
                  <ZenieLogo size="sm" />
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-700 mb-2">
                  Starting is always the hardest part. Once you do this tiny task, 
                  you might feel motivated to do more!
                </p>
                <p className="text-xs text-gray-500">
                  But if not, that's totally okay too. 💛
                </p>
              </div>
            </div>
          </ZenieCard>

          {/* Stats */}
          {currentTask && (
            <div className="text-center pt-4">
              <p className="text-xs text-gray-400">
                You've completed 12 micro-tasks this week 🎉
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
