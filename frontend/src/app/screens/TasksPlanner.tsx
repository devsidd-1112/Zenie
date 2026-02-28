import React, { useState } from 'react';
import { TaskCard, CountdownCard } from '../components/zenie/ZenieCard';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { Plus, Calendar } from 'lucide-react';
import { Link } from 'react-router';
import { useTaskStore } from '../../stores/useTaskStore';
import { useExamStore } from '../../stores/useExamStore';
import { useAPEStore } from '../../stores/useAPEStore';

export function TasksPlanner() {
  const { tasks, dailyPlan, createTask, updateTask, completeTask } = useTaskStore();
  const exams = useExamStore(state => state.exams);
  const apeState = useAPEStore(state => state.state);

  const [selectedDay, setSelectedDay] = useState(3);
  const [showAddTask, setShowAddTask] = useState(false);

  // Get current week days
  const getWeekDays = () => {
    const today = new Date();
    const days = [];
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      
      // Count tasks for this day
      const dayTasks = tasks.filter(task => {
        if (!task.deadline) return false;
        const taskDate = new Date(task.deadline);
        return taskDate.toDateString() === date.toDateString();
      });

      days.push({
        day: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i],
        date: date.getDate(),
        fullDate: date,
        tasks: dayTasks.length
      });
    }
    return days;
  };

  const weekDays = getWeekDays();

  // Get task urgency based on priority
  const getTaskUrgency = (priority: number): 'high' | 'medium' | 'low' => {
    if (priority >= 8) return 'high';
    if (priority >= 5) return 'medium';
    return 'low';
  };

  // Get task progress (simple estimation)
  const getTaskProgress = (task: any) => {
    if (task.status === 'completed') return 100;
    if (task.status === 'in-progress') return 50;
    return 0;
  };

  // Get upcoming exams
  const upcomingExams = exams
    .filter(exam => exam.date > Date.now())
    .sort((a, b) => a.date - b.date)
    .slice(0, 3);

  // Calculate days until exam
  const getDaysUntilExam = (examDate: number) => {
    return Math.floor((examDate - Date.now()) / (1000 * 60 * 60 * 24));
  };

  // Format exam date
  const formatExamDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Handle task completion toggle
  const handleTaskToggle = (taskId: string, currentStatus: string) => {
    if (currentStatus === 'completed') {
      updateTask(taskId, { status: 'pending' });
    } else {
      completeTask(taskId);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">My Tasks</h1>
            <p className="text-sm text-gray-500">Smart auto-planning enabled ✨</p>
          </div>
          <button className="w-12 h-12 rounded-full bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] 
            flex items-center justify-center shadow-sm hover:shadow-md transition-all">
            <Plus size={24} className="text-white" />
          </button>
        </div>

        {/* Weekly Calendar Strip */}
        <div className="bg-white rounded-[24px] p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-gray-700">This Week</p>
            <Link to="/planner">
              <button className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-700">
                <Calendar size={16} />
                <span>Full View</span>
              </button>
            </Link>
          </div>
          <div className="flex justify-between">
            {weekDays.map((day, index) => (
              <button
                key={index}
                onClick={() => setSelectedDay(index)}
                className={`flex flex-col items-center gap-1 p-2 rounded-[12px] transition-all ${
                  selectedDay === index
                    ? 'bg-gradient-to-br from-[#A58CFF] to-[#79E8E8] text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className="text-xs">{day.day}</span>
                <span className={`text-sm font-semibold ${
                  selectedDay === index ? 'text-white' : 'text-gray-800'
                }`}>
                  {day.date}
                </span>
                {day.tasks > 0 && (
                  <div className={`w-1 h-1 rounded-full ${
                    selectedDay === index ? 'bg-white' : 'bg-[#A58CFF]'
                  }`} />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tasks List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">All Tasks</h2>
            <div className="flex gap-2">
              <button className="px-3 py-1 bg-[#F9EFAF] rounded-full text-xs text-gray-700">
                Auto-sorted
              </button>
              <button className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600">
                Filter
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {tasks.length > 0 ? (
              tasks
                .sort((a, b) => (b.priority || 0) - (a.priority || 0)) // Sort by priority
                .map((task) => (
                  <div key={task.id}>
                    <TaskCard
                      title={task.title}
                      progress={getTaskProgress(task)}
                      urgency={getTaskUrgency(task.priority || 5)}
                      subtasks={task.subtasks?.length || 0}
                    />
                    {task.subtasks && task.subtasks.length > 0 && (
                      <div className="ml-4 mt-2 pl-4 border-l-2 border-[#EDE7FF] space-y-2">
                        {task.subtasks.map((subtask, subIndex) => (
                          <div key={subIndex} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={subtask.status === 'completed'}
                              onChange={() => handleTaskToggle(subtask.id, subtask.status)}
                              className="w-4 h-4 rounded border-2 border-gray-300"
                            />
                            <p className={`text-sm ${
                              subtask.status === 'completed' ? 'text-gray-400 line-through' : 'text-gray-600'
                            }`}>
                              {subtask.title}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No tasks yet</p>
                <button
                  onClick={() => setShowAddTask(true)}
                  className="mt-2 text-sm text-[#A58CFF] hover:text-[#9A7EFF]"
                >
                  Add your first task
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Big Exam Planner Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">Upcoming Exams</h2>
            <Link to="/exam-mode">
              <button className="text-sm text-[#A58CFF] hover:text-[#9A7EFF]">
                + Add exam
              </button>
            </Link>
          </div>
          {upcomingExams.length > 0 ? (
            upcomingExams.map((exam, index) => {
              const daysLeft = getDaysUntilExam(exam.date);
              if (index === 0) {
                return (
                  <CountdownCard
                    key={exam.id}
                    title={exam.name}
                    daysLeft={daysLeft}
                    date={formatExamDate(exam.date)}
                  />
                );
              }
              return (
                <div key={exam.id} className="bg-white rounded-[20px] p-4 shadow-sm border-l-4 border-l-[#EDE7FF]">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{exam.name}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatExamDate(exam.date)}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-800">{daysLeft}</div>
                      <div className="text-xs text-gray-500">days</div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <ZenieButton variant="pastel" color="lavender" size="sm">
                      📚 Study Plan
                    </ZenieButton>
                    <ZenieButton variant="pastel" color="mint" size="sm">
                      📝 Practice Tests
                    </ZenieButton>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No upcoming exams</p>
            </div>
          )}
        </div>

        {/* AI Suggestion */}
        <div className="bg-gradient-to-br from-[#FFF9E6] to-[#F9EFAF] rounded-[24px] p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🤖</span>
            <div className="flex-1">
              <p className="text-sm text-gray-700 mb-2">
                <strong>Smart Tip:</strong> You have 2 high-priority tasks due tomorrow. 
                Would you like me to reschedule your lower-priority items?
              </p>
              <div className="flex gap-2">
                <button className="text-sm bg-white/60 px-4 py-2 rounded-full text-gray-800 hover:bg-white/80">
                  Yes, optimize
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-800">
                  Not now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}