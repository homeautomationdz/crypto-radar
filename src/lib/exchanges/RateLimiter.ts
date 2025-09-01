import { RateLimiter as IRateLimiter } from '@/types';

export class RateLimiter implements IRateLimiter {
  private requests: number[] = [];
  private maxRequests: number;
  private timeWindow: number; // in milliseconds
  private minDelay: number; // minimum delay between requests in ms

  constructor(maxRequests: number, timeWindowSeconds: number, minDelayMs: number = 100) {
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindowSeconds * 1000;
    this.minDelay = minDelayMs;
  }

  async wait(): Promise<void> {
    const now = Date.now();
    
    // Remove old requests outside the time window
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    
    // If we're at the limit, wait until we can make another request
    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...this.requests);
      const waitTime = this.timeWindow - (now - oldestRequest) + 10; // +10ms buffer
      
      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
        return this.wait(); // Recursive call to check again
      }
    }
    
    // Ensure minimum delay between requests
    if (this.requests.length > 0) {
      const lastRequest = Math.max(...this.requests);
      const timeSinceLastRequest = now - lastRequest;
      
      if (timeSinceLastRequest < this.minDelay) {
        const waitTime = this.minDelay - timeSinceLastRequest;
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    
    // Record this request
    this.requests.push(Date.now());
  }

  canMakeRequest(): boolean {
    const now = Date.now();
    
    // Remove old requests outside the time window
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    
    // Check if we can make a request
    if (this.requests.length >= this.maxRequests) {
      return false;
    }
    
    // Check minimum delay
    if (this.requests.length > 0) {
      const lastRequest = Math.max(...this.requests);
      const timeSinceLastRequest = now - lastRequest;
      return timeSinceLastRequest >= this.minDelay;
    }
    
    return true;
  }

  getDelay(): number {
    const now = Date.now();
    
    // Remove old requests outside the time window
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    
    // If we're at the limit, calculate wait time
    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...this.requests);
      return Math.max(0, this.timeWindow - (now - oldestRequest) + 10);
    }
    
    // Check minimum delay
    if (this.requests.length > 0) {
      const lastRequest = Math.max(...this.requests);
      const timeSinceLastRequest = now - lastRequest;
      return Math.max(0, this.minDelay - timeSinceLastRequest);
    }
    
    return 0;
  }

  reset(): void {
    this.requests = [];
  }

  getStats(): { requestCount: number; oldestRequest: number | null; canMakeRequest: boolean } {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    
    return {
      requestCount: this.requests.length,
      oldestRequest: this.requests.length > 0 ? Math.min(...this.requests) : null,
      canMakeRequest: this.canMakeRequest()
    };
  }
}
