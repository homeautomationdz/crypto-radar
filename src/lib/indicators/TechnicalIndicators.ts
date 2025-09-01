import { OHLCV, IndicatorValues, ScannerConfig } from '@/types';

export class TechnicalIndicators {
  private config: ScannerConfig;

  constructor(config: ScannerConfig) {
    this.config = config;
  }

  // Calculate all indicators for a given OHLCV dataset
  calculateIndicators(ohlcvData: OHLCV[]): IndicatorValues | null {
    if (ohlcvData.length < Math.max(
      this.config.VOL_MA_LEN,
      this.config.VWAP_LEN,
      this.config.VOLATILITY_LOOKBACK_LONG,
      this.config.HISTOGRAM_STD_LEN
    )) {
      return null; // Not enough data
    }

    const latest = ohlcvData[ohlcvData.length - 1];
    
    // Basic price calculations
    const hlc3 = (latest.high + latest.low + latest.close) / 3;
    
    // VWAP calculations
    const vwap_val = this.calculateVWAP(ohlcvData, this.config.VWAP_LEN);
    const dist = hlc3 - vwap_val;
    const smooth_dist = this.calculateEMA(
      ohlcvData.map((_, i) => this.calculateDistance(ohlcvData, i)),
      this.config.VWAP_SMOOTH_LEN
    );
    
    const ema_dist = this.calculateEMA(
      ohlcvData.map((_, i) => this.calculateDistance(ohlcvData, i)),
      this.config.VWAP_EMA_LEN
    );
    
    const ema_vwap_diff = dist - ema_dist;
    
    // Volatility calculations
    const volatility_10 = this.calculateVolatility(ohlcvData, this.config.VOLATILITY_LOOKBACK_SHORT);
    const volatility_100 = this.calculateVolatility(ohlcvData, this.config.VOLATILITY_LOOKBACK_LONG);
    const raw_volatility_ratio = volatility_10 / volatility_100;
    
    const volatility_ma = this.calculateSMA(
      ohlcvData.slice(-this.config.VOLATILITY_MA_LEN).map(d => 
        this.calculateVolatility([d], 1)
      ),
      this.config.VOLATILITY_MA_LEN
    );
    
    const volatility_filter = raw_volatility_ratio > 1.0;
    
    // Volume calculations
    const volumes = ohlcvData.slice(-this.config.VOL_MA_LEN).map(d => d.volume);
    const volume_ma = this.calculateSMA(volumes, this.config.VOL_MA_LEN);
    
    const buying_volume = latest.close > latest.open ? latest.volume : 0;
    const selling_volume = latest.close < latest.open ? latest.volume : 0;
    const avg_volume = volume_ma;
    
    // IBO (Imbalance Bar Order) calculations
    const is_big_order = latest.volume > (avg_volume * this.config.IBO_MIN_VOLUME_MULTIPLIER);
    const is_bullish_imbalance = buying_volume > (selling_volume * this.config.IBO_RATIO) && is_big_order;
    const is_bearish_imbalance = selling_volume > (buying_volume * this.config.IBO_RATIO) && is_big_order;
    
    const ibo_bullish_signal = is_bullish_imbalance && volatility_filter;
    const ibo_bearish_signal = is_bearish_imbalance && volatility_filter;
    
    // Standard deviation calculations for histogram
    const smooth_dist_values = ohlcvData.slice(-this.config.HISTOGRAM_STD_LEN)
      .map((_, i) => this.calculateDistance(ohlcvData, ohlcvData.length - this.config.HISTOGRAM_STD_LEN + i));
    const smooth_dist_std = this.calculateStandardDeviation(smooth_dist_values);
    
    const ema_vwap_diff_values = ohlcvData.slice(-this.config.HISTOGRAM_STD_LEN)
      .map((_, i) => {
        const idx = ohlcvData.length - this.config.HISTOGRAM_STD_LEN + i;
        const d = this.calculateDistance(ohlcvData, idx);
        const ema_d = this.calculateEMA(
          ohlcvData.slice(0, idx + 1).map((_, j) => this.calculateDistance(ohlcvData, j)),
          this.config.VWAP_EMA_LEN
        );
        return d - ema_d;
      });
    const ema_vwap_diff_std = this.calculateStandardDeviation(ema_vwap_diff_values);
    
    // VSA (Volume Spread Analysis)
    const volume_ma_vsa = this.calculateSMA(
      ohlcvData.slice(-20).map(d => d.volume),
      20
    );
    
    const price_range = latest.high - latest.low;
    const range_values = ohlcvData.slice(-20).map(d => d.high - d.low);
    const range_ma = this.calculateSMA(range_values, 20);
    
    // EMA smooth distance difference
    const ema_smooth_dist_diff = smooth_dist - ema_dist;
    const ema_smooth_dist_diff_values = ohlcvData.slice(-this.config.HISTOGRAM_STD_LEN)
      .map((_, i) => {
        const idx = ohlcvData.length - this.config.HISTOGRAM_STD_LEN + i;
        const smooth_d = this.calculateEMA(
          ohlcvData.slice(0, idx + 1).map((_, j) => this.calculateDistance(ohlcvData, j)),
          this.config.VWAP_SMOOTH_LEN
        );
        const ema_d = this.calculateEMA(
          ohlcvData.slice(0, idx + 1).map((_, j) => this.calculateDistance(ohlcvData, j)),
          this.config.VWAP_EMA_LEN
        );
        return smooth_d - ema_d;
      });
    const ema_smooth_dist_diff_std = this.calculateStandardDeviation(ema_smooth_dist_diff_values);

    return {
      hlc3,
      vwap_val,
      dist,
      smooth_dist,
      ema_dist,
      ema_vwap_diff,
      volatility_10,
      volatility_100,
      raw_volatility_ratio,
      volatility_ma,
      volatility_filter,
      buying_volume,
      selling_volume,
      avg_volume,
      is_big_order,
      is_bullish_imbalance,
      is_bearish_imbalance,
      ibo_bullish_signal,
      ibo_bearish_signal,
      smooth_dist_std,
      ema_vwap_diff_std,
      volume_ma_vsa,
      price_range,
      range_ma,
      ema_smooth_dist_diff,
      ema_smooth_dist_diff_std
    };
  }

  // Calculate VWAP (Volume Weighted Average Price)
  private calculateVWAP(ohlcvData: OHLCV[], period: number): number {
    const data = ohlcvData.slice(-period);
    let totalVolumePrice = 0;
    let totalVolume = 0;

    for (const candle of data) {
      const typicalPrice = (candle.high + candle.low + candle.close) / 3;
      totalVolumePrice += typicalPrice * candle.volume;
      totalVolume += candle.volume;
    }

    return totalVolume > 0 ? totalVolumePrice / totalVolume : 0;
  }

  // Calculate distance from VWAP
  private calculateDistance(ohlcvData: OHLCV[], index: number): number {
    if (index < this.config.VWAP_LEN - 1) return 0;
    
    const data = ohlcvData.slice(Math.max(0, index - this.config.VWAP_LEN + 1), index + 1);
    const vwap = this.calculateVWAP(data, data.length);
    const hlc3 = (ohlcvData[index].high + ohlcvData[index].low + ohlcvData[index].close) / 3;
    
    return hlc3 - vwap;
  }

  // Calculate Simple Moving Average
  private calculateSMA(values: number[], period: number): number {
    if (values.length < period) return 0;
    
    const data = values.slice(-period);
    return data.reduce((sum, val) => sum + val, 0) / data.length;
  }

  // Calculate Exponential Moving Average
  private calculateEMA(values: number[], period: number): number {
    if (values.length === 0) return 0;
    if (values.length === 1) return values[0];
    
    const multiplier = 2 / (period + 1);
    let ema = values[0];
    
    for (let i = 1; i < values.length; i++) {
      ema = (values[i] * multiplier) + (ema * (1 - multiplier));
    }
    
    return ema;
  }

  // Calculate volatility (standard deviation of returns)
  private calculateVolatility(ohlcvData: OHLCV[], period: number): number {
    if (ohlcvData.length < period + 1) return 0;
    
    const data = ohlcvData.slice(-period - 1);
    const returns: number[] = [];
    
    for (let i = 1; i < data.length; i++) {
      const return_pct = (data[i].close - data[i - 1].close) / data[i - 1].close;
      returns.push(return_pct);
    }
    
    return this.calculateStandardDeviation(returns);
  }

  // Calculate standard deviation
  private calculateStandardDeviation(values: number[]): number {
    if (values.length === 0) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / squaredDiffs.length;
    
    return Math.sqrt(avgSquaredDiff);
  }

  // Update configuration
  updateConfig(newConfig: Partial<ScannerConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Get current configuration
  getConfig(): ScannerConfig {
    return { ...this.config };
  }

  // Validate if we have enough data for calculations
  validateDataLength(ohlcvData: OHLCV[]): boolean {
    const requiredLength = Math.max(
      this.config.VOL_MA_LEN,
      this.config.VWAP_LEN,
      this.config.VOLATILITY_LOOKBACK_LONG,
      this.config.HISTOGRAM_STD_LEN
    );
    
    return ohlcvData.length >= requiredLength;
  }

  // Get minimum required data length
  getMinimumDataLength(): number {
    return Math.max(
      this.config.VOL_MA_LEN,
      this.config.VWAP_LEN,
      this.config.VOLATILITY_LOOKBACK_LONG,
      this.config.HISTOGRAM_STD_LEN
    );
  }
}

// Create default configuration from environment variables
export function createDefaultConfig(): ScannerConfig {
  return {
    timeframe: process.env.TIMEFRAME || '30m',
    quoteCurrency: process.env.QUOTE_CURRENCY || 'USDT',
    loopDelaySeconds: parseInt(process.env.LOOP_DELAY_SECONDS || '600'),
    performanceCheckDelayHours: parseInt(process.env.PERFORMANCE_CHECK_DELAY_HOURS || '4'),
    
    // Pine Script parameters from environment
    VOL_MA_LEN: parseInt(process.env.VOL_MA_LEN || '610'),
    VOL_STD_LEN: parseInt(process.env.VOL_STD_LEN || '610'),
    VWAP_LEN: parseInt(process.env.VWAP_LEN || '20'),
    VWAP_SMOOTH_LEN: parseInt(process.env.VWAP_SMOOTH_LEN || '10'),
    VWAP_EMA_LEN: parseInt(process.env.VWAP_EMA_LEN || '5'),
    VOLATILITY_LOOKBACK_SHORT: parseInt(process.env.VOLATILITY_LOOKBACK_SHORT || '10'),
    VOLATILITY_LOOKBACK_LONG: parseInt(process.env.VOLATILITY_LOOKBACK_LONG || '100'),
    VOLATILITY_MA_LEN: parseInt(process.env.VOLATILITY_MA_LEN || '20'),
    IBO_RATIO: parseFloat(process.env.IBO_RATIO || '3.0'),
    IBO_MIN_VOLUME_MULTIPLIER: parseFloat(process.env.IBO_MIN_VOLUME_MULTIPLIER || '1.5'),
    IBO_AVG_VOLUME_LEN: parseInt(process.env.IBO_AVG_VOLUME_LEN || '20'),
    HISTOGRAM_STD_LEN: parseInt(process.env.HISTOGRAM_STD_LEN || '50'),
    HISTOGRAM_THRESHOLD_PERCENT: parseFloat(process.env.HISTOGRAM_THRESHOLD_PERCENT || '33.0')
  };
}
