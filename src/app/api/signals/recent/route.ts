import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10')
    
    const scanner = getCryptoScanner()
    const signals = await scanner.getRecentSignals(limit)
    
    return NextResponse.json(signals)
  } catch (error) {
    console.error('Error getting recent signals:', error)
    return NextResponse.json(
      { error: 'Failed to get recent signals' },
      { status: 500 }
    )
  }
}
