import { NextResponse } from 'next/server'
import { getCryptoScanner } from '@/lib/scanner/CryptoScanner'

export async function GET() {
  try {
    const scanner = getCryptoScanner()
    const config = scanner.getConfig()
    
    return NextResponse.json(config)
  } catch (error) {
    console.error('Error getting config:', error)
    return NextResponse.json(
      { error: 'Failed to get configuration' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const newConfig = await request.json()
    
    const scanner = getCryptoScanner()
    scanner.updateConfig(newConfig)
    
    return NextResponse.json({ 
      success: true, 
      message: 'Configuration updated successfully',
      config: scanner.getConfig()
    })
  } catch (error) {
    console.error('Error updating config:', error)
    return NextResponse.json(
      { error: 'Failed to update configuration' },
      { status: 500 }
    )
  }
}
