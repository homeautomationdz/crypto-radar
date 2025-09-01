import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function POST() {
  try {
    const scanner = getCryptoScanner()
    await scanner.start()
    
    return NextResponse.json({ success: true, message: 'Scanner started successfully' })
  } catch (error) {
    console.error('Error starting scanner:', error)
    return NextResponse.json(
      { error: 'Failed to start scanner', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
