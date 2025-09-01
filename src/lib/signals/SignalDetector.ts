import { OHLCV, IndicatorValues, DetectedSignal, ScannerConfig } from '@/types';
import { TechnicalIndicators } from '../indicators/TechnicalIndicators';

export class SignalDetector {
  private indicators: TechnicalIndicators;
  private config: ScannerConfig;

  constructor(config: ScannerConfig) {
    this.config = config;
    this.indicators = new TechnicalIndicators(config);
  }

  // Main signal detection function - returns all detected signals
  detectSignals(ohlcvData: OHLCV[]): DetectedSignal[] {
    const indicatorValues = this.indicators.calculateIndicators(ohlcvData);
    if (!indicatorValues) {
      return []; // Not enough data
    }

    const signals: DetectedSignal[] = [];
    const latest = ohlcvData[ohlcvData.length - 1];

    // 1. 🟢 Reverss to Buy Signal
    if (this.detectReverssToBuy(indicatorValues, ohlcvData)) {
      signals.push({
        name: '🟢 Reverss to Buy',
        price: latest.close
      });
    }

    // 2. 🟣 In Now Signal
    if (this.detectInNow(indicatorValues, ohlcvData)) {
      signals.push({
        name: '🟣 In Now',
        price: latest.close
      });
    }

    return signals;
  }

  // 1. Reverss to Buy Signal Detection
  private detectReverssToBuy(indicators: IndicatorValues, ohlcvData: OHLCV[]): boolean {
    const latest = ohlcvData[ohlcvData.length - 1];
    const previous = ohlcvData[ohlcvData.length - 2];
    
    if (!previous) return false;

    // Price was below VWAP and now crossing above
    const wasBelow = (previous.high + previous.low + previous.close) / 3 < indicators.vwap_val;
    const nowAbove = indicators.hlc3 > indicators.vwap_val;
    
    return (
      wasBelow &&
      nowAbove &&
      indicators.dist > 0 &&
      indicators.smooth_dist > indicators.ema_dist &&
      indicators.volatility_filter &&
      latest.close > latest.open &&
      indicators.buying_volume > indicators.selling_volume
    );
  }

  // 2. In Now Signal Detection
  private detectInNow(indicators: IndicatorValues, ohlcvData: OHLCV[]): boolean {
    const latest = ohlcvData[ohlcvData.length - 1];
    
    // Strong momentum signal when price is well above VWAP
    const strongMomentum = indicators.dist > (indicators.smooth_dist_std * 0.5);
    const volumeConfirmation = indicators.buying_volume > (indicators.avg_volume * 1.2);
    
    return (
      indicators.hlc3 > indicators.vwap_val &&
      strongMomentum &&
      indicators.ema_vwap_diff > 0 &&
      volumeConfirmation &&
      indicators.volatility_filter &&
      latest.close > latest.open
    );
  }

  // Helper method to check if signal meets histogram threshold
  private meetsHistogramThreshold(indicators: IndicatorValues, signalType: 'bullish' | 'bearish'): boolean {
    const threshold = this.config.HISTOGRAM_THRESHOLD_PERCENT / 100;
    
    if (signalType === 'bullish') {
      return (
        indicators.smooth_dist > (indicators.smooth_dist_std * threshold) ||
        indicators.ema_vwap_diff > (indicators.ema_vwap_diff_std * threshold)
      );
    } else {
      return (
        indicators.smooth_dist < -(indicators.smooth_dist_std * threshold) ||
        indicators.ema_vwap_diff < -(indicators.ema_vwap_diff_std * threshold)
      );
    }
  }

  // Get signal strength/confidence (0-1)
  getSignalConfidence(signalName: string, indicators: IndicatorValues): number {
    let confidence = 0.5; // Base confidence
    
    // Volume confirmation
    if (indicators.is_big_order) confidence += 0.1;
    if (indicators.buying_volume > indicators.selling_volume && signalName.includes('Buy')) confidence += 0.1;
    
    // Volatility confirmation
    if (indicators.volatility_filter) confidence += 0.1;
    
    // VWAP distance confirmation
    if (Math.abs(indicators.dist) > indicators.smooth_dist_std * 0.5) confidence += 0.1;
    
    // Histogram threshold confirmation for bullish signals
    if ((signalName.includes('Buy') || signalName.includes('Now')) && this.meetsHistogramThreshold(indicators, 'bullish')) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }

  // Update configuration
  updateConfig(newConfig: Partial<ScannerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.indicators.updateConfig(newConfig);
  }

  // Get current configuration
  getConfig(): ScannerConfig {
    return { ...this.config };
  }

  // Check if we have enough data for signal detection
  canDetectSignals(ohlcvData: OHLCV[]): boolean {
    return this.indicators.validateDataLength(ohlcvData);
  }

  // Get minimum required data length
  getMinimumDataLength(): number {
    return this.indicators.getMinimumDataLength();
  }

  // Get all supported signal names
  getSupportedSignals(): string[] {
    return [
      '🟢 Reverss to Buy',
      '🟣 In Now'
    ];
  }

  // Check if a signal name is supported
  isSignalSupported(signalName: string): boolean {
    return this.getSupportedSignals().includes(signalName);
  }
}
