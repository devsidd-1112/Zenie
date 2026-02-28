/**
 * Mock Authentication for Testing
 * 
 * Provides a simple in-memory authentication system for testing
 * when Firebase is not available or configured.
 * 
 * WARNING: This is for DEVELOPMENT/TESTING ONLY!
 * Do NOT use in production.
 */

interface MockUser {
  uid: string;
  email: string;
  name: string;
  password: string; // In real app, this would be hashed
  createdAt: number;
}

class MockAuthService {
  private users: Map<string, MockUser> = new Map();
  private currentUser: MockUser | null = null;
  private authStateListeners: Array<(user: MockUser | null) => void> = [];

  constructor() {
    // Add demo user
    this.users.set('demo@zenie.app', {
      uid: 'demo-user-123',
      email: 'demo@zenie.app',
      name: 'Demo Student',
      password: 'demo123',
      createdAt: Date.now()
    });

    // Load current user from localStorage
    const savedUser = localStorage.getItem('mockAuthUser');
    if (savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
        this.notifyAuthStateChange();
      } catch (e) {
        localStorage.removeItem('mockAuthUser');
      }
    }
  }

  /**
   * Sign up with email and password
   */
  async signup(email: string, password: string, name: string): Promise<MockUser> {
    // Simulate network delay
    await this.delay(500);

    // Check if user already exists
    if (this.users.has(email)) {
      throw new Error('An account with this email already exists.');
    }

    // Validate
    if (password.length < 6) {
      throw new Error('Password is too weak. Use at least 6 characters.');
    }

    // Create user
    const user: MockUser = {
      uid: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      email,
      name,
      password,
      createdAt: Date.now()
    };

    this.users.set(email, user);
    this.currentUser = user;
    
    // Save to localStorage
    localStorage.setItem('mockAuthUser', JSON.stringify(user));
    
    this.notifyAuthStateChange();
    
    return user;
  }

  /**
   * Sign in with email and password
   */
  async login(email: string, password: string): Promise<MockUser> {
    // Simulate network delay
    await this.delay(500);

    const user = this.users.get(email);

    if (!user) {
      throw new Error('No account found with this email.');
    }

    if (user.password !== password) {
      throw new Error('Incorrect password.');
    }

    this.currentUser = user;
    
    // Save to localStorage
    localStorage.setItem('mockAuthUser', JSON.stringify(user));
    
    this.notifyAuthStateChange();
    
    return user;
  }

  /**
   * Sign out
   */
  async logout(): Promise<void> {
    await this.delay(300);
    
    this.currentUser = null;
    localStorage.removeItem('mockAuthUser');
    
    this.notifyAuthStateChange();
  }

  /**
   * Get current user
   */
  getCurrentUser(): MockUser | null {
    return this.currentUser;
  }

  /**
   * Listen to auth state changes
   */
  onAuthStateChanged(callback: (user: MockUser | null) => void): () => void {
    this.authStateListeners.push(callback);
    
    // Immediately call with current state
    callback(this.currentUser);
    
    // Return unsubscribe function
    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  /**
   * Send password reset email (mock)
   */
  async sendPasswordResetEmail(email: string): Promise<void> {
    await this.delay(500);
    
    const user = this.users.get(email);
    if (!user) {
      throw new Error('No account found with this email.');
    }
    
    console.log(`[MOCK AUTH] Password reset email sent to ${email}`);
    console.log(`[MOCK AUTH] In a real app, user would receive an email with reset link`);
  }

  /**
   * Check if mock auth is enabled
   */
  static isEnabled(): boolean {
    return localStorage.getItem('useMockAuth') === 'true';
  }

  /**
   * Enable mock auth
   */
  static enable(): void {
    localStorage.setItem('useMockAuth', 'true');
    console.log('[MOCK AUTH] Mock authentication enabled');
  }

  /**
   * Disable mock auth
   */
  static disable(): void {
    localStorage.removeItem('useMockAuth');
    console.log('[MOCK AUTH] Mock authentication disabled');
  }

  private notifyAuthStateChange(): void {
    this.authStateListeners.forEach(listener => {
      listener(this.currentUser);
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const mockAuth = new MockAuthService();

// Export helper to check if we should use mock auth
export function shouldUseMockAuth(): boolean {
  // Use mock auth if:
  // 1. Explicitly enabled via localStorage, OR
  // 2. Firebase config is invalid/missing
  const explicitlyEnabled = MockAuthService.isEnabled();
  const firebaseConfigMissing = !import.meta.env.VITE_FIREBASE_API_KEY || 
                                 import.meta.env.VITE_FIREBASE_API_KEY === 'demo-api-key' ||
                                 import.meta.env.VITE_FIREBASE_API_KEY.startsWith('AIzaSyDemo');
  
  return explicitlyEnabled || firebaseConfigMissing;
}
