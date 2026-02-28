import React, { useState, useEffect, useRef } from 'react';
import { ZenieAvatar } from '../components/zenie/ZenieLogo';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieInput } from '../components/zenie/ZenieInput';
import { Send, Sparkles, Loader2 } from 'lucide-react';
import { useUserStore } from '../../stores/useUserStore';
import { useAPEStore } from '../../stores/useAPEStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useExamStore } from '../../stores/useExamStore';
import { useAnalyticsStore } from '../../stores/useAnalyticsStore';
import { useDiaryStore } from '../../stores/useDiaryStore';
import { 
  sendAndPersistMessage, 
  loadChatHistory, 
  RateLimitError, 
  AIServiceError,
  getFallbackResponse,
  type ChatMessage as APIChatMessage,
  type AIContext
} from '../../lib/api';

interface ChatMessage {
  from: 'user' | 'zenie';
  text: string;
  timestamp: number;
}

export function AIAssistant() {
  const user = useUserStore(state => state.user);
  const apeState = useAPEStore(state => state.state);
  const tasks = useTaskStore(state => state.tasks);
  const exams = useExamStore(state => state.exams);
  const dailyData = useAnalyticsStore(state => state.dailyData);
  const entries = useDiaryStore(state => state.entries);
  const createEntry = useDiaryStore(state => state.createEntry);

  const [mood, setMood] = useState(2); // 0 = sad, 1 = neutral, 2 = happy
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [diaryText, setDiaryText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat history on mount
  useEffect(() => {
    const loadHistory = async () => {
      if (!user?.uid) return;

      try {
        setIsLoadingHistory(true);
        const history = await loadChatHistory(user.uid, 50);
        
        // Convert API messages to UI messages
        const uiMessages: ChatMessage[] = history.map(msg => ({
          from: msg.role === 'user' ? 'user' : 'zenie',
          text: msg.content,
          timestamp: msg.timestamp.toMillis()
        }));

        // If no history, add welcome message
        if (uiMessages.length === 0) {
          uiMessages.push({
            from: 'zenie',
            text: `Hey ${user?.displayName || 'there'}! How are you feeling today?`,
            timestamp: Date.now()
          });
        }

        setMessages(uiMessages);
      } catch (error) {
        console.error('Error loading chat history:', error);
        // Add welcome message on error
        setMessages([{
          from: 'zenie',
          text: `Hey ${user?.displayName || 'there'}! How are you feeling today?`,
          timestamp: Date.now()
        }]);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadHistory();
  }, [user?.uid, user?.displayName]);

  const suggestions = [
    { icon: '📅', text: 'Plan my day', color: 'yellow' as const, prompt: 'Help me plan my day based on my tasks and schedule' },
    { icon: '✂️', text: 'Break down big tasks', color: 'lavender' as const, prompt: 'Help me break down my large tasks into smaller, manageable pieces' },
    { icon: '💡', text: 'Study tips', color: 'mint' as const, prompt: 'Give me some study tips based on my current situation' },
    { icon: '🎯', text: 'Set a goal', color: 'yellow' as const, prompt: 'Help me set a realistic goal for today' },
  ];

  const moodEmojis = ['😢', '🙂', '🔥'];

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message to AI
  const sendMessage = async (userMessage: string) => {
    if (!userMessage.trim() || isLoading || !user?.uid) return;

    // Add user message to chat
    const newUserMessage: ChatMessage = {
      from: 'user',
      text: userMessage,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, newUserMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      // Prepare context for AI
      const context: AIContext = {
        tasks: tasks.slice(0, 10).map(t => ({
          title: t.title,
          deadline: t.deadline,
          status: t.status,
          priority: t.priority
        })),
        apeState: {
          tone: apeState.tone,
          moodScore: apeState.inputs.moodScore,
          lazinessScore: apeState.inputs.lazinessScore,
          examMode: apeState.examMode
        },
        exams: exams.slice(0, 3).map(e => ({
          name: e.name,
          date: e.date
        })),
        analytics: dailyData.length > 0 ? {
          productivityScore: dailyData[dailyData.length - 1]?.productivityScore || 0,
          focusTime: dailyData[dailyData.length - 1]?.focusTime || 0
        } : null,
        recentDiary: entries.slice(-3).map(e => ({
          sentiment: e.sentiment,
          moodScore: e.moodScore
        }))
      };

      // Send message and persist to Firestore
      const result = await sendAndPersistMessage(user.uid, userMessage, context);

      // Add AI response to chat
      const aiMessage: ChatMessage = {
        from: 'zenie',
        text: result.response,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (error: any) {
      console.error('AI response error:', error);
      
      // Handle specific errors
      let fallbackText = "I'm having trouble connecting right now. Please try again in a moment!";
      
      if (error instanceof RateLimitError) {
        fallbackText = "Whoa, slow down! You've reached the limit of 50 messages per hour. Take a break and come back soon! 😊";
      } else if (error instanceof AIServiceError) {
        const fallbackResponse = getFallbackResponse(userMessage);
        fallbackText = fallbackResponse.response;
      }

      // Fallback response
      const fallbackMessage: ChatMessage = {
        from: 'zenie',
        text: fallbackText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, fallbackMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (prompt: string) => {
    sendMessage(prompt);
  };

  // Handle send button click
  const handleSend = () => {
    sendMessage(message);
  };

  // Handle Enter key
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Save diary entry
  const handleSaveDiary = async () => {
    if (!diaryText.trim()) return;

    try {
      await createEntry({
        content: diaryText,
        tags: []
      });
      setDiaryText('');
      
      // Add confirmation message
      const confirmMessage: ChatMessage = {
        from: 'zenie',
        text: "I've saved your reflection. Thanks for sharing! 💜",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, confirmMessage]);
    } catch (error) {
      console.error('Save diary error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <ZenieAvatar size="lg" withGlow className="mx-auto" />
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 flex items-center justify-center gap-2">
              Zenie AI Assistant
              <Sparkles size={20} className="text-[#F9EFAF]" />
            </h1>
            <p className="text-sm text-gray-500">Your personal productivity companion</p>
          </div>
        </div>

        {/* Mood Slider */}
        <ZenieCard variant="gradient-yellow" radius="xl">
          <div className="space-y-3">
            <p className="text-sm text-gray-700 text-center">How are you feeling?</p>
            <div className="flex items-center justify-between px-4">
              {moodEmojis.map((emoji, index) => (
                <button
                  key={index}
                  onClick={() => setMood(index)}
                  className={`text-3xl transition-all ${
                    mood === index ? 'scale-125' : 'scale-100 opacity-50'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <input
              type="range"
              min="0"
              max="2"
              value={mood}
              onChange={(e) => setMood(Number(e.target.value))}
              className="w-full accent-[#F9EFAF]"
            />
          </div>
        </ZenieCard>

        {/* Suggestion Tiles */}
        <div>
          <p className="text-sm text-gray-600 mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 gap-3">
            {suggestions.map((suggestion, index) => (
              <ZenieButton
                key={index}
                variant="pastel"
                color={suggestion.color}
                className="h-24 flex flex-col items-center justify-center gap-2"
                onClick={() => handleSuggestionClick(suggestion.prompt)}
                disabled={isLoading}
              >
                <span className="text-2xl">{suggestion.icon}</span>
                <span className="text-sm">{suggestion.text}</span>
              </ZenieButton>
            ))}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {isLoadingHistory ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 size={24} className="animate-spin text-gray-400" />
            </div>
          ) : (
            <>
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.from === 'zenie' && (
                    <ZenieAvatar size="sm" className="mr-2 mt-1" />
                  )}
                  <div
                    className={`max-w-[75%] px-4 py-3 rounded-[20px] ${
                      msg.from === 'zenie'
                        ? 'bg-gradient-to-br from-[#FFF9E6] to-[#F9EFAF] text-gray-800'
                        : 'bg-white text-gray-800 shadow-sm'
                    }`}
                  >
                    <p className="text-sm">{msg.text}</p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <ZenieAvatar size="sm" className="mr-2 mt-1" />
                  <div className="bg-gradient-to-br from-[#FFF9E6] to-[#F9EFAF] px-4 py-3 rounded-[20px]">
                    <Loader2 size={16} className="animate-spin text-gray-600" />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Diary Entry */}
        <ZenieCard variant="gradient-lavender" radius="xl">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">📔</span>
              <p className="text-sm text-purple-700 font-medium">Today's Reflection</p>
            </div>
            <textarea
              placeholder="How was your day? Write your thoughts..."
              rows={3}
              value={diaryText}
              onChange={(e) => setDiaryText(e.target.value)}
              className="w-full px-4 py-3 bg-white/60 border border-purple-200 rounded-[16px] 
                focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-transparent
                placeholder-purple-400 text-gray-800 transition-all duration-200 resize-none"
            />
            <ZenieButton 
              variant="filled" 
              color="lavender" 
              className="w-full"
              onClick={handleSaveDiary}
              disabled={!diaryText.trim()}
            >
              Save Reflection
            </ZenieButton>
          </div>
        </ZenieCard>

        {/* Message Input */}
        <div className="fixed bottom-20 left-0 right-0 px-4 pb-4 bg-gradient-to-t from-[#FDFDFD] via-[#FDFDFD] to-transparent pt-4">
          <div className="max-w-md mx-auto flex gap-2">
            <ZenieInput
              placeholder="Ask Zenie anything..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1"
              disabled={isLoading}
            />
            <button 
              className="w-12 h-12 rounded-full bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] 
                flex items-center justify-center shadow-sm hover:shadow-md transition-all
                disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleSend}
              disabled={isLoading || !message.trim()}
            >
              {isLoading ? (
                <Loader2 size={20} className="text-white animate-spin" />
              ) : (
                <Send size={20} className="text-white" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
