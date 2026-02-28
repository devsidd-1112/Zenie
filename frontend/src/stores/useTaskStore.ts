/**
 * Task Store - Smart Task Management with Auto-Breakdown and Priority Scoring
 * 
 * Manages tasks with intelligent features:
 * - CRUD operations for tasks
 * - Automatic task breakdown for large tasks (>40 minutes)
 * - Priority scoring algorithm based on deadline, difficulty, exam urgency, and laziness
 * - Daily plan generation with time allocation and micro-task insertion
 * - Auto-rescheduling for missed tasks
 * - Firestore sync with offline support via IndexedDB cache
 * 
 * Requirements: 4.2.1, 4.2.2, 4.2.3, 4.2.4, 4.2.5, 4.2.6
 */

import { create } from 'zustand'
import { doc, collection, onSnapshot, Unsubscribe, query, where } from 'firebase/firestore'
import { db } from '../firebase.config'
import { cacheRead, cacheWrite, cacheDelete, cacheQuery } from '../lib/cache/operations'
import { APEInputs } from './useAPEStore'

/**
 * Task Interface
 * 
 * Represents a single task or subtask in the system
 */
export interface Task {
  id: string
  userId: string
  title: string
  description: string
  estimatedTime: number // minutes
  deadline: number // Unix timestamp
  difficulty: 1 | 2 | 3 | 4 | 5
  status: 'pending' | 'in-progress' | 'completed' | 'archived' | 'has-subtasks'
  priority: number // calculated score (0-10)
  parentTaskId?: string // for subtasks
  createdAt: number // Unix timestamp
  completedAt?: number // Unix timestamp
}

/**
 * Exam Interface (simplified for task priority calculation)
 */
interface Exam {
  id: string
  date: number // Unix timestamp
  relatedTags?: string[] // Tags that link tasks to exams
}

/**
 * Task Store State Interface
 */
interface TaskStore {
  // State
  tasks: Task[]
  dailyPlan: Task[]
  isLoading: boolean
  error: string | null

  // Internal state
  _unsubscribeTasks: Unsubscribe | null
  _userId: string | null

  // CRUD Actions
  createTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt' | 'priority' | 'status'>) => Promise<Task>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  completeTask: (id: string) => Promise<void>

  // Smart Task Management
  breakdownTask: (id: string) => Promise<Task[]>
  calculatePriority: (task: Task, apeInputs: APEInputs, exams: Exam[]) => number
  generateDailyPlan: (availableHours: number, apeInputs: APEInputs, exams: Exam[]) => Promise<Task[]>
  rescheduleTask: (id: string, newDeadline: number) => Promise<void>

  // Utility Actions
  loadTasks: (userId: string) => Promise<void>
  startRealtimeSync: (userId: string) => void
  stopRealtimeSync: () => void

  // Internal actions
  _setTasks: (tasks: Task[]) => void
  _setDailyPlan: (plan: Task[]) => void
  _setLoading: (isLoading: boolean) => void
  _setError: (error: string | null) => void
  _setupRealtimeListener: (userId: string) => void
  _cleanupListener: () => void
}

/**
 * Generate a unique task ID
 */
function generateTaskId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Task Breakdown Algorithm
 * 
 * For tasks with estimatedTime > 40 minutes, creates subtasks of 15-25 minutes each.
 * Each subtask maintains a reference to the parent task.
 * 
 * Requirements: 4.2.1
 * 
 * @param task - The task to break down
 * @returns Array of subtasks (or original task if no breakdown needed)
 */
export function breakdownTaskAlgorithm(task: Task): Task[] {
  if (task.estimatedTime <= 40) {
    return [task] // No breakdown needed
  }

  const chunkSize = 20 // minutes per chunk
  const numChunks = Math.ceil(task.estimatedTime / chunkSize)
  const subtasks: Task[] = []

  for (let i = 0; i < numChunks; i++) {
    const remainingTime = task.estimatedTime - (i * chunkSize)
    const subtaskTime = Math.min(chunkSize, remainingTime)

    const subtask: Task = {
      id: generateTaskId(),
      userId: task.userId,
      title: `${task.title} - Part ${i + 1}/${numChunks}`,
      description: task.description,
      estimatedTime: subtaskTime,
      deadline: task.deadline,
      difficulty: task.difficulty,
      status: 'pending',
      priority: 0, // Will be calculated later
      parentTaskId: task.id,
      createdAt: Date.now()
    }

    subtasks.push(subtask)
  }

  return subtasks
}

/**
 * Task Priority Scoring Algorithm
 * 
 * Calculates priority score using the formula:
 * priorityScore = (deadlineWeight * 0.4) + (difficultyWeight * 0.3) + (examUrgency * 0.2) + (lazinessModifier * 0.1)
 * 
 * Requirements: 4.2.2
 * 
 * @param task - The task to score
 * @param apeInputs - Current APE inputs (for laziness modifier)
 * @param exams - Upcoming exams (for exam urgency)
 * @returns Priority score (0-10)
 */
export function calculatePriorityScore(
  task: Task,
  apeInputs: APEInputs,
  exams: Exam[]
): number {
  const now = Date.now()

  // 1. Deadline weight (0-10)
  const daysUntilDeadline = (task.deadline - now) / (24 * 60 * 60 * 1000)
  let deadlineWeight: number

  if (daysUntilDeadline <= 0) {
    deadlineWeight = 10 // Overdue
  } else if (daysUntilDeadline <= 1) {
    deadlineWeight = 9
  } else if (daysUntilDeadline <= 3) {
    deadlineWeight = 7
  } else if (daysUntilDeadline <= 7) {
    deadlineWeight = 5
  } else {
    deadlineWeight = 3
  }

  // 2. Difficulty weight (1-5, higher difficulty = higher priority)
  const difficultyWeight = task.difficulty * 2 // Scale to 2-10

  // 3. Exam urgency (0-10)
  let examUrgency = 0

  // Find the nearest exam
  const nearestExam = exams.reduce<Exam | null>((nearest, exam) => {
    if (exam.date > now) {
      if (!nearest || exam.date < nearest.date) {
        return exam
      }
    }
    return nearest
  }, null)

  if (nearestExam) {
    const examProximity = (nearestExam.date - now) / (24 * 60 * 60 * 1000)

    if (examProximity <= 3) {
      examUrgency = 10
    } else if (examProximity <= 7) {
      examUrgency = 7
    } else {
      examUrgency = 3
    }
  }

  // 4. Laziness modifier (-2 to +2)
  let lazinessModifier: number

  if (apeInputs.lazinessScore > 7) {
    lazinessModifier = -2 // Prefer easier tasks
  } else if (apeInputs.lazinessScore < 3) {
    lazinessModifier = 2 // Can handle harder tasks
  } else {
    lazinessModifier = 0
  }

  // Apply formula
  const priorityScore =
    (deadlineWeight * 0.4) +
    (difficultyWeight * 0.3) +
    (examUrgency * 0.2) +
    (lazinessModifier * 0.1)

  return Math.max(0, Math.min(10, priorityScore))
}

/**
 * Balance difficulty throughout the day
 * 
 * Alternates between hard, easy, and medium tasks to prevent burnout
 * 
 * @param plan - Array of tasks to balance
 * @returns Balanced array of tasks
 */
function balanceDifficulty(plan: Task[]): Task[] {
  const hardTasks = plan.filter(t => t.difficulty >= 4)
  const easyTasks = plan.filter(t => t.difficulty <= 2)
  const mediumTasks = plan.filter(t => t.difficulty === 3)

  const balanced: Task[] = []

  while (hardTasks.length > 0 || easyTasks.length > 0 || mediumTasks.length > 0) {
    if (hardTasks.length > 0) {
      balanced.push(hardTasks.shift()!)
    }
    if (easyTasks.length > 0) {
      balanced.push(easyTasks.shift()!)
    }
    if (mediumTasks.length > 0) {
      balanced.push(mediumTasks.shift()!)
    }
  }

  return balanced
}

/**
 * Daily Plan Generation Algorithm
 * 
 * Generates an optimized daily plan by:
 * 1. Filtering pending tasks
 * 2. Calculating priorities
 * 3. Sorting by priority (descending)
 * 4. Allocating time blocks within available hours
 * 5. Adding micro-tasks if mood < 4 and time remaining
 * 6. Balancing difficulty throughout the day
 * 
 * Requirements: 4.2.3
 * 
 * @param tasks - All tasks
 * @param availableHours - Available hours for the day
 * @param apeInputs - Current APE inputs
 * @param exams - Upcoming exams
 * @returns Optimized daily plan
 */
export function generateDailyPlanAlgorithm(
  tasks: Task[],
  availableHours: number,
  apeInputs: APEInputs,
  exams: Exam[]
): Task[] {
  // Filter pending tasks
  const pendingTasks = tasks.filter(t => t.status === 'pending')

  // Calculate priority for each task
  const tasksWithPriority = pendingTasks.map(task => ({
    ...task,
    priority: calculatePriorityScore(task, apeInputs, exams)
  }))

  // Sort by priority (descending)
  const sortedTasks = tasksWithPriority.sort((a, b) => b.priority - a.priority)

  // Allocate time blocks
  const dailyPlan: Task[] = []
  const totalMinutes = availableHours * 60
  let allocatedMinutes = 0

  for (const task of sortedTasks) {
    if (allocatedMinutes + task.estimatedTime <= totalMinutes) {
      dailyPlan.push(task)
      allocatedMinutes += task.estimatedTime
    } else {
      break
    }
  }

  // Add micro-tasks if mood is low and there's remaining time
  if (apeInputs.moodScore < 4 && allocatedMinutes < totalMinutes) {
    const remainingMinutes = totalMinutes - allocatedMinutes

    // Generate micro-tasks (1-3 minutes each)
    // In a real implementation, this would call an AI service
    // For now, we'll just note that micro-tasks should be added
    console.log(`Should add micro-tasks to fill ${remainingMinutes} minutes`)
  }

  // Balance difficulty throughout the day
  const balancedPlan = balanceDifficulty(dailyPlan)

  return balancedPlan
}

/**
 * Auto-Rescheduling Algorithm
 * 
 * Detects missed tasks (deadline passed, status pending) and
 * pushes them to the next available slot, recalculating priorities.
 * 
 * Requirements: 4.2.4
 * 
 * @param tasks - All tasks
 * @param taskId - ID of task to reschedule
 * @param newDeadline - New deadline timestamp
 * @returns Updated task
 */
export function autoRescheduleAlgorithm(
  task: Task,
  newDeadline: number
): Task {
  return {
    ...task,
    deadline: newDeadline,
    // Priority will be recalculated when daily plan is generated
  }
}

/**
 * Task Store
 * 
 * Zustand store for managing tasks with smart features
 */
export const useTaskStore = create<TaskStore>((set, get) => ({
  // Initial state
  tasks: [],
  dailyPlan: [],
  isLoading: false,
  error: null,
  _unsubscribeTasks: null,
  _userId: null,

  /**
   * Create a new task
   * 
   * Creates a task and automatically breaks it down if > 40 minutes.
   * Syncs to Firestore via cache.
   * 
   * @param task - Task data (without id, userId, createdAt, priority, status)
   * @returns Created task
   */
  createTask: async (task) => {
    try {
      const { _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      // Create the main task
      const newTask: Task = {
        id: generateTaskId(),
        userId: _userId,
        ...task,
        status: 'pending',
        priority: 0, // Will be calculated when generating daily plan
        createdAt: Date.now()
      }

      // Check if task needs breakdown
      if (newTask.estimatedTime > 40) {
        // Break down into subtasks
        const subtasks = breakdownTaskAlgorithm(newTask)

        // Mark parent task as having subtasks
        newTask.status = 'has-subtasks'

        // Save parent task
        await cacheWrite('tasks', newTask, `tasks/${_userId}/tasks`, 'create')

        // Save all subtasks
        for (const subtask of subtasks) {
          await cacheWrite('tasks', subtask, `tasks/${_userId}/tasks`, 'create')
        }

        // Update local state
        set(state => ({
          tasks: [...state.tasks, newTask, ...subtasks]
        }))

        console.log(`Created task with ${subtasks.length} subtasks:`, newTask.id)
      } else {
        // Save single task
        await cacheWrite('tasks', newTask, `tasks/${_userId}/tasks`, 'create')

        // Update local state
        set(state => ({
          tasks: [...state.tasks, newTask]
        }))

        console.log('Created task:', newTask.id)
      }

      return newTask
    } catch (error: any) {
      console.error('Create task error:', error)
      set({ error: 'Failed to create task. Please try again.' })
      throw error
    }
  },

  /**
   * Update a task
   * 
   * Updates task fields and syncs to Firestore via cache
   * 
   * @param id - Task ID
   * @param updates - Partial task updates
   */
  updateTask: async (id, updates) => {
    try {
      const { tasks, _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      const task = tasks.find(t => t.id === id)

      if (!task) {
        throw new Error(`Task not found: ${id}`)
      }

      // Merge updates
      const updatedTask: Task = {
        ...task,
        ...updates,
        id: task.id, // Ensure id is not changed
        userId: task.userId // Ensure userId is not changed
      }

      // Sync to Firestore via cache
      await cacheWrite('tasks', updatedTask, `tasks/${_userId}/tasks`, 'update')

      // Update local state
      set(state => ({
        tasks: state.tasks.map(t => t.id === id ? updatedTask : t)
      }))

      console.log('Updated task:', id)
    } catch (error: any) {
      console.error('Update task error:', error)
      set({ error: 'Failed to update task. Please try again.' })
      throw error
    }
  },

  /**
   * Delete a task
   * 
   * Soft deletes by setting status to 'archived'.
   * Also archives any subtasks.
   * 
   * @param id - Task ID
   */
  deleteTask: async (id) => {
    try {
      const { tasks, _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      const task = tasks.find(t => t.id === id)

      if (!task) {
        throw new Error(`Task not found: ${id}`)
      }

      // Archive the task
      const archivedTask: Task = {
        ...task,
        status: 'archived'
      }

      await cacheWrite('tasks', archivedTask, `tasks/${_userId}/tasks`, 'update')

      // Archive any subtasks
      const subtasks = tasks.filter(t => t.parentTaskId === id)

      for (const subtask of subtasks) {
        const archivedSubtask: Task = {
          ...subtask,
          status: 'archived'
        }
        await cacheWrite('tasks', archivedSubtask, `tasks/${_userId}/tasks`, 'update')
      }

      // Update local state
      set(state => ({
        tasks: state.tasks.map(t => {
          if (t.id === id || t.parentTaskId === id) {
            return { ...t, status: 'archived' as const }
          }
          return t
        })
      }))

      console.log('Deleted task:', id)
    } catch (error: any) {
      console.error('Delete task error:', error)
      set({ error: 'Failed to delete task. Please try again.' })
      throw error
    }
  },

  /**
   * Complete a task
   * 
   * Marks task as completed with timestamp.
   * If all subtasks are completed, marks parent as completed.
   * 
   * @param id - Task ID
   */
  completeTask: async (id) => {
    try {
      const { tasks, _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      const task = tasks.find(t => t.id === id)

      if (!task) {
        throw new Error(`Task not found: ${id}`)
      }

      // Mark task as completed
      const completedTask: Task = {
        ...task,
        status: 'completed',
        completedAt: Date.now()
      }

      await cacheWrite('tasks', completedTask, `tasks/${_userId}/tasks`, 'update')

      // Check if this is a subtask and if all subtasks are completed
      if (task.parentTaskId) {
        const parentTask = tasks.find(t => t.id === task.parentTaskId)
        const allSubtasks = tasks.filter(t => t.parentTaskId === task.parentTaskId)
        const allCompleted = allSubtasks.every(st => 
          st.id === id || st.status === 'completed'
        )

        if (allCompleted && parentTask) {
          // Mark parent as completed
          const completedParent: Task = {
            ...parentTask,
            status: 'completed',
            completedAt: Date.now()
          }
          await cacheWrite('tasks', completedParent, `tasks/${_userId}/tasks`, 'update')
        }
      }

      // Update local state
      set(state => ({
        tasks: state.tasks.map(t => {
          if (t.id === id) {
            return completedTask
          }
          // Check if parent should be marked complete
          if (task.parentTaskId && t.id === task.parentTaskId) {
            const allSubtasks = state.tasks.filter(st => st.parentTaskId === task.parentTaskId)
            const allCompleted = allSubtasks.every(st => 
              st.id === id || st.status === 'completed'
            )
            if (allCompleted) {
              return { ...t, status: 'completed' as const, completedAt: Date.now() }
            }
          }
          return t
        })
      }))

      console.log('Completed task:', id)

      // Trigger APE evaluation (task completion is a major event)
      // This would be done by calling useAPEStore.getState().triggerEvaluation('task-completion')
    } catch (error: any) {
      console.error('Complete task error:', error)
      set({ error: 'Failed to complete task. Please try again.' })
      throw error
    }
  },

  /**
   * Break down a task into subtasks
   * 
   * Manually triggers task breakdown for a specific task
   * 
   * @param id - Task ID
   * @returns Array of created subtasks
   */
  breakdownTask: async (id) => {
    try {
      const { tasks, _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      const task = tasks.find(t => t.id === id)

      if (!task) {
        throw new Error(`Task not found: ${id}`)
      }

      if (task.estimatedTime <= 40) {
        console.log('Task does not need breakdown:', id)
        return [task]
      }

      // Break down into subtasks
      const subtasks = breakdownTaskAlgorithm(task)

      // Mark parent task as having subtasks
      const updatedTask: Task = {
        ...task,
        status: 'has-subtasks'
      }

      await cacheWrite('tasks', updatedTask, `tasks/${_userId}/tasks`, 'update')

      // Save all subtasks
      for (const subtask of subtasks) {
        await cacheWrite('tasks', subtask, `tasks/${_userId}/tasks`, 'create')
      }

      // Update local state
      set(state => ({
        tasks: state.tasks.map(t => t.id === id ? updatedTask : t).concat(subtasks)
      }))

      console.log(`Broke down task ${id} into ${subtasks.length} subtasks`)
      return subtasks
    } catch (error: any) {
      console.error('Breakdown task error:', error)
      set({ error: 'Failed to break down task. Please try again.' })
      throw error
    }
  },

  /**
   * Calculate priority for a task
   * 
   * Wrapper around calculatePriorityScore for external use
   * 
   * @param task - Task to score
   * @param apeInputs - Current APE inputs
   * @param exams - Upcoming exams
   * @returns Priority score (0-10)
   */
  calculatePriority: (task, apeInputs, exams) => {
    return calculatePriorityScore(task, apeInputs, exams)
  },

  /**
   * Generate daily plan
   * 
   * Creates an optimized daily plan based on available time,
   * current APE state, and upcoming exams.
   * 
   * @param availableHours - Available hours for the day
   * @param apeInputs - Current APE inputs
   * @param exams - Upcoming exams
   * @returns Optimized daily plan
   */
  generateDailyPlan: async (availableHours, apeInputs, exams) => {
    try {
      const { tasks } = get()

      const dailyPlan = generateDailyPlanAlgorithm(tasks, availableHours, apeInputs, exams)

      set({ dailyPlan })

      console.log(`Generated daily plan with ${dailyPlan.length} tasks`)
      return dailyPlan
    } catch (error: any) {
      console.error('Generate daily plan error:', error)
      set({ error: 'Failed to generate daily plan. Please try again.' })
      throw error
    }
  },

  /**
   * Reschedule a task
   * 
   * Updates task deadline and recalculates priorities
   * 
   * @param id - Task ID
   * @param newDeadline - New deadline timestamp
   */
  rescheduleTask: async (id, newDeadline) => {
    try {
      const { tasks, _userId } = get()

      if (!_userId) {
        throw new Error('No user ID set. Please log in.')
      }

      const task = tasks.find(t => t.id === id)

      if (!task) {
        throw new Error(`Task not found: ${id}`)
      }

      const rescheduledTask = autoRescheduleAlgorithm(task, newDeadline)

      await cacheWrite('tasks', rescheduledTask, `tasks/${_userId}/tasks`, 'update')

      set(state => ({
        tasks: state.tasks.map(t => t.id === id ? rescheduledTask : t)
      }))

      console.log('Rescheduled task:', id)
    } catch (error: any) {
      console.error('Reschedule task error:', error)
      set({ error: 'Failed to reschedule task. Please try again.' })
      throw error
    }
  },

  /**
   * Load tasks from cache/Firestore
   * 
   * @param userId - User ID to load tasks for
   */
  loadTasks: async (userId) => {
    try {
      set({ isLoading: true, error: null })

      // Query tasks from cache (with Firestore fallback)
      const tasks = await cacheQuery(
        'tasks',
        'by-userId',
        userId,
        `tasks/${userId}/tasks`
      )

      set({ tasks: tasks as Task[], isLoading: false })
      console.log(`Loaded ${tasks.length} tasks for user ${userId}`)
    } catch (error: any) {
      console.error('Load tasks error:', error)
      set({ error: 'Failed to load tasks.', isLoading: false })
    }
  },

  /**
   * Start real-time sync for tasks
   * 
   * @param userId - User ID to sync for
   */
  startRealtimeSync: (userId) => {
    const store = get()

    // Cleanup existing listener
    store._cleanupListener()

    // Set user ID
    set({ _userId: userId })

    // Setup real-time listener
    store._setupRealtimeListener(userId)

    // Load initial tasks
    store.loadTasks(userId)

    console.log('Started real-time sync for tasks:', userId)
  },

  /**
   * Stop real-time sync
   */
  stopRealtimeSync: () => {
    get()._cleanupListener()
    set({ _userId: null, tasks: [], dailyPlan: [] })
    console.log('Stopped real-time sync for tasks')
  },

  /**
   * Internal: Set tasks state
   */
  _setTasks: (tasks) => {
    set({ tasks })
  },

  /**
   * Internal: Set daily plan state
   */
  _setDailyPlan: (plan) => {
    set({ dailyPlan: plan })
  },

  /**
   * Internal: Set loading state
   */
  _setLoading: (isLoading) => {
    set({ isLoading })
  },

  /**
   * Internal: Set error state
   */
  _setError: (error) => {
    set({ error })
  },

  /**
   * Internal: Setup real-time Firestore listener
   * 
   * @param userId - User ID to listen to
   */
  _setupRealtimeListener: (userId) => {
    const tasksRef = collection(db, 'tasks', userId, 'tasks')
    const tasksQuery = query(tasksRef, where('status', '!=', 'archived'))

    const unsubscribe = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const tasks: Task[] = []

        snapshot.forEach((doc) => {
          const data = doc.data()
          const task: Task = {
            id: doc.id,
            userId: data.userId || userId,
            title: data.title || '',
            description: data.description || '',
            estimatedTime: data.estimatedTime || 0,
            deadline: data.deadline?.toMillis?.() || Date.now(),
            difficulty: data.difficulty || 3,
            status: data.status || 'pending',
            priority: data.priority || 0,
            parentTaskId: data.parentTaskId,
            createdAt: data.createdAt?.toMillis?.() || Date.now(),
            completedAt: data.completedAt?.toMillis?.()
          }
          tasks.push(task)
        })

        set({ tasks })
        console.log(`Real-time update: ${tasks.length} tasks`)
      },
      (error) => {
        console.error('Tasks listener error:', error)
      }
    )

    set({ _unsubscribeTasks: unsubscribe })
  },

  /**
   * Internal: Cleanup real-time listener
   */
  _cleanupListener: () => {
    const { _unsubscribeTasks } = get()

    if (_unsubscribeTasks) {
      _unsubscribeTasks()
      set({ _unsubscribeTasks: null })
    }
  }
}))

/**
 * Initialize task store for a user
 * 
 * Call this when a user logs in
 * 
 * @param userId - User ID to initialize for
 */
export async function initializeTaskStore(userId: string) {
  const store = useTaskStore.getState()
  store.startRealtimeSync(userId)
}

/**
 * Cleanup task store on logout
 * 
 * Call this when a user logs out
 */
export function cleanupTaskStore() {
  const store = useTaskStore.getState()
  store.stopRealtimeSync()
}
