import { NextResponse } from 'next/server'
import { connectMongoose } from '@/lib/db/mongodb'
import SignalModel from '@/lib/db/models/Signal'

interface MultiSignalSymbol {
  symbol: string
  exchange: string
  signalCount: number
  signalTypes: string[]
  latestSignal: {
    signalName: string
    timestamp: Date
    price: number
    confidence: number
  }
  firstSignalTime: Date
  timeSpan: number // hours between first and last signal
}

export async function GET(request: Request) {
  try {
    await connectMongoose()
    
    const { searchParams } = new URL(request.url)
    const hoursBack = parseInt(searchParams.get('hours') || '24')
    const minSignals = parseInt(searchParams.get('minSignals') || '2')
    
    const cutoffTime = new Date(Date.now() - (hoursBack * 60 * 60 * 1000))
    
    // Find symbols with multiple signals in the time period
    const multiSignalSymbols = await SignalModel.aggregate([
      {
        $match: {
          timestamp: { $gte: cutoffTime },
          signalName: { $in: ['🟢 Reverss to Buy', '🟣 In Now'] }
        }
      },
      {
        $group: {
          _id: {
            symbol: '$symbol',
            exchange: '$exchange'
          },
          signalCount: { $sum: 1 },
          signalTypes: { $addToSet: '$signalName' },
          latestSignal: { $last: '$$ROOT' },
          firstSignalTime: { $min: '$timestamp' },
          lastSignalTime: { $max: '$timestamp' },
          signals: { $push: '$$ROOT' }
        }
      },
      {
        $match: {
          signalCount: { $gte: minSignals },
          'signalTypes.1': { $exists: true } // Must have at least 2 different signal types
        }
      },
      {
        $project: {
          symbol: '$_id.symbol',
          exchange: '$_id.exchange',
          signalCount: 1,
          signalTypes: 1,
          latestSignal: {
            signalName: { $ifNull: ['$latestSignal.signalName', ''] },
            timestamp: { $ifNull: ['$latestSignal.timestamp', new Date()] },
            price: { $ifNull: ['$latestSignal.price', 0] },
            confidence: { $ifNull: ['$latestSignal.confidence', 0] }
          },
          firstSignalTime: 1,
          timeSpan: {
            $divide: [
              { $subtract: ['$lastSignalTime', '$firstSignalTime'] },
              1000 * 60 * 60 // Convert to hours
            ]
          },
          strengthScore: {
            $add: [
              { $size: '$signalTypes' }, // Number of different signal types
              { $multiply: ['$signalCount', 0.1] } // Bonus for total signal count
            ]
          }
        }
      },
      {
        $sort: { strengthScore: -1, signalCount: -1, 'latestSignal.timestamp': -1 }
      },
      {
        $limit: 20 // Top 20 opportunities
      }
    ])
    
    // Get detailed signal history for each symbol
    const enrichedSymbols = await Promise.all(
      multiSignalSymbols.map(async (symbolData) => {
        const recentSignals = await SignalModel.find({
          symbol: symbolData.symbol,
          exchange: symbolData.exchange,
          timestamp: { $gte: cutoffTime },
          signalName: { $in: ['🟢 Reverss to Buy', '🟣 In Now'] }
        })
        .sort({ timestamp: -1 })
        .limit(10)
        .lean()
        
        const timeSinceLastSignal = symbolData.latestSignal?.timestamp 
          ? Math.round((Date.now() - new Date(symbolData.latestSignal.timestamp).getTime()) / (1000 * 60))
          : 999999 // Very large number if no timestamp
        
        return {
          ...symbolData,
          recentSignals: recentSignals.map(signal => ({
            signalName: signal.signalName || '',
            timestamp: signal.timestamp || new Date(),
            price: signal.price || 0,
            confidence: signal.confidence || 0
          })),
          timeSinceLastSignal,
          isHot: (symbolData.strengthScore || 0) >= 3 && timeSinceLastSignal < 60 // Hot if high score and recent
        }
      })
    )
    
    return NextResponse.json({
      symbols: enrichedSymbols,
      summary: {
        totalSymbols: enrichedSymbols.length,
        hotSymbols: enrichedSymbols.filter(s => s.isHot).length,
        averageStrengthScore: enrichedSymbols.length > 0 
          ? (enrichedSymbols.reduce((sum, s) => sum + s.strengthScore, 0) / enrichedSymbols.length).toFixed(2)
          : 0
      }
    })
    
  } catch (error) {
    console.error('Error getting multi-signal symbols:', error)
    return NextResponse.json(
      { error: 'Failed to get multi-signal symbols' },
      { status: 500 }
    )
  }
}
