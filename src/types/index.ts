// Core data types matching Python script exactly

export interface OHLCV {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Signal {
  _id?: string;
  timestamp: Date;
  exchange: 'binance_spot' | 'binance_futures' | 'mexc_spot';
  symbol: string;
  timeframe: string;
  signalName: string;
  signalPrice: number;
  futurePrice?: number;
  performance?: 'good' | 'bad' | 'neutral';
  
  // Enhanced fields for web app
  indicators?: IndicatorValues;
  confidence?: number;
  
  // Metadata
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IndicatorValues {
  hlc3: number;
  vwap_val: number;
  dist: number;
  smooth_dist: number;
  ema_dist: number;
  ema_vwap_diff: number;
  volatility_10: number;
  volatility_100: number;
  raw_volatility_ratio: number;
  volatility_ma: number;
  volatility_filter: boolean;
  buying_volume: number;
  selling_volume: number;
  avg_volume: number;
  is_big_order: boolean;
  is_bullish_imbalance: boolean;
  is_bearish_imbalance: boolean;
  ibo_bullish_signal: boolean;
  ibo_bearish_signal: boolean;
  smooth_dist_std: number;
  ema_vwap_diff_std: number;
  volume_ma_vsa: number;
  price_range: number;
  range_ma: number;
  ema_smooth_dist_diff: number;
  ema_smooth_dist_diff_std: number;
}

export interface ScannerConfig {
  // Basic settings
  timeframe: string;
  quoteCurrency: string;
  loopDelaySeconds: number;
  performanceCheckDelayHours: number;
  
  // Pine Script parameters (exact from Python)
  VOL_MA_LEN: number;
  VOL_STD_LEN: number;
  VWAP_LEN: number;
  VWAP_SMOOTH_LEN: number;
  VWAP_EMA_LEN: number;
  VOLATILITY_LOOKBACK_SHORT: number;
  VOLATILITY_LOOKBACK_LONG: number;
  VOLATILITY_MA_LEN: number;
  IBO_RATIO: number;
  IBO_MIN_VOLUME_MULTIPLIER: number;
  IBO_AVG_VOLUME_LEN: number;
  HISTOGRAM_STD_LEN: number;
  HISTOGRAM_THRESHOLD_PERCENT: number;
}

export interface ExchangeInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  status: string;
  isSpotTradingAllowed: boolean;
  permissions: string[];
}

export interface Ticker {
  symbol: string;
  price: number;
  timestamp: number;
}

export interface DetectedSignal {
  name: string;
  price: number;
}

export interface ScannerStatus {
  isRunning: boolean;
  currentExchange?: string;
  currentSymbol?: string;
  totalSymbols: number;
  processedSymbols: number;
  signalsFound: number;
  lastScanTime?: Date;
  nextScanTime?: Date;
}

export interface PerformanceStats {
  totalSignals: number;
  goodSignals: number;
  badSignals: number;
  neutralSignals: number;
  winRate: number;
  avgReturn?: number;
}

// Exchange client interface
export interface ExchangeClient {
  name: string;
  id: string;
  
  getKlines(symbol: string, interval: string, limit?: number): Promise<OHLCV[]>;
  getTicker(symbol: string): Promise<Ticker>;
  getExchangeInfo(): Promise<ExchangeInfo[]>;
  getUSDTSymbols(): Promise<string[]>;
}

// Rate limiter interface
export interface RateLimiter {
  wait(): Promise<void>;
  canMakeRequest(): boolean;
  getDelay(): number;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SignalResponse extends ApiResponse {
  data?: Signal[];
}

export interface ScannerResponse extends ApiResponse {
  data?: {
    status: ScannerStatus;
    signals?: Signal[];
  };
}

// WebSocket message types
export interface WebSocketMessage {
  type: 'signal' | 'status' | 'error' | 'ping' | 'pong';
  data?: unknown;
  timestamp: number;
}

export interface SignalWebSocketMessage extends WebSocketMessage {
  type: 'signal';
  data: Signal;
}

export interface StatusWebSocketMessage extends WebSocketMessage {
  type: 'status';
  data: ScannerStatus;
}
