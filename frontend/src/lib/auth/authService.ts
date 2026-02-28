/**
 * Authentication Service
 * 
 * Provides a unified interface for authentication that automatically
 * switches between Firebase and Mock Auth based on configuration.
 */

import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../../firebase.config'
import { mockAuth, shouldUseMockAuth } from './mockAuth'

export interface AuthUser {
  uid: string;
  email: string;
  name?: string;
}

/**
 * Sign up with email and password
 */
export async function signUp(email: string, password: string, name: string): Promise<AuthUser> {
  if (shouldUseMockAuth()) {
    console.log('[AUTH SERVICE] Using mock authentication')
    const mockUser = await mockAuth.signup(email, password, name)
    return {
      uid: mockUser.uid,
      email: mockUser.email,
      name: mockUser.name
    }
  }

  // Create Firebase Auth user
  const userCredential = await createUserWithEmailAndPassword(auth, email, password)
  const user = userCredential.user

  // Create Firestore profile document
  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    name: name,
    email: email,
    avatar: '',
    bio: '',
    createdAt: serverTimestamp()
  })

  console.log('[AUTH SERVICE] Created Firestore profile for user:', user.uid)

  return {
    uid: user.uid,
    email: user.email!,
    name
  }
}

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<AuthUser> {
  if (shouldUseMockAuth()) {
    console.log('[AUTH SERVICE] Using mock authentication')
    const mockUser = await mockAuth.login(email, password)
    return {
      uid: mockUser.uid,
      email: mockUser.email,
      name: mockUser.name
    }
  }

  const userCredential = await signInWithEmailAndPassword(auth, email, password)
  return {
    uid: userCredential.user.uid,
    email: userCredential.user.email!
  }
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
  if (shouldUseMockAuth()) {
    console.log('[AUTH SERVICE] Using mock authentication')
    await mockAuth.logout()
    return
  }

  await firebaseSignOut(auth)
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (shouldUseMockAuth()) {
    console.log('[AUTH SERVICE] Using mock authentication')
    await mockAuth.sendPasswordResetEmail(email)
    return
  }

  await firebaseSendPasswordResetEmail(auth, email)
}

/**
 * Listen to auth state changes
 */
export function onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void {
  if (shouldUseMockAuth()) {
    console.log('[AUTH SERVICE] Using mock authentication')
    return mockAuth.onAuthStateChanged((mockUser) => {
      if (mockUser) {
        callback({
          uid: mockUser.uid,
          email: mockUser.email,
          name: mockUser.name
        })
      } else {
        callback(null)
      }
    })
  }

  return firebaseOnAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
    if (firebaseUser) {
      callback({
        uid: firebaseUser.uid,
        email: firebaseUser.email!
      })
    } else {
      callback(null)
    }
  })
}

/**
 * Get current user
 */
export function getCurrentUser(): AuthUser | null {
  if (shouldUseMockAuth()) {
    const mockUser = mockAuth.getCurrentUser()
    if (mockUser) {
      return {
        uid: mockUser.uid,
        email: mockUser.email,
        name: mockUser.name
      }
    }
    return null
  }

  const firebaseUser = auth.currentUser
  if (firebaseUser) {
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email!
    }
  }
  return null
}
