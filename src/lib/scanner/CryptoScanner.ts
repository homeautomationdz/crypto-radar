import { ExchangeClient, OHLCV, ScannerConfig, ScannerStatus, DetectedSignal, Signal } from '@/types';
import { ExchangeFactory, ExchangeType } from '../exchanges/ExchangeFactory';
import { SignalDetector } from '../signals/SignalDetector';
import { TechnicalIndicators, createDefaultConfig } from '../indicators/TechnicalIndicators';
import { connectMongoose } from '../db/mongodb';
import SignalModel from '../db/models/Signal';

export class CryptoScanner {
  private config: ScannerConfig;
  private signalDetector: SignalDetector;
  private indicators: TechnicalIndicators;
  private isRunning: boolean = false;
  private currentStatus: ScannerStatus = {
    isRunning: false,
    totalSymbols: 0,
    processedSymbols: 0,
    signalsFound: 0
  };
  private scanInterval: NodeJS.Timeout | null = null;
  private performanceCheckInterval: NodeJS.Timeout | null = null;

  // Event callbacks
  private onSignalDetected?: (signal: Signal) => void;
  private onStatusUpdate?: (status: ScannerStatus) => void;
  private onError?: (error: Error) => void;

  constructor(config?: Partial<ScannerConfig>) {
    this.config = { ...createDefaultConfig(), ...config };
    this.signalDetector = new SignalDetector(this.config);
    this.indicators = new TechnicalIndicators(this.config);
    
    this.currentStatus = {
      isRunning: false,
      totalSymbols: 0,
      processedSymbols: 0,
      signalsFound: 0
    };
  }

  // Start the scanner
  async start(): Promise<void> {
    if (this.isRunning) {
      throw new Error('Scanner is already running');
    }

    try {
      // Connect to database
      await connectMongoose();
      console.log('✅ Connected to MongoDB');

      // Test exchange connections
      const connectionResults = await ExchangeFactory.testAllConnections();
      console.log('📡 Exchange connections:', connectionResults);

      this.isRunning = true;
      this.currentStatus.isRunning = true;
      this.currentStatus.lastScanTime = new Date();

      // Start scanning loop
      this.scanInterval = setInterval(async () => {
        await this.performScan();
      }, this.config.loopDelaySeconds * 1000);

      // Start performance check loop
      this.performanceCheckInterval = setInterval(async () => {
        await this.checkSignalPerformance();
      }, this.config.performanceCheckDelayHours * 60 * 60 * 1000);

      // Perform initial scan
      await this.performScan();

      console.log(`🚀 Crypto Scanner started - scanning every ${this.config.loopDelaySeconds} seconds`);
      this.emitStatusUpdate();

    } catch (error) {
      this.isRunning = false;
      this.currentStatus.isRunning = false;
      console.error('❌ Failed to start scanner:', error);
      this.emitError(error as Error);
      throw error;
    }
  }

  // Stop the scanner
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.currentStatus.isRunning = false;

    if (this.scanInterval) {
      clearInterval(this.scanInterval);
      this.scanInterval = null;
    }

    if (this.performanceCheckInterval) {
      clearInterval(this.performanceCheckInterval);
      this.performanceCheckInterval = null;
    }

    console.log('🛑 Crypto Scanner stopped');
    this.emitStatusUpdate();
  }

  // Perform a single scan across all exchanges and symbols
  private async performScan(): Promise<void> {
    try {
      console.log('🔍 Starting scan...');
      this.currentStatus.lastScanTime = new Date();
      this.currentStatus.processedSymbols = 0;
      this.currentStatus.signalsFound = 0;

      // Get all USDT symbols from all exchanges
      const symbolsByExchange = await ExchangeFactory.getAllUSDTSymbols();
      const commonSymbols = ExchangeFactory.getCommonUSDTSymbols(symbolsByExchange);
      
      this.currentStatus.totalSymbols = commonSymbols.length * ExchangeFactory.getSupportedExchanges().length;
      console.log(`📊 Scanning ${commonSymbols.length} symbols across ${ExchangeFactory.getSupportedExchanges().length} exchanges`);

      // Scan each exchange
      for (const exchangeType of ExchangeFactory.getSupportedExchanges()) {
        const symbols = symbolsByExchange[exchangeType];
        if (symbols && symbols.length > 0) {
          await this.scanExchange(exchangeType, symbols);
        }
      }

      this.currentStatus.nextScanTime = new Date(Date.now() + (this.config.loopDelaySeconds * 1000));
      console.log(`✅ Scan completed - found ${this.currentStatus.signalsFound} signals`);
      this.emitStatusUpdate();

    } catch (error) {
      console.error('❌ Error during scan:', error);
      this.emitError(error as Error);
    }
  }

  // Scan a specific exchange
  private async scanExchange(exchangeType: ExchangeType, symbols: string[]): Promise<void> {
    try {
      const client = ExchangeFactory.getClient(exchangeType);
      this.currentStatus.currentExchange = exchangeType;
      
      console.log(`🔍 Scanning ${exchangeType} with ${symbols.length} symbols`);

      // Process symbols in batches to avoid rate limits
      const batchSize = 10;
      for (let i = 0; i < symbols.length; i += batchSize) {
        const batch = symbols.slice(i, i + batchSize);
        
        await Promise.allSettled(
          batch.map(symbol => this.scanSymbol(client, exchangeType, symbol))
        );

        // Small delay between batches
        await new Promise(resolve => setTimeout(resolve, 100));
      }

    } catch (error) {
      console.error(`❌ Error scanning ${exchangeType}:`, error);
    }
  }

  // Scan a specific symbol on an exchange
  private async scanSymbol(client: ExchangeClient, exchangeType: ExchangeType, symbol: string): Promise<void> {
    try {
      this.currentStatus.currentSymbol = symbol;
      
      // Get OHLCV data
      const ohlcvData = await client.getKlines(symbol, this.config.timeframe, 1000);
      
      if (!ohlcvData || ohlcvData.length === 0 || !this.signalDetector.canDetectSignals(ohlcvData)) {
        this.currentStatus.processedSymbols++;
        return; // Not enough data
      }

      // Detect signals
      const detectedSignals = this.signalDetector.detectSignals(ohlcvData);
      
      if (detectedSignals && detectedSignals.length > 0) {
        console.log(`🎯 Found ${detectedSignals.length} signals for ${symbol} on ${exchangeType}`);
        
        // Process each detected signal
        for (const detectedSignal of detectedSignals) {
          await this.processDetectedSignal(detectedSignal, symbol, exchangeType, ohlcvData);
        }
      }

      this.currentStatus.processedSymbols++;
      this.emitStatusUpdate();

    } catch (error) {
      console.error(`❌ Error scanning ${symbol} on ${exchangeType}:`, error);
      this.currentStatus.processedSymbols++;
    }
  }

  // Process a detected signal
  private async processDetectedSignal(
    detectedSignal: DetectedSignal,
    symbol: string,
    exchangeType: ExchangeType,
    ohlcvData: OHLCV[]
  ): Promise<void> {
    try {
      // Check for recent duplicates (within 2 hours)
      const recentDuplicate = await SignalModel.findRecentDuplicates(
        symbol,
        detectedSignal.name,
        2
      );

      if (recentDuplicate) {
        console.log(`⏭️ Skipping duplicate signal: ${detectedSignal.name} for ${symbol}`);
        return;
      }

      // Calculate indicators and confidence
      const indicators = this.indicators.calculateIndicators(ohlcvData);
      const confidence = indicators ? 
        this.signalDetector.getSignalConfidence(detectedSignal.name, indicators) : 0.5;

      // Create signal document
      const signal: Signal = {
        timestamp: new Date(),
        exchange: exchangeType,
        symbol,
        timeframe: this.config.timeframe,
        signalName: detectedSignal.name,
        signalPrice: detectedSignal.price,
        indicators: indicators || undefined,
        confidence
      };

      // Save to database
      const savedSignal = new SignalModel(signal);
      await savedSignal.save();

      this.currentStatus.signalsFound++;
      console.log(`💾 Saved signal: ${detectedSignal.name} for ${symbol} at $${detectedSignal.price}`);

      // Emit signal event
      this.emitSignalDetected(signal);

    } catch (error) {
      console.error(`❌ Error processing signal for ${symbol}:`, error);
    }
  }

  // Check performance of existing signals
  private async checkSignalPerformance(): Promise<void> {
    try {
      console.log('📈 Checking signal performance...');
      
      // Get signals that need performance check (older than 4 hours, no performance set)
      const signalsToCheck = await SignalModel.findSignalsToCheck(this.config.performanceCheckDelayHours);
      
      console.log(`📊 Checking performance for ${signalsToCheck.length} signals`);

      for (const signal of signalsToCheck) {
        await this.checkSingleSignalPerformance(signal);
      }

      console.log('✅ Performance check completed');

    } catch (error) {
      console.error('❌ Error checking signal performance:', error);
      this.emitError(error as Error);
    }
  }

  // Check performance of a single signal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async checkSingleSignalPerformance(signal: any): Promise<void> {
    try {
      const client = ExchangeFactory.getClientById(signal.exchange);
      if (!client) {
        console.error(`❌ No client found for exchange: ${signal.exchange}`);
        return;
      }

      // Get current price
      const ticker = await client.getTicker(signal.symbol);
      const currentPrice = ticker.price;

      // Update signal performance
      await signal.updatePerformance(currentPrice);
      
      console.log(`📊 Updated performance for ${signal.signalName} ${signal.symbol}: ${signal.performance}`);

    } catch (error) {
      console.error(`❌ Error checking performance for signal ${signal._id}:`, error);
    }
  }

  // Get current scanner status
  getStatus(): ScannerStatus {
    return { ...this.currentStatus };
  }

  // Get scanner configuration
  getConfig(): ScannerConfig {
    return { ...this.config };
  }

  // Update scanner configuration
  updateConfig(newConfig: Partial<ScannerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.signalDetector.updateConfig(newConfig);
    this.indicators.updateConfig(newConfig);
  }

  // Event handlers
  onSignal(callback: (signal: Signal) => void): void {
    this.onSignalDetected = callback;
  }

  onStatus(callback: (status: ScannerStatus) => void): void {
    this.onStatusUpdate = callback;
  }

  onErrorEvent(callback: (error: Error) => void): void {
    this.onError = callback;
  }

  // Emit events
  private emitSignalDetected(signal: Signal): void {
    if (this.onSignalDetected) {
      this.onSignalDetected(signal);
    }
  }

  private emitStatusUpdate(): void {
    if (this.onStatusUpdate) {
      this.onStatusUpdate(this.getStatus());
    }
  }

  private emitError(error: Error): void {
    if (this.onError) {
      this.onError(error);
    }
  }

  // Get performance statistics
  async getPerformanceStats(days: number = 30, filters?: {
    signalType?: string | null;
    exchange?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  }): Promise<unknown> {
    try {
      const stats = await SignalModel.getPerformanceStats(days, filters);
      return stats.length > 0 ? stats[0] : {
        totalSignals: 0,
        goodSignals: 0,
        badSignals: 0,
        neutralSignals: 0,
        winRate: 0
      };
    } catch (error) {
      console.error('❌ Error getting performance stats:', error);
      return null;
    }
  }

      // Get recent signals - only current active signal types
  async getRecentSignals(limit: number = 50): Promise<Signal[]> {
    try {
      const signals = await SignalModel.find({
        signalName: { $in: ['🟢 Reverss to Buy', '🟣 In Now'] }
      })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
      return signals as unknown as Signal[];
    } catch (error) {
      console.error('❌ Error getting recent signals:', error);
      return [];
    }
  }

  // Manual scan trigger
  async triggerScan(): Promise<void> {
    if (!this.isRunning) {
      throw new Error('Scanner is not running');
    }
    
    await this.performScan();
  }

  // Manual performance check trigger
  async triggerPerformanceCheck(): Promise<void> {
    await this.checkSignalPerformance();
  }
}

// Export singleton instance
let scannerInstance: CryptoScanner | null = null;

export function getCryptoScanner(config?: Partial<ScannerConfig>): CryptoScanner {
  if (!scannerInstance) {
    scannerInstance = new CryptoScanner(config);
  }
  return scannerInstance;
}

export function resetCryptoScanner(): void {
  if (scannerInstance) {
    scannerInstance.stop();
    scannerInstance = null;
  }
}
