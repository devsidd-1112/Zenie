import React, { useState } from 'react';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieCard, TaskCard, CountdownCard } from '../components/zenie/ZenieCard';
import { ZenieChip } from '../components/zenie/ZenieChip';
import { ZenieInput, ZenieTextarea } from '../components/zenie/ZenieInput';
import { ZenieLogo, ZenieAvatar } from '../components/zenie/ZenieLogo';
import { DonutChart, MiniBarChart } from '../components/zenie/ZenieCharts';
import { ExamModeOverlay } from '../components/zenie/ExamModeOverlay';
import { Heart, Star, Zap, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

export function ComponentLibrary() {
  const [showOverlay, setShowOverlay] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-8">
        {/* Header with Back Button */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft size={20} />
              <span className="text-sm">Back to Welcome</span>
            </button>
            <button 
              onClick={() => navigate('/screens')}
              className="text-sm text-[#A58CFF] hover:text-[#9A7EFF] transition-colors"
            >
              View All Screens →
            </button>
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">Zenie Design System</h1>
            <p className="text-sm text-gray-500">Complete component library & color palette</p>
          </div>
        </div>

        {/* Branding */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Branding</h2>
          <ZenieCard>
            <div className="flex items-center justify-around">
              <div className="text-center">
                <ZenieLogo size="sm" withGlow />
                <p className="text-xs text-gray-600 mt-2">Small</p>
              </div>
              <div className="text-center">
                <ZenieLogo size="md" withGlow />
                <p className="text-xs text-gray-600 mt-2">Medium</p>
              </div>
              <div className="text-center">
                <ZenieLogo size="lg" withGlow />
                <p className="text-xs text-gray-600 mt-2">Large</p>
              </div>
            </div>
          </ZenieCard>
        </section>

        {/* Color System */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Color System</h2>
          
          {/* Light Mode Colors */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Light Mode Palette</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#F9EFAF]" />
                <p className="text-xs text-gray-600">Pastel Yellow</p>
                <p className="text-xs text-gray-400">#F9EFAF</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#EDE7FF]" />
                <p className="text-xs text-gray-600">Pastel Lavender</p>
                <p className="text-xs text-gray-400">#EDE7FF</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#D5F4E6]" />
                <p className="text-xs text-gray-600">Pastel Mint</p>
                <p className="text-xs text-gray-400">#D5F4E6</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#FDFDFD] border border-gray-200" />
                <p className="text-xs text-gray-600">Off White</p>
                <p className="text-xs text-gray-400">#FDFDFD</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#E9E9E9]" />
                <p className="text-xs text-gray-600">Soft Gray</p>
                <p className="text-xs text-gray-400">#E9E9E9</p>
              </div>
            </div>
          </div>

          {/* Dark Mode Colors */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Dark Mode Palette</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#0D0F2A]" />
                <p className="text-xs text-gray-600">Navy</p>
                <p className="text-xs text-gray-400">#0D0F2A</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#241F45]" />
                <p className="text-xs text-gray-600">Deep Purple</p>
                <p className="text-xs text-gray-400">#241F45</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#A58CFF]" />
                <p className="text-xs text-gray-600">Neon Purple</p>
                <p className="text-xs text-gray-400">#A58CFF</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#79E8E8]" />
                <p className="text-xs text-gray-600">Neon Cyan</p>
                <p className="text-xs text-gray-400">#79E8E8</p>
              </div>
              <div className="space-y-1">
                <div className="h-16 rounded-[12px] bg-[#FF9F66]" />
                <p className="text-xs text-gray-600">Neon Orange</p>
                <p className="text-xs text-gray-400">#FF9F66</p>
              </div>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Buttons</h2>
          <ZenieCard>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-600 mb-2">Filled Variants</p>
                <div className="flex flex-wrap gap-2">
                  <ZenieButton variant="filled" color="yellow">Yellow</ZenieButton>
                  <ZenieButton variant="filled" color="lavender">Lavender</ZenieButton>
                  <ZenieButton variant="filled" color="mint">Mint</ZenieButton>
                  <ZenieButton variant="filled" color="purple">Purple</ZenieButton>
                  <ZenieButton variant="filled" color="cyan">Cyan</ZenieButton>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-2">Ghost Variants</p>
                <div className="flex flex-wrap gap-2">
                  <ZenieButton variant="ghost" color="yellow">Yellow</ZenieButton>
                  <ZenieButton variant="ghost" color="lavender">Lavender</ZenieButton>
                  <ZenieButton variant="ghost" color="mint">Mint</ZenieButton>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-2">Pastel Variants</p>
                <div className="flex flex-wrap gap-2">
                  <ZenieButton variant="pastel" color="yellow">Yellow</ZenieButton>
                  <ZenieButton variant="pastel" color="lavender">Lavender</ZenieButton>
                  <ZenieButton variant="pastel" color="mint">Mint</ZenieButton>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-2">Sizes</p>
                <div className="flex flex-wrap gap-2 items-center">
                  <ZenieButton variant="filled" color="purple" size="sm">Small</ZenieButton>
                  <ZenieButton variant="filled" color="purple" size="md">Medium</ZenieButton>
                  <ZenieButton variant="filled" color="purple" size="lg">Large</ZenieButton>
                </div>
              </div>
            </div>
          </ZenieCard>
        </section>

        {/* Chips */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Chips & Tags</h2>
          <ZenieCard>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <ZenieChip variant="pastel-yellow" selected>Selected</ZenieChip>
                <ZenieChip variant="pastel-yellow">Unselected</ZenieChip>
                <ZenieChip variant="pastel-lavender">Lavender</ZenieChip>
                <ZenieChip variant="pastel-mint">Mint</ZenieChip>
                <ZenieChip variant="neon">Neon</ZenieChip>
              </div>
            </div>
          </ZenieCard>
        </section>

        {/* Cards */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Cards</h2>
          <div className="space-y-3">
            <ZenieCard variant="default">
              <p className="text-sm text-gray-700">Default Card</p>
            </ZenieCard>
            <ZenieCard variant="gradient-yellow">
              <p className="text-sm text-gray-700">Gradient Yellow Card</p>
            </ZenieCard>
            <ZenieCard variant="gradient-lavender">
              <p className="text-sm text-gray-700">Gradient Lavender Card</p>
            </ZenieCard>
            <ZenieCard variant="gradient-mint">
              <p className="text-sm text-gray-700">Gradient Mint Card</p>
            </ZenieCard>
            <TaskCard
              title="Sample Task Card"
              progress={70}
              urgency="medium"
              subtasks={5}
            />
            <CountdownCard
              title="Mathematics Final"
              daysLeft={12}
              date="Feb 22, 2026"
            />
          </div>
        </section>

        {/* Input Fields */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Input Fields</h2>
          <ZenieCard>
            <div className="space-y-3">
              <ZenieInput placeholder="Text input..." />
              <ZenieTextarea placeholder="Textarea input..." rows={3} />
            </div>
          </ZenieCard>
        </section>

        {/* Charts */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Charts & Graphs</h2>
          <ZenieCard>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-600 mb-2">Donut Charts</p>
                <div className="flex justify-around">
                  <DonutChart value={85} color="#10B981" />
                  <DonutChart value={65} color="#F59E0B" />
                  <DonutChart value={40} color="#EF4444" />
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-2">Mini Bar Chart</p>
                <MiniBarChart data={[3, 5, 2, 6, 4, 7, 5]} />
              </div>
            </div>
          </ZenieCard>
        </section>

        {/* Icons */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Icons</h2>
          <ZenieCard>
            <div className="flex gap-4 items-center">
              <Heart size={24} className="text-gray-600" />
              <Star size={24} className="text-gray-600" />
              <Zap size={24} className="text-gray-600" />
              <span className="text-sm text-gray-600">+ Lucide React icons</span>
            </div>
          </ZenieCard>
        </section>

        {/* Modal Overlay */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Modal Overlay</h2>
          <ZenieCard>
            <ZenieButton
              variant="filled"
              color="purple"
              onClick={() => setShowOverlay(true)}
              className="w-full"
            >
              Show Exam Mode Overlay
            </ZenieButton>
          </ZenieCard>
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Typography</h2>
          <ZenieCard>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-600">Title (Semi-bold)</p>
                <p className="font-semibold text-gray-800">The quick brown fox jumps</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Body (Medium)</p>
                <p className="font-medium text-gray-800">The quick brown fox jumps</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Label (Regular)</p>
                <p className="font-normal text-gray-600">The quick brown fox jumps</p>
              </div>
              <div className="text-xs text-gray-500">
                Font: Inter / SF Pro Display
              </div>
            </div>
          </ZenieCard>
        </section>
      </div>

      {/* Overlay Demo */}
      {showOverlay && (
        <ExamModeOverlay
          appName="Instagram"
          appIcon="📷"
          onGoBack={() => setShowOverlay(false)}
          onContinue={() => setShowOverlay(false)}
        />
      )}
    </div>
  );
}