import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function POST() {
  try {
    const scanner = getCryptoScanner()
    await scanner.triggerScan()
    
    return NextResponse.json({ success: true, message: 'Manual scan triggered successfully' })
  } catch (error) {
    console.error('Error triggering scan:', error)
    return NextResponse.json(
      { error: 'Failed to trigger scan', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
