import axios, { AxiosInstance } from 'axios';
import { ExchangeClient, OHLCV, Ticker, ExchangeInfo } from '@/types';
import { RateLimiter } from './RateLimiter';

export class BinanceFuturesClient implements ExchangeClient {
  public readonly name = 'Binance Futures';
  public readonly id = 'binance_futures';
  
  private client: AxiosInstance;
  private rateLimiter: RateLimiter;
  private baseUrl = 'https://fapi.binance.com';
  
  constructor(apiKey?: string, _secretKey?: string) {
    // Binance Futures allows 2400 requests per minute
    // We'll be conservative with 1600 requests per minute (26.7 per second)
    this.rateLimiter = new RateLimiter(1600, 60, 40); // 40ms minimum delay
    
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
          console.warn('Binance Futures rate limit hit, backing off...');
          // The rate limiter will handle the delay on next request
        }
        throw error;
      }
    );
  }

  async getKlines(symbol: string, interval: string, limit: number = 500): Promise<OHLCV[]> {
    try {
      const response = await this.client.get('/fapi/v1/klines', {
        params: {
          symbol: symbol.replace('/', ''), // Remove slash for Binance format
          interval: this.convertTimeframe(interval),
          limit: Math.min(limit, 1500) // Binance Futures max is 1500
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
      console.error(`Error fetching futures klines for ${symbol}:`, error);
      // For timeout errors, return empty array instead of throwing
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ECONNABORTED') {
        console.warn(`⏭️ Timeout for ${symbol}, skipping...`);
        return [];
      }
      throw new Error(`Failed to fetch futures klines for ${symbol}: ${error}`);
    }
  }

  async getTicker(symbol: string): Promise<Ticker> {
    try {
      const response = await this.client.get('/fapi/v1/ticker/price', {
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
      console.error(`Error fetching futures ticker for ${symbol}:`, error);
      throw new Error(`Failed to fetch futures ticker for ${symbol}: ${error}`);
    }
  }

  async getExchangeInfo(): Promise<ExchangeInfo[]> {
    try {
      const response = await this.client.get('/fapi/v1/exchangeInfo');
      
      return response.data.symbols
        .filter((symbol: { status: string }) => symbol.status === 'TRADING')
        .map((symbol: { 
          symbol: string; 
          baseAsset: string; 
          quoteAsset: string; 
          status: string; 
        }) => ({
          symbol: symbol.symbol,
          baseAsset: symbol.baseAsset,
          quoteAsset: symbol.quoteAsset,
          status: symbol.status,
          isSpotTradingAllowed: false, // This is futures
          permissions: ['FUTURES']
        }));
    } catch (error) {
      console.error('Error fetching futures exchange info:', error);
      throw new Error(`Failed to fetch futures exchange info: ${error}`);
    }
  }

  async getUSDTSymbols(): Promise<string[]> {
    try {
      const exchangeInfo = await this.getExchangeInfo();
      
      return exchangeInfo
        .filter(info => 
          info.quoteAsset === 'USDT' && 
          info.status === 'TRADING'
        )
        .map(info => info.symbol)
        .sort();
    } catch (error) {
      console.error('Error fetching futures USDT symbols:', error);
      throw new Error(`Failed to fetch futures USDT symbols: ${error}`);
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
      await this.client.get('/fapi/v1/ping');
      return true;
    } catch (error) {
      console.error('Binance Futures connection test failed:', error);
      return false;
    }
  }

  // Get server time (useful for debugging)
  async getServerTime(): Promise<number> {
    try {
      const response = await this.client.get('/fapi/v1/time');
      return response.data.serverTime;
    } catch (error) {
      console.error('Error fetching futures server time:', error);
      throw new Error(`Failed to fetch futures server time: ${error}`);
    }
  }

  // Get 24hr ticker statistics (useful for volume analysis)
  async get24hrStats(symbol?: string): Promise<unknown> {
    try {
      const response = await this.client.get('/fapi/v1/ticker/24hr', {
        params: symbol ? { symbol: symbol.replace('/', '') } : {}
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching 24hr stats:', error);
      throw new Error(`Failed to fetch 24hr stats: ${error}`);
    }
  }

  // Get funding rate (futures specific)
  async getFundingRate(symbol: string): Promise<unknown> {
    try {
      const response = await this.client.get('/fapi/v1/fundingRate', {
        params: {
          symbol: symbol.replace('/', ''),
          limit: 1
        }
      });

      return response.data[0];
    } catch (error) {
      console.error(`Error fetching funding rate for ${symbol}:`, error);
      throw new Error(`Failed to fetch funding rate for ${symbol}: ${error}`);
    }
  }

  // Get open interest (futures specific)
  async getOpenInterest(symbol: string): Promise<unknown> {
    try {
      const response = await this.client.get('/fapi/v1/openInterest', {
        params: {
          symbol: symbol.replace('/', '')
        }
      });

      return response.data;
    } catch (error) {
      console.error(`Error fetching open interest for ${symbol}:`, error);
      throw new Error(`Failed to fetch open interest for ${symbol}: ${error}`);
    }
  }
}
