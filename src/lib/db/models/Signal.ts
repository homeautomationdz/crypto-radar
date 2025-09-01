import mongoose, { Schema, Document } from 'mongoose';
import { IndicatorValues, PerformanceStats } from '@/types';

// Indicator values schema
const IndicatorValuesSchema = new Schema<IndicatorValues>({
  hlc3: { type: Number, required: true },
  vwap_val: { type: Number, required: true },
  dist: { type: Number, required: true },
  smooth_dist: { type: Number, required: true },
  ema_dist: { type: Number, required: true },
  ema_vwap_diff: { type: Number, required: true },
  volatility_10: { type: Number, required: true },
  volatility_100: { type: Number, required: true },
  raw_volatility_ratio: { type: Number, required: true },
  volatility_ma: { type: Number, required: true },
  volatility_filter: { type: Boolean, required: true },
  buying_volume: { type: Number, required: true },
  selling_volume: { type: Number, required: true },
  avg_volume: { type: Number, required: true },
  is_big_order: { type: Boolean, required: true },
  is_bullish_imbalance: { type: Boolean, required: true },
  is_bearish_imbalance: { type: Boolean, required: true },
  ibo_bullish_signal: { type: Boolean, required: true },
  ibo_bearish_signal: { type: Boolean, required: true },
  smooth_dist_std: { type: Number, required: true },
  ema_vwap_diff_std: { type: Number, required: true },
  volume_ma_vsa: { type: Number, required: true },
  price_range: { type: Number, required: true },
  range_ma: { type: Number, required: true },
  ema_smooth_dist_diff: { type: Number, required: true },
  ema_smooth_dist_diff_std: { type: Number, required: true },
}, { _id: false });

// Document interface
export interface SignalDocument extends Document {
  timestamp: Date;
  exchange: 'binance_spot' | 'binance_futures' | 'mexc_spot';
  symbol: string;
  timeframe: string;
  signalName: string;
  signalPrice: number;
  futurePrice?: number;
  performance?: 'good' | 'bad' | 'neutral';
  indicators?: IndicatorValues;
  confidence?: number;
  createdAt?: Date;
  updatedAt?: Date;
  
  // Instance methods
  calculatePerformance(currentPrice: number): 'good' | 'bad' | 'neutral';
  updatePerformance(currentPrice: number): Promise<SignalDocument>;
}

// Main Signal schema - exact match to Python SQLite structure
const SignalSchema = new Schema({
  // Core fields from Python script
  timestamp: { 
    type: Date, 
    required: true,
    index: true 
  },
  exchange: { 
    type: String, 
    required: true,
    enum: ['binance_spot', 'binance_futures', 'mexc_spot'],
    index: true
  },
  symbol: { 
    type: String, 
    required: true,
    index: true
  },
  timeframe: { 
    type: String, 
    required: true 
  },
  signalName: { 
    type: String, 
    required: true,
    index: true
  },
  signalPrice: { 
    type: Number, 
    required: true 
  },
  
  // Performance tracking (from Python script)
  futurePrice: { 
    type: Number, 
    default: null 
  },
  performance: { 
    type: String, 
    enum: ['good', 'bad', 'neutral'],
    default: null,
    index: true
  },
  
  // Enhanced fields for web app
  indicators: {
    type: IndicatorValuesSchema,
    required: false
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    required: false
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt automatically
  collection: 'signals'
});

// Compound indexes for efficient queries (matching Python usage patterns)
SignalSchema.index({ symbol: 1, signalName: 1, timestamp: -1 });
SignalSchema.index({ exchange: 1, timestamp: -1 });
SignalSchema.index({ performance: 1, timestamp: -1 });
SignalSchema.index({ timestamp: -1 }); // For recent signals

// Static methods to match Python functionality
SignalSchema.statics.findRecentDuplicates = function(
  symbol: string, 
  signalName: string, 
  hoursBack: number = 2
) {
  const cutoffTime = new Date(Date.now() - (hoursBack * 60 * 60 * 1000));
  return this.findOne({
    symbol,
    signalName,
    timestamp: { $gte: cutoffTime }
  });
};

SignalSchema.statics.findSignalsToCheck = function(hoursBack: number = 4) {
  const cutoffTime = new Date(Date.now() - (hoursBack * 60 * 60 * 1000));
  return this.find({
    performance: null,
    timestamp: { $lte: cutoffTime }
  });
};

SignalSchema.statics.getPerformanceStats = function(days: number = 30, filters?: {
  signalType?: string | null;
  exchange?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}) {
  // Use custom date range if provided, otherwise use days parameter
  const startDate = filters?.startDate ? new Date(filters.startDate) : new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
  const endDate = filters?.endDate ? new Date(filters.endDate) : new Date();
  
  // Build match filter
  const matchFilter: any = { 
    timestamp: { $gte: startDate, $lte: endDate }, 
    performance: { $ne: null }
  };
  
  // Add signal type filter
  if (filters?.signalType) {
    const signalTypes = filters.signalType.split(',').map(s => s.trim()).filter(s => s.length > 0);
    if (signalTypes.length > 0) {
      // Map signal types to their full names with emojis
      const fullSignalNames = signalTypes.map(type => {
        if (type === 'Reverss to Buy') return '🟢 Reverss to Buy';
        if (type === 'In Now') return '🟣 In Now';
        return type; // fallback for any other signal types
      });
      matchFilter.signalName = { $in: fullSignalNames };
    }
  } else {
    // Default to current active signals only
    matchFilter.signalName = { $in: ['🟢 Reverss to Buy', '🟣 In Now'] };
  }
  
  // Add exchange filter
  if (filters?.exchange) {
    matchFilter.exchange = filters.exchange;
  }
  
  return this.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: null,
        totalSignals: { $sum: 1 },
        goodSignals: { $sum: { $cond: [{ $eq: ['$performance', 'good'] }, 1, 0] } },
        badSignals: { $sum: { $cond: [{ $eq: ['$performance', 'bad'] }, 1, 0] } },
        neutralSignals: { $sum: { $cond: [{ $eq: ['$performance', 'neutral'] }, 1, 0] } }
      }
    },
    {
      $project: {
        _id: 0,
        totalSignals: 1,
        goodSignals: 1,
        badSignals: 1,
        neutralSignals: 1,
        winRate: { 
          $cond: [
            { $eq: ['$totalSignals', 0] },
            0,
            { $divide: ['$goodSignals', '$totalSignals'] }
          ]
        }
      }
    }
  ]);
};

// Instance methods
SignalSchema.methods.calculatePerformance = function(currentPrice: number): 'good' | 'bad' | 'neutral' {
  // Exact Python logic for performance calculation
  const signalName = this.signalName.toLowerCase();
  
  if (signalName.includes('buy') || signalName.includes('bullish') || signalName.includes('up')) {
    return currentPrice > this.signalPrice ? 'good' : 'bad';
  } else if (signalName.includes('sell') || signalName.includes('bearish')) {
    return currentPrice < this.signalPrice ? 'good' : 'bad';
  }
  
  return 'neutral';
};

SignalSchema.methods.updatePerformance = async function(currentPrice: number) {
  this.futurePrice = currentPrice;
  this.performance = this.calculatePerformance(currentPrice);
  return this.save();
};

// Model interface with static methods
export interface SignalModel extends mongoose.Model<SignalDocument> {
  findRecentDuplicates(symbol: string, signalName: string, hoursBack?: number): Promise<SignalDocument | null>;
  findSignalsToCheck(hoursBack?: number): Promise<SignalDocument[]>;
  getPerformanceStats(days?: number, filters?: {
    signalType?: string | null;
    exchange?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  }): Promise<PerformanceStats[]>;
}

// Create and export the model
const Signal = (mongoose.models.Signal || 
  mongoose.model<SignalDocument>('Signal', SignalSchema)) as SignalModel;

export default Signal;
