import axios, { AxiosInstance } from 'axios';
import { ExchangeClient, OHLCV, Ticker, ExchangeInfo } from '@/types';
import { RateLimiter } from './RateLimiter';

export class MexcClient implements ExchangeClient {
  public readonly name = 'MEXC';
  public readonly id = 'mexc_spot';
  
  private client: AxiosInstance;
  private rateLimiter: RateLimiter;
  private baseUrl = 'https://api.mexc.com';
  
  constructor(apiKey?: string, _secretKey?: string) {
    // MEXC allows 1200 requests per minute for spot trading
    // We'll be conservative with 600 requests per minute (10 per second)
    this.rateLimiter = new RateLimiter(600, 60, 100); // 100ms minimum delay
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { 'X-MEXC-APIKEY': apiKey })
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
          console.warn('MEXC rate limit hit, backing off...');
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
          symbol: symbol.replace('/', ''), // Remove slash for MEXC format
          interval: this.convertTimeframe(interval),
          limit: Math.min(limit, 1000) // MEXC max is 1000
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
      console.error(`Error fetching MEXC klines for ${symbol}:`, error);
      throw new Error(`Failed to fetch MEXC klines for ${symbol}: ${error}`);
    }
  }

  async getTicker(symbol: string): Promise<Ticker> {
    try {
      const response = await this.client.get('/api/v3/ticker/price', {
        params: {
          symbol: symbol.replace('/', '') // Remove slash for MEXC format
        }
      });

      return {
        symbol: response.data.symbol,
        price: parseFloat(response.data.price),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Error fetching MEXC ticker for ${symbol}:`, error);
      throw new Error(`Failed to fetch MEXC ticker for ${symbol}: ${error}`);
    }
  }

  async getExchangeInfo(): Promise<ExchangeInfo[]> {
    try {
      const response = await this.client.get('/api/v3/exchangeInfo');
      
      return response.data.symbols
        .filter((symbol: { status: string }) => symbol.status === 'ENABLED')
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
          isSpotTradingAllowed: symbol.isSpotTradingAllowed !== false,
          permissions: symbol.permissions || ['SPOT']
        }));
    } catch (error) {
      console.error('Error fetching MEXC exchange info:', error);
      throw new Error(`Failed to fetch MEXC exchange info: ${error}`);
    }
  }

  async getUSDTSymbols(): Promise<string[]> {
    try {
      const exchangeInfo = await this.getExchangeInfo();
      
      return exchangeInfo
        .filter(info => 
          info.quoteAsset === 'USDT' && 
          info.status === 'ENABLED' &&
          info.isSpotTradingAllowed
        )
        .map(info => info.symbol)
        .sort();
    } catch (error) {
      console.error('Error fetching MEXC USDT symbols:', error);
      throw new Error(`Failed to fetch MEXC USDT symbols: ${error}`);
    }
  }

  // Convert our timeframe format to MEXC format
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
      console.error('MEXC connection test failed:', error);
      return false;
    }
  }

  // Get server time (useful for debugging)
  async getServerTime(): Promise<number> {
    try {
      const response = await this.client.get('/api/v3/time');
      return response.data.serverTime;
    } catch (error) {
      console.error('Error fetching MEXC server time:', error);
      throw new Error(`Failed to fetch MEXC server time: ${error}`);
    }
  }

  // Get 24hr ticker statistics (useful for volume analysis)
  async get24hrStats(symbol?: string): Promise<unknown> {
    try {
      const response = await this.client.get('/api/v3/ticker/24hr', {
        params: symbol ? { symbol: symbol.replace('/', '') } : {}
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching MEXC 24hr stats:', error);
      throw new Error(`Failed to fetch MEXC 24hr stats: ${error}`);
    }
  }

  // Get all tickers (useful for market overview)
  async getAllTickers(): Promise<Ticker[]> {
    try {
      const response = await this.client.get('/api/v3/ticker/price');
      
      return response.data.map((ticker: { symbol: string; price: string }) => ({
        symbol: ticker.symbol,
        price: parseFloat(ticker.price),
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Error fetching all MEXC tickers:', error);
      throw new Error(`Failed to fetch all MEXC tickers: ${error}`);
    }
  }

  // Get order book depth
  async getOrderBook(symbol: string, limit: number = 100): Promise<unknown> {
    try {
      const response = await this.client.get('/api/v3/depth', {
        params: {
          symbol: symbol.replace('/', ''),
          limit: Math.min(limit, 5000) // MEXC max is 5000
        }
      });

      return {
        symbol: symbol,
        bids: response.data.bids.map((bid: string[]) => ({
          price: parseFloat(bid[0]),
          quantity: parseFloat(bid[1])
        })),
        asks: response.data.asks.map((ask: string[]) => ({
          price: parseFloat(ask[0]),
          quantity: parseFloat(ask[1])
        })),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Error fetching MEXC order book for ${symbol}:`, error);
      throw new Error(`Failed to fetch MEXC order book for ${symbol}: ${error}`);
    }
  }

  // Get recent trades
  async getRecentTrades(symbol: string, limit: number = 500): Promise<unknown[]> {
    try {
      const response = await this.client.get('/api/v3/trades', {
        params: {
          symbol: symbol.replace('/', ''),
          limit: Math.min(limit, 1000) // MEXC max is 1000
        }
      });

      return response.data.map((trade: { 
        id: string; 
        price: string; 
        qty: string; 
        time: number; 
        isBuyerMaker: boolean 
      }) => ({
        id: trade.id,
        price: parseFloat(trade.price),
        quantity: parseFloat(trade.qty),
        time: trade.time,
        isBuyerMaker: trade.isBuyerMaker
      }));
    } catch (error) {
      console.error(`Error fetching MEXC recent trades for ${symbol}:`, error);
      throw new Error(`Failed to fetch MEXC recent trades for ${symbol}: ${error}`);
    }
  }
}
