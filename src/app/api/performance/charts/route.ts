import { NextResponse } from 'next/server'
import { connectMongoose } from '@/lib/db/mongodb'
import SignalModel from '@/lib/db/models/Signal'

export async function GET(request: Request) {
  try {
    await connectMongoose()
    
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')
    const signalTypeParam = searchParams.get('signalType')
    const exchangeParam = searchParams.get('exchange')
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    
    // Use custom date range if provided, otherwise use days parameter
    const startDate = startDateParam ? new Date(startDateParam) : (() => {
      const date = new Date()
      date.setDate(date.getDate() - days)
      return date
    })()
    const endDate = endDateParam ? new Date(endDateParam) : new Date()
    
    // Build base filter
    const buildBaseFilter = () => {
      const filter: any = {
        timestamp: { $gte: startDate, $lte: endDate },
        performance: { $exists: true, $ne: null }
      }
      
      // Add signal type filter
      if (signalTypeParam) {
        const signalTypes = signalTypeParam.split(',').map(s => s.trim()).filter(s => s.length > 0)
        if (signalTypes.length > 0) {
          // Map signal types to their full names with emojis
          const fullSignalNames = signalTypes.map(type => {
            if (type === 'Reverss to Buy') return '🟢 Reverss to Buy'
            if (type === 'In Now') return '🟣 In Now'
            return type // fallback for any other signal types
          })
          filter.signalName = { $in: fullSignalNames }
        }
      } else {
        // Default to current active signals only
        filter.signalName = { $in: ['🟢 Reverss to Buy', '🟣 In Now'] }
      }
      
      // Add exchange filter
      if (exchangeParam) {
        filter.exchange = exchangeParam
      }
      
      return filter
    }
    
    // Win rate trend over time (daily) - with filters
    const winRateTrend = await SignalModel.aggregate([
      {
        $match: buildBaseFilter()
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$timestamp" }
          },
          totalSignals: { $sum: 1 },
          goodSignals: {
            $sum: { $cond: [{ $eq: ["$performance", "good"] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          date: "$_id",
          totalSignals: 1,
          goodSignals: 1,
          winRate: {
            $cond: [
              { $eq: ["$totalSignals", 0] },
              0,
              { $divide: ["$goodSignals", "$totalSignals"] }
            ]
          }
        }
      },
      { $sort: { date: 1 } }
    ])
    
    // Signal type distribution - with filters
    const signalTypeDistribution = await SignalModel.aggregate([
      {
        $match: (() => {
          const filter = buildBaseFilter();
          delete filter.performance; // Don't require performance for count
          return filter;
        })()
      },
      {
        $group: {
          _id: "$signalName",
          count: { $sum: 1 },
          goodCount: {
            $sum: { $cond: [{ $eq: ["$performance", "good"] }, 1, 0] }
          },
          totalWithPerformance: {
            $sum: { $cond: [{ $ne: ["$performance", null] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          signalName: "$_id",
          count: 1,
          goodCount: 1,
          winRate: {
            $cond: [
              { $eq: ["$totalWithPerformance", 0] },
              0,
              { $divide: ["$goodCount", "$totalWithPerformance"] }
            ]
          }
        }
      },
      { $sort: { count: -1 } }
    ])
    
    // Performance by exchange - with filters
    const performanceByExchange = await SignalModel.aggregate([
      {
        $match: buildBaseFilter()
      },
      {
        $group: {
          _id: "$exchange",
          totalSignals: { $sum: 1 },
          goodSignals: {
            $sum: { $cond: [{ $eq: ["$performance", "good"] }, 1, 0] }
          },
          badSignals: {
            $sum: { $cond: [{ $eq: ["$performance", "bad"] }, 1, 0] }
          },
          neutralSignals: {
            $sum: { $cond: [{ $eq: ["$performance", "neutral"] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          exchange: "$_id",
          totalSignals: 1,
          goodSignals: 1,
          badSignals: 1,
          neutralSignals: 1,
          winRate: {
            $cond: [
              { $eq: ["$totalSignals", 0] },
              0,
              { $divide: ["$goodSignals", "$totalSignals"] }
            ]
          }
        }
      },
      { $sort: { totalSignals: -1 } }
    ])
    
    // Confidence distribution - with filters
    const confidenceDistribution = await SignalModel.aggregate([
      {
        $match: (() => {
          const filter = buildBaseFilter();
          delete filter.performance; // Don't require performance for confidence distribution
          return filter;
        })()
      },
      {
        $bucket: {
          groupBy: "$confidence",
          boundaries: [0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
          default: "Other",
          output: {
            count: { $sum: 1 },
            goodCount: {
              $sum: { $cond: [{ $eq: ["$performance", "good"] }, 1, 0] }
            },
            totalWithPerformance: {
              $sum: { $cond: [{ $ne: ["$performance", null] }, 1, 0] }
            }
          }
        }
      },
      {
        $project: {
          range: "$_id",
          count: 1,
          goodCount: 1,
          winRate: {
            $cond: [
              { $eq: ["$totalWithPerformance", 0] },
              0,
              { $divide: ["$goodCount", "$totalWithPerformance"] }
            ]
          }
        }
      }
    ])
    
    // Hourly signal distribution - with filters
    const hourlyDistribution = await SignalModel.aggregate([
      {
        $match: (() => {
          const filter = buildBaseFilter();
          delete filter.performance; // Don't require performance for hourly count
          return filter;
        })()
      },
      {
        $group: {
          _id: { $hour: "$timestamp" },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          hour: "$_id",
          count: 1
        }
      },
      { $sort: { hour: 1 } }
    ])
    
    return NextResponse.json({
      winRateTrend,
      signalTypeDistribution,
      performanceByExchange,
      confidenceDistribution,
      hourlyDistribution
    })
    
  } catch (error) {
    console.error('Error getting performance charts:', error)
    return NextResponse.json(
      { error: 'Failed to get performance charts' },
      { status: 500 }
    )
  }
}
