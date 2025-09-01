import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function GET() {
  try {
    const scanner = getCryptoScanner()
    const status = scanner.getStatus()
    
    return NextResponse.json(status)
  } catch (error) {
    console.error('Error getting scanner status:', error)
    return NextResponse.json(
      { error: 'Failed to get scanner status' },
      { status: 500 }
    )
  }
}
