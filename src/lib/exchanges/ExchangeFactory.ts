import { ExchangeClient } from '@/types';
import { BinanceSpotClient } from './BinanceSpotClient';
import { BinanceFuturesClient } from './BinanceFuturesClient';
import { MexcClient } from './MexcClient';

export type ExchangeType = 'binance_spot' | 'binance_futures' | 'mexc_spot';

export class ExchangeFactory {
  private static clients: Map<ExchangeType, ExchangeClient> = new Map();

  static createClient(
    exchangeType: ExchangeType,
    apiKey?: string,
    secretKey?: string
  ): ExchangeClient {
    // Check if client already exists
    const existingClient = this.clients.get(exchangeType);
    if (existingClient) {
      return existingClient;
    }

    let client: ExchangeClient;

    switch (exchangeType) {
      case 'binance_spot':
        client = new BinanceSpotClient(
          apiKey || process.env.BINANCE_API_KEY,
          secretKey || process.env.BINANCE_SECRET_KEY
        );
        break;

      case 'binance_futures':
        client = new BinanceFuturesClient(
          apiKey || process.env.BINANCE_API_KEY,
          secretKey || process.env.BINANCE_SECRET_KEY
        );
        break;

      case 'mexc_spot':
        client = new MexcClient(
          apiKey || process.env.MEXC_API_KEY,
          secretKey || process.env.MEXC_SECRET_KEY
        );
        break;

      default:
        throw new Error(`Unsupported exchange type: ${exchangeType}`);
    }

    // Cache the client
    this.clients.set(exchangeType, client);
    return client;
  }

  static getAllClients(): ExchangeClient[] {
    return [
      this.createClient('binance_spot'),
      this.createClient('binance_futures'),
      this.createClient('mexc_spot')
    ];
  }

  static getClient(exchangeType: ExchangeType): ExchangeClient {
    return this.createClient(exchangeType);
  }

  static async testAllConnections(): Promise<{ [key in ExchangeType]: boolean }> {
    const results: { [key in ExchangeType]: boolean } = {
      binance_spot: false,
      binance_futures: false,
      mexc_spot: false
    };

    const exchanges: ExchangeType[] = ['binance_spot', 'binance_futures', 'mexc_spot'];

    await Promise.allSettled(
      exchanges.map(async (exchangeType) => {
        try {
          const client = this.createClient(exchangeType);
          if ('testConnection' in client && typeof client.testConnection === 'function') {
            results[exchangeType] = await client.testConnection();
          } else {
            // Fallback: try to get exchange info
            await client.getExchangeInfo();
            results[exchangeType] = true;
          }
        } catch (error) {
          console.error(`Connection test failed for ${exchangeType}:`, error);
          results[exchangeType] = false;
        }
      })
    );

    return results;
  }

  static async getAllUSDTSymbols(): Promise<{ [key in ExchangeType]: string[] }> {
    const results: { [key in ExchangeType]: string[] } = {
      binance_spot: [],
      binance_futures: [],
      mexc_spot: []
    };

    const exchanges: ExchangeType[] = ['binance_spot', 'binance_futures', 'mexc_spot'];

    await Promise.allSettled(
      exchanges.map(async (exchangeType) => {
        try {
          const client = this.createClient(exchangeType);
          results[exchangeType] = await client.getUSDTSymbols();
        } catch (error) {
          console.error(`Failed to get USDT symbols for ${exchangeType}:`, error);
          results[exchangeType] = [];
        }
      })
    );

    return results;
  }

  static getCommonUSDTSymbols(symbolsByExchange: { [key in ExchangeType]: string[] }): string[] {
    const binanceSpotSymbols = new Set(symbolsByExchange.binance_spot);
    const binanceFuturesSymbols = new Set(symbolsByExchange.binance_futures);
    const mexcSymbols = new Set(symbolsByExchange.mexc_spot);

    // Find symbols that exist in at least 2 exchanges
    const commonSymbols: string[] = [];
    
    for (const symbol of binanceSpotSymbols) {
      if (binanceFuturesSymbols.has(symbol) || mexcSymbols.has(symbol)) {
        commonSymbols.push(symbol);
      }
    }

    for (const symbol of mexcSymbols) {
      if ((binanceSpotSymbols.has(symbol) || binanceFuturesSymbols.has(symbol)) && 
          !commonSymbols.includes(symbol)) {
        commonSymbols.push(symbol);
      }
    }

    return commonSymbols.sort();
  }

  static getRateLimiterStats(): { [key in ExchangeType]: unknown } {
    const results: { [key in ExchangeType]: unknown } = {
      binance_spot: null,
      binance_futures: null,
      mexc_spot: null
    };

    this.clients.forEach((client, exchangeType) => {
      if ('getRateLimiterStats' in client && typeof client.getRateLimiterStats === 'function') {
        results[exchangeType] = client.getRateLimiterStats();
      }
    });

    return results;
  }

  static resetAllRateLimits(): void {
    this.clients.forEach((client) => {
      if ('resetRateLimit' in client && typeof client.resetRateLimit === 'function') {
        client.resetRateLimit();
      }
    });
  }

  static clearCache(): void {
    this.clients.clear();
  }

  // Get exchange client by string ID
  static getClientById(id: string): ExchangeClient | null {
    const exchangeType = id as ExchangeType;
    if (['binance_spot', 'binance_futures', 'mexc_spot'].includes(exchangeType)) {
      return this.createClient(exchangeType);
    }
    return null;
  }

  // Get all supported exchange types
  static getSupportedExchanges(): ExchangeType[] {
    return ['binance_spot', 'binance_futures', 'mexc_spot'];
  }

  // Check if an exchange type is supported
  static isSupported(exchangeType: string): exchangeType is ExchangeType {
    return ['binance_spot', 'binance_futures', 'mexc_spot'].includes(exchangeType as ExchangeType);
  }
}

// Export singleton instance
export const exchangeFactory = ExchangeFactory;
