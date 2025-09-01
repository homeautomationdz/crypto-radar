import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')
    const signalType = searchParams.get('signalType')
    const exchange = searchParams.get('exchange')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    
    const scanner = getCryptoScanner()
    const stats = await scanner.getPerformanceStats(days, {
      signalType,
      exchange,
      startDate,
      endDate
    })
    
    return NextResponse.json(stats)
  } catch (error) {
    console.error('Error getting performance stats:', error)
    return NextResponse.json(
      { error: 'Failed to get performance stats' },
      { status: 500 }
    )
  }
}
