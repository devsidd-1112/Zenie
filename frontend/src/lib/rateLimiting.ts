/**
 * Rate Limiting Utilities
 * 
 * Provides rate limiting for APE evaluation, AI requests, and other operations
 * to prevent excessive API calls and ensure optimal performance.
 */

/**
 * Rate Limiter Class
 * 
 * Generic rate limiter with configurable limits and time windows
 */
export class RateLimiter {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly timeWindow: number; // in milliseconds

  constructor(maxRequests: number, timeWindowMs: number) {
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindowMs;
  }

  /**
   * Check if request is allowed
   */
  canMakeRequest(): boolean {
    const now = Date.now();
    
    // Remove old requests outside the time window
    this.requests = this.requests.filter(timestamp => now - timestamp < this.timeWindow);
    
    return this.requests.length < this.maxRequests;
  }

  /**
   * Record a request
   */
  recordRequest(): void {
    this.requests.push(Date.now());
  }

  /**
   * Get remaining requests
   */
  getRemainingRequests(): number {
    const now = Date.now();
    this.requests = this.requests.filter(timestamp => now - timestamp < this.timeWindow);
    return Math.max(0, this.maxRequests - this.requests.length);
  }

  /**
   * Get time until next request is allowed
   */
  getTimeUntilNextRequest(): number {
    if (this.canMakeRequest()) return 0;
    
    const now = Date.now();
    const oldestRequest = Math.min(...this.requests);
    return Math.max(0, this.timeWindow - (now - oldestRequest));
  }

  /**
   * Reset the rate limiter
   */
  reset(): void {
    this.requests = [];
  }
}

/**
 * APE Evaluation Rate Limiter
 * 
 * Enforces 15-minute cooldown between APE evaluations
 */
export class APERateLimiter {
  private lastEvaluation: number = 0;
  private readonly cooldownMs: number = 15 * 60 * 1000; // 15 minutes

  /**
   * Check if APE evaluation is allowed
   */
  canEvaluate(): boolean {
    const now = Date.now();
    return now - this.lastEvaluation >= this.cooldownMs;
  }

  /**
   * Record an APE evaluation
   */
  recordEvaluation(): void {
    this.lastEvaluation = Date.now();
  }

  /**
   * Get time until next evaluation is allowed (in milliseconds)
   */
  getTimeUntilNextEvaluation(): number {
    const now = Date.now();
    const timeSinceLastEval = now - this.lastEvaluation;
    return Math.max(0, this.cooldownMs - timeSinceLastEval);
  }

  /**
   * Get time until next evaluation (formatted)
   */
  getFormattedTimeUntilNext(): string {
    const ms = this.getTimeUntilNextEvaluation();
    const minutes = Math.ceil(ms / (60 * 1000));
    
    if (minutes === 0) return 'now';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  }

  /**
   * Reset the rate limiter
   */
  reset(): void {
    this.lastEvaluation = 0;
  }
}

/**
 * AI Request Rate Limiter
 * 
 * Enforces 50 requests per hour limit for AI assistant
 */
export class AIRateLimiter extends RateLimiter {
  constructor() {
    super(50, 60 * 60 * 1000); // 50 requests per hour
  }

  /**
   * Get formatted message about rate limit status
   */
  getRateLimitMessage(): string {
    const remaining = this.getRemainingRequests();
    
    if (remaining === 0) {
      const timeUntil = this.getTimeUntilNextRequest();
      const minutes = Math.ceil(timeUntil / (60 * 1000));
      return `Rate limit reached. Please wait ${minutes} minute${minutes !== 1 ? 's' : ''} before trying again.`;
    }
    
    if (remaining <= 5) {
      return `You have ${remaining} AI request${remaining !== 1 ? 's' : ''} remaining this hour.`;
    }
    
    return '';
  }
}

/**
 * Global Rate Limiters
 */
export const apeRateLimiter = new APERateLimiter();
export const aiRateLimiter = new AIRateLimiter();

/**
 * Debounce Function
 * 
 * Delays execution until after a specified time has elapsed since the last call
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return function(...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
    }, waitMs);
  };
}

/**
 * Throttle Function
 * 
 * Ensures a function is called at most once per specified time period
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limitMs: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;

  return function(...args: Parameters<T>) {
    const now = Date.now();

    if (now - lastCall >= limitMs) {
      lastCall = now;
      func(...args);
    }
  };
}

/**
 * Request Queue
 * 
 * Queues requests and processes them with rate limiting
 */
export class RequestQueue<T> {
  private queue: Array<() => Promise<T>> = [];
  private processing = false;
  private readonly rateLimiter: RateLimiter;

  constructor(maxRequests: number, timeWindowMs: number) {
    this.rateLimiter = new RateLimiter(maxRequests, timeWindowMs);
  }

  /**
   * Add request to queue
   */
  async enqueue(request: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await request();
          resolve(result);
          return result;
        } catch (error) {
          reject(error);
          throw error;
        }
      });

      this.processQueue();
    });
  }

  /**
   * Process queued requests
   */
  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) return;

    this.processing = true;

    while (this.queue.length > 0) {
      if (!this.rateLimiter.canMakeRequest()) {
        const waitTime = this.rateLimiter.getTimeUntilNextRequest();
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }

      const request = this.queue.shift();
      if (request) {
        this.rateLimiter.recordRequest();
        try {
          await request();
        } catch (error) {
          console.error('Request queue error:', error);
        }
      }
    }

    this.processing = false;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.queue.length;
  }

  /**
   * Clear queue
   */
  clear(): void {
    this.queue = [];
  }
}
