/**
 * Error Handling Utilities
 * 
 * Provides centralized error handling for Firebase operations,
 * AI integration, and other external services.
 */

import { FirebaseError } from 'firebase/app';

/**
 * User-Friendly Error Messages
 */
export const ERROR_MESSAGES = {
  // Auth errors
  'auth/user-not-found': 'No account found with this email. Please check your email or sign up.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-email': 'Invalid email address. Please check and try again.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Please check your connection and try again.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password is too weak. Please use at least 6 characters.',
  
  // Firestore errors
  'permission-denied': 'You don\'t have permission to perform this action.',
  'unavailable': 'Service temporarily unavailable. Please try again.',
  'not-found': 'The requested data was not found.',
  'already-exists': 'This item already exists.',
  'resource-exhausted': 'Too many requests. Please slow down.',
  'failed-precondition': 'Operation cannot be performed in the current state.',
  'aborted': 'Operation was aborted. Please try again.',
  'out-of-range': 'Invalid data range provided.',
  'unimplemented': 'This feature is not yet implemented.',
  'internal': 'Internal server error. Please try again later.',
  'data-loss': 'Data loss detected. Please contact support.',
  'unauthenticated': 'Please log in to continue.',
  
  // Cloud Function errors
  'deadline-exceeded': 'Request timed out. Please try again.',
  'cancelled': 'Operation was cancelled.',
  'unknown': 'An unknown error occurred. Please try again.',
  
  // AI errors
  'rate-limit-exceeded': 'You\'ve reached the request limit. Please wait before trying again.',
  'service-unavailable': 'AI service is temporarily unavailable. Please try again later.',
  
  // Generic errors
  'network-error': 'Network connection error. Please check your internet connection.',
  'offline': 'You\'re currently offline. Changes will sync when you\'re back online.',
  'default': 'Something went wrong. Please try again.'
};

/**
 * Handle Firebase Auth Errors
 * 
 * Converts Firebase auth errors to user-friendly messages
 */
export function handleAuthError(error: any): string {
  if (error instanceof FirebaseError) {
    return ERROR_MESSAGES[error.code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.default;
  }
  
  if (error.code && ERROR_MESSAGES[error.code as keyof typeof ERROR_MESSAGES]) {
    return ERROR_MESSAGES[error.code as keyof typeof ERROR_MESSAGES];
  }
  
  return ERROR_MESSAGES.default;
}

/**
 * Handle Firestore Errors
 * 
 * Converts Firestore errors to user-friendly messages
 */
export function handleFirestoreError(error: any): string {
  if (error instanceof FirebaseError) {
    const code = error.code.replace('firestore/', '');
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.default;
  }
  
  if (error.code) {
    const code = error.code.replace('firestore/', '');
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.default;
  }
  
  return ERROR_MESSAGES.default;
}

/**
 * Handle Cloud Function Errors
 * 
 * Converts Cloud Function errors to user-friendly messages
 */
export function handleCloudFunctionError(error: any): string {
  if (error instanceof FirebaseError) {
    const code = error.code.replace('functions/', '');
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.default;
  }
  
  if (error.code) {
    const code = error.code.replace('functions/', '');
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.default;
  }
  
  // Check for HTTP status codes
  if (error.status === 429) {
    return ERROR_MESSAGES['rate-limit-exceeded'];
  }
  
  if (error.status === 503) {
    return ERROR_MESSAGES['service-unavailable'];
  }
  
  return ERROR_MESSAGES.default;
}

/**
 * Handle AI Integration Errors
 * 
 * Converts AI service errors to user-friendly messages
 */
export function handleAIError(error: any): string {
  // Rate limiting
  if (error.status === 429 || error.code === 'rate-limit-exceeded') {
    return ERROR_MESSAGES['rate-limit-exceeded'];
  }
  
  // Service unavailable
  if (error.status === 503 || error.code === 'service-unavailable') {
    return ERROR_MESSAGES['service-unavailable'];
  }
  
  // Network errors
  if (error.message && error.message.includes('network')) {
    return ERROR_MESSAGES['network-error'];
  }
  
  return ERROR_MESSAGES.default;
}

/**
 * Handle Network Errors
 * 
 * Detects and handles network-related errors
 */
export function handleNetworkError(error: any): string {
  if (!navigator.onLine) {
    return ERROR_MESSAGES.offline;
  }
  
  if (error.message && (
    error.message.includes('network') ||
    error.message.includes('fetch') ||
    error.message.includes('connection')
  )) {
    return ERROR_MESSAGES['network-error'];
  }
  
  return ERROR_MESSAGES.default;
}

/**
 * Log Error
 * 
 * Logs errors for debugging while showing user-friendly messages
 */
export function logError(context: string, error: any, userMessage: string): void {
  console.error(`[${context}]`, {
    error,
    userMessage,
    timestamp: new Date().toISOString(),
    online: navigator.onLine
  });
}

/**
 * Show Error Toast
 * 
 * Helper to display error messages to users
 * (Requires toast library integration)
 */
export function showErrorToast(message: string): void {
  // This would integrate with your toast/notification system
  // For now, we'll just log it
  console.error('Error:', message);
  
  // Example integration with a toast library:
  // toast.error(message);
}

/**
 * Retry Operation
 * 
 * Retries an operation with exponential backoff
 */
export async function retryOperation<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      // Don't retry on certain errors
      if (error instanceof FirebaseError) {
        const nonRetryableCodes = [
          'permission-denied',
          'unauthenticated',
          'invalid-argument',
          'not-found'
        ];
        
        if (nonRetryableCodes.some(code => error.code.includes(code))) {
          throw error;
        }
      }
      
      // Wait before retrying (exponential backoff)
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}

/**
 * Is Retryable Error
 * 
 * Determines if an error should trigger a retry
 */
export function isRetryableError(error: any): boolean {
  if (error instanceof FirebaseError) {
    const retryableCodes = [
      'unavailable',
      'deadline-exceeded',
      'aborted',
      'internal',
      'resource-exhausted'
    ];
    
    return retryableCodes.some(code => error.code.includes(code));
  }
  
  // Network errors are retryable
  if (error.message && error.message.includes('network')) {
    return true;
  }
  
  return false;
}

/**
 * Get Error Context
 * 
 * Extracts useful context from errors for logging
 */
export function getErrorContext(error: any): Record<string, any> {
  return {
    message: error.message || 'Unknown error',
    code: error.code || 'unknown',
    stack: error.stack,
    name: error.name,
    timestamp: Date.now(),
    online: navigator.onLine,
    userAgent: navigator.userAgent
  };
}
