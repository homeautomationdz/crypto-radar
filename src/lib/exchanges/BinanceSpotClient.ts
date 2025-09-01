import axios, { AxiosInstance } from 'axios';
import { ExchangeClient, OHLCV, Ticker, ExchangeInfo } from '@/types';
import { RateLimiter } from './RateLimiter';

export class BinanceSpotClient implements ExchangeClient {
  public readonly name = 'Binance Spot';
  public readonly id = 'binance_spot';
  
  private client: AxiosInstance;
  private rateLimiter: RateLimiter;
  private baseUrl = 'https://api.binance.com';
  
  constructor(apiKey?: string, _secretKey?: string) {
    // Binance allows 1200 requests per minute for spot trading
    // We'll be conservative with 800 requests per minute (13.3 per second)
    this.rateLimiter = new RateLimiter(800, 60, 75); // 75ms minimum delay
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000, // Increased to 30 seconds
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { 'X-MBX-APIKEY': apiKey })
      }
    });

    // Add request interceptor for rate limiting
    this.client.interceptors.request.use(async (config) => {
      await this.rateLimiter.wait();
      return config;
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 429) {
          console.warn('Binance rate limit hit, backing off...');
          // The rate limiter will handle the delay on next request
        }
        throw error;
      }
    );
  }

  async getKlines(symbol: string, interval: string, limit: number = 500): Promise<OHLCV[]> {
    try {
      const response = await this.client.get('/api/v3/klines', {
        params: {
          symbol: symbol.replace('/', ''), // Remove slash for Binance format
          interval: this.convertTimeframe(interval),
          limit: Math.min(limit, 1000) // Binance max is 1000
        }
      });

      return response.data.map((kline: (string | number)[]) => ({
        timestamp: Number(kline[0]), // Open time
        open: parseFloat(String(kline[1])),
        high: parseFloat(String(kline[2])),
        low: parseFloat(String(kline[3])),
        close: parseFloat(String(kline[4])),
        volume: parseFloat(String(kline[5]))
      }));
    } catch (error) {
      console.error(`Error fetching klines for ${symbol}:`, error);
      // For timeout errors, return empty array instead of throwing
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ECONNABORTED') {
        console.warn(`⏭️ Timeout for ${symbol}, skipping...`);
        return [];
      }
      throw new Error(`Failed to fetch klines for ${symbol}: ${error}`);
    }
  }

  async getTicker(symbol: string): Promise<Ticker> {
    try {
      const response = await this.client.get('/api/v3/ticker/price', {
        params: {
          symbol: symbol.replace('/', '') // Remove slash for Binance format
        }
      });

      return {
        symbol: response.data.symbol,
        price: parseFloat(response.data.price),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Error fetching ticker for ${symbol}:`, error);
      throw new Error(`Failed to fetch ticker for ${symbol}: ${error}`);
    }
  }

  async getExchangeInfo(): Promise<ExchangeInfo[]> {
    try {
      const response = await this.client.get('/api/v3/exchangeInfo');
      
      return response.data.symbols
        .filter((symbol: { status: string }) => symbol.status === 'TRADING')
        .map((symbol: { 
          symbol: string; 
          baseAsset: string; 
          quoteAsset: string; 
          status: string; 
          isSpotTradingAllowed?: boolean; 
          permissions?: string[] 
        }) => ({
          symbol: symbol.symbol,
          baseAsset: symbol.baseAsset,
          quoteAsset: symbol.quoteAsset,
          status: symbol.status,
          isSpotTradingAllowed: symbol.isSpotTradingAllowed || true,
          permissions: symbol.permissions || ['SPOT']
        }));
    } catch (error) {
      console.error('Error fetching exchange info:', error);
      throw new Error(`Failed to fetch exchange info: ${error}`);
    }
  }

  async getUSDTSymbols(): Promise<string[]> {
    try {
      const exchangeInfo = await this.getExchangeInfo();
      
      return exchangeInfo
        .filter(info => 
          info.quoteAsset === 'USDT' && 
          info.status === 'TRADING' &&
          info.isSpotTradingAllowed
        )
        .map(info => info.symbol)
        .sort();
    } catch (error) {
      console.error('Error fetching USDT symbols:', error);
      throw new Error(`Failed to fetch USDT symbols: ${error}`);
    }
  }

  // Convert our timeframe format to Binance format
  private convertTimeframe(timeframe: string): string {
    const timeframeMap: { [key: string]: string } = {
      '1m': '1m',
      '3m': '3m',
      '5m': '5m',
      '15m': '15m',
      '30m': '30m',
      '1h': '1h',
      '2h': '2h',
      '4h': '4h',
      '6h': '6h',
      '8h': '8h',
      '12h': '12h',
      '1d': '1d',
      '3d': '3d',
      '1w': '1w',
      '1M': '1M'
    };

    return timeframeMap[timeframe] || timeframe;
  }

  // Get current rate limiter stats
  getRateLimiterStats() {
    return this.rateLimiter.getStats();
  }

  // Reset rate limiter (useful for testing)
  resetRateLimit() {
    this.rateLimiter.reset();
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/api/v3/ping');
      return true;
    } catch (error) {
      console.error('Binance connection test failed:', error);
      return false;
    }
  }

  // Get server time (useful for debugging)
  async getServerTime(): Promise<number> {
    try {
      const response = await this.client.get('/api/v3/time');
      return response.data.serverTime;
    } catch (error) {
      console.error('Error fetching server time:', error);
      throw new Error(`Failed to fetch server time: ${error}`);
    }
  }
}
