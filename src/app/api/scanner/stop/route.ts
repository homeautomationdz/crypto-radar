import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function POST() {
  try {
    const scanner = getCryptoScanner()
    await scanner.stop()
    
    return NextResponse.json({ success: true, message: 'Scanner stopped successfully' })
  } catch (error) {
    console.error('Error stopping scanner:', error)
    return NextResponse.json(
      { error: 'Failed to stop scanner', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
