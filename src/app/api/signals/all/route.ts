import { NextResponse } from 'next/server'
import { connectMongoose } from '@/lib/db/mongodb'
import SignalModel from '@/lib/db/models/Signal'

export async function GET(request: Request) {
  try {
    await connectMongoose()
    
    const { searchParams } = new URL(request.url)
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = (page - 1) * limit
    
    // Filters
    const exchange = searchParams.get('exchange')
    const signalType = searchParams.get('signalType')
    const performance = searchParams.get('performance')
    const symbol = searchParams.get('symbol')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    
    // Build query
    const query: Record<string, unknown> = {}
    
    // ALWAYS filter to only show current active signal types
    const activeSignals = ['🟢 Reverss to Buy', '🟣 In Now']
    
    if (exchange) {
      query.exchange = exchange
    }
    
    if (signalType) {
      // Handle comma-separated signal types, but only from active signals
      const signalTypes = signalType.split(',').map(s => s.trim()).filter(s => s.length > 0 && activeSignals.includes(s))
      if (signalTypes.length === 1) {
        query.signalName = { $regex: signalTypes[0], $options: 'i' }
      } else if (signalTypes.length > 1) {
        query.signalName = { $in: signalTypes }
      } else {
        // If no valid signal types selected, show all active signals
        query.signalName = { $in: activeSignals }
      }
    } else {
      // If no signal type filter specified, only show active signals
      query.signalName = { $in: activeSignals }
    }
    
    if (performance) {
      query.performance = performance
    }
    
    if (symbol) {
      query.symbol = { $regex: symbol, $options: 'i' }
    }
    
    if (startDate || endDate) {
      const timestampQuery: Record<string, Date> = {}
      if (startDate) {
        timestampQuery.$gte = new Date(startDate)
      }
      if (endDate) {
        timestampQuery.$lte = new Date(endDate)
      }
      query.timestamp = timestampQuery
    }
    
    // Sorting
    const sortBy = searchParams.get('sortBy') || 'timestamp'
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1
    const sort = { [sortBy]: sortOrder }
    
    // Execute queries
    const [signals, totalCount] = await Promise.all([
      SignalModel.find(query)
        .sort(sort as Record<string, 1 | -1>)
        .skip(skip)
        .limit(limit)
        .lean(),
      SignalModel.countDocuments(query)
    ])
    
    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1
    
    return NextResponse.json({
      signals,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        hasNextPage,
        hasPrevPage,
        limit
      }
    })
    
  } catch (error) {
    console.error('Error getting signals:', error)
    return NextResponse.json(
      { error: 'Failed to get signals' },
      { status: 500 }
    )
  }
}
