import { NextResponse } from 'next/server'
import { connectMongoose } from '@/lib/db/mongodb'
import SignalModel from '@/lib/db/models/Signal'

export async function DELETE() {
  try {
    await connectMongoose()
    
    // First, let's count existing signals
    const count = await SignalModel.countDocuments({})
    console.log(`📊 Found ${count} signals in database`)
    
    // Delete all signals from the database (no filter = delete everything)
    const result = await SignalModel.deleteMany({})
    
    console.log(`🗑️ Cleared ${result.deletedCount} signals from database`)
    
    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} signals`,
      deletedCount: result.deletedCount,
      previousCount: count
    })
    
  } catch (error) {
    console.error('Error clearing signals:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to clear signals from database',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Also support POST for easier testing
export async function POST() {
  return DELETE()
}
