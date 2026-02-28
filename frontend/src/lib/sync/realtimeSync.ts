/**
 * Real-Time Sync Utilities
 * 
 * Manages Firestore real-time listeners for all stores
 * Automatically updates Zustand stores when Firestore data changes
 */

import { onSnapshot, collection, doc, query, where, orderBy, Unsubscribe } from 'firebase/firestore'
import { db } from '../../firebase.config'
import { useUserStore } from '../../stores/useUserStore'
import { useAPEStore } from '../../stores/useAPEStore'
import { useTaskStore } from '../../stores/useTaskStore'
import { useFocusStore } from '../../stores/useFocusStore'
import { useCANEStore } from '../../stores/useCANEStore'
import { useExamStore } from '../../stores/useExamStore'
import { useDiaryStore } from '../../stores/useDiaryStore'
import { useAnalyticsStore } from '../../stores/useAnalyticsStore'
import { useAttendanceStore } from '../../stores/useAttendanceStore'
import { useNotesStore } from '../../stores/useNotesStore'

// Store all unsubscribe functions
const unsubscribers: Unsubscribe[] = []

/**
 * Set up real-time listener for user profile and preferences
 */
export function setupUserListener(userId: string): Unsubscribe {
  const userDocRef = doc(db, 'users', userId)
  
  const unsubscribe = onSnapshot(userDocRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data()
      const userStore = useUserStore.getState()
      
      // Update profile if changed
      if (data.profile) {
        userStore._setProfile(data.profile)
      }
      
      // Update preferences if changed
      if (data.preferences) {
        userStore._setPreferences(data.preferences)
      }
      
      console.log('User data synced from Firestore')
    }
  }, (error) => {
    console.error('Error listening to user data:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for APE state
 */
export function setupAPEListener(userId: string): Unsubscribe {
  const apeDocRef = doc(db, 'apeState', userId)
  
  const unsubscribe = onSnapshot(apeDocRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data()
      const apeStore = useAPEStore.getState()
      
      // Update APE state directly
      apeStore._setState(data as any)
      
      console.log('APE state synced from Firestore')
    }
  }, (error) => {
    console.error('Error listening to APE state:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for tasks
 */
export function setupTasksListener(userId: string): Unsubscribe {
  const tasksCollectionRef = collection(db, 'tasks', userId, 'tasks')
  const tasksQuery = query(tasksCollectionRef, orderBy('createdAt', 'desc'))
  
  const unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
    const tasks = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    const taskStore = useTaskStore.getState()
    taskStore._setTasks(tasks as any)
    
    console.log(`Tasks synced from Firestore: ${tasks.length} tasks`)
  }, (error) => {
    console.error('Error listening to tasks:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for focus sessions
 */
export function setupFocusListener(userId: string): Unsubscribe {
  const focusCollectionRef = collection(db, 'focusSessions', userId, 'sessions')
  const focusQuery = query(focusCollectionRef, orderBy('startTime', 'desc'))
  
  const unsubscribe = onSnapshot(focusQuery, (snapshot) => {
    const sessions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    const focusStore = useFocusStore.getState()
    focusStore._setSessions(sessions as any)
    
    console.log(`Focus sessions synced from Firestore: ${sessions.length} sessions`)
  }, (error) => {
    console.error('Error listening to focus sessions:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for CANE events
 */
export function setupCANEListener(userId: string): Unsubscribe {
  const nudgesCollectionRef = collection(db, 'nudges', userId, 'events')
  const nudgesQuery = query(nudgesCollectionRef, orderBy('timestamp', 'desc'))
  
  const unsubscribe = onSnapshot(nudgesQuery, (snapshot) => {
    const nudges = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update CANE store state directly
    useCANEStore.setState({ nudgeHistory: nudges as any })
    
    console.log(`CANE nudges synced from Firestore: ${nudges.length} nudges`)
  }, (error) => {
    console.error('Error listening to CANE nudges:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for exams
 */
export function setupExamsListener(userId: string): Unsubscribe {
  const examsCollectionRef = collection(db, 'exams', userId, 'exams')
  const examsQuery = query(examsCollectionRef, orderBy('date', 'asc'))
  
  const unsubscribe = onSnapshot(examsQuery, (snapshot) => {
    const exams = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update exam store state directly
    useExamStore.setState({ exams: exams as any })
    
    console.log(`Exams synced from Firestore: ${exams.length} exams`)
  }, (error) => {
    console.error('Error listening to exams:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for diary entries
 */
export function setupDiaryListener(userId: string): Unsubscribe {
  const diaryCollectionRef = collection(db, 'diary', userId, 'entries')
  const diaryQuery = query(diaryCollectionRef, orderBy('createdAt', 'desc'))
  
  const unsubscribe = onSnapshot(diaryQuery, (snapshot) => {
    const entries = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update diary store state directly
    useDiaryStore.setState({ entries: entries as any })
    
    console.log(`Diary entries synced from Firestore: ${entries.length} entries`)
  }, (error) => {
    console.error('Error listening to diary entries:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for analytics
 */
export function setupAnalyticsListener(userId: string): Unsubscribe {
  const analyticsCollectionRef = collection(db, 'analytics', userId, 'daily')
  const analyticsQuery = query(analyticsCollectionRef, orderBy('date', 'desc'))
  
  const unsubscribe = onSnapshot(analyticsQuery, (snapshot) => {
    const dailyData = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update analytics store state directly
    useAnalyticsStore.setState({ dailyData: dailyData as any })
    
    console.log(`Analytics synced from Firestore: ${dailyData.length} days`)
  }, (error) => {
    console.error('Error listening to analytics:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for attendance/subjects
 */
export function setupAttendanceListener(userId: string): Unsubscribe {
  const subjectsCollectionRef = collection(db, 'subjects', userId, 'subjects')
  
  const unsubscribe = onSnapshot(subjectsCollectionRef, (snapshot) => {
    const subjects = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update attendance store state directly
    useAttendanceStore.setState({ subjects: subjects as any })
    
    console.log(`Subjects synced from Firestore: ${subjects.length} subjects`)
  }, (error) => {
    console.error('Error listening to subjects:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up real-time listener for notes
 */
export function setupNotesListener(userId: string): Unsubscribe {
  const notesCollectionRef = collection(db, 'notes', userId, 'notes')
  const notesQuery = query(notesCollectionRef, orderBy('updatedAt', 'desc'))
  
  const unsubscribe = onSnapshot(notesQuery, (snapshot) => {
    const notes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // Update notes store state directly
    useNotesStore.setState({ notes: notes as any })
    
    console.log(`Notes synced from Firestore: ${notes.length} notes`)
  }, (error) => {
    console.error('Error listening to notes:', error)
  })
  
  unsubscribers.push(unsubscribe)
  return unsubscribe
}

/**
 * Set up all real-time listeners for a user
 */
export function setupAllListeners(userId: string): void {
  console.log('Setting up real-time Firestore listeners for user:', userId)
  
  setupUserListener(userId)
  setupAPEListener(userId)
  setupTasksListener(userId)
  setupFocusListener(userId)
  setupCANEListener(userId)
  setupExamsListener(userId)
  setupDiaryListener(userId)
  setupAnalyticsListener(userId)
  setupAttendanceListener(userId)
  setupNotesListener(userId)
  
  console.log('All real-time listeners set up successfully')
}

/**
 * Clean up all listeners
 */
export function cleanupAllListeners(): void {
  console.log('Cleaning up real-time Firestore listeners')
  
  unsubscribers.forEach(unsubscribe => {
    try {
      unsubscribe()
    } catch (error) {
      console.error('Error unsubscribing listener:', error)
    }
  })
  
  // Clear the array
  unsubscribers.length = 0
  
  console.log('All listeners cleaned up')
}
