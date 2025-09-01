import { NextResponse } from 'next/server'
import { ExchangeFactory } from '@/lib/exchanges/ExchangeFactory'

export async function GET() {
  try {
    const connectionResults = await ExchangeFactory.testAllConnections()
    
    return NextResponse.json(connectionResults)
  } catch (error) {
    console.error('Error getting exchange status:', error)
    return NextResponse.json(
      { error: 'Failed to get exchange status' },
      { status: 500 }
    )
  }
}
