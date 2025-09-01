'use client'

import { useState, useEffect } from 'react'
import { ScannerStatus } from '@/components/ScannerStatus'
import { RecentSignals } from '@/components/RecentSignals'
import { PerformanceStats } from '@/components/PerformanceStats'
import { ExchangeStatus } from '@/components/ExchangeStatus'
import MultiSignalDashboard from '@/components/MultiSignalDashboard'

export default function Dashboard() {
  const [scannerStatus, setScannerStatus] = useState({
    isRunning: false,
    totalSymbols: 0,
    processedSymbols: 0,
    signalsFound: 0,
    lastScanTime: null,
    nextScanTime: null,
    currentExchange: null,
    currentSymbol: null
  })

  const [recentSignals, setRecentSignals] = useState([])
  const [performanceStats, setPerformanceStats] = useState({
    totalSignals: 0,
    goodSignals: 0,
    badSignals: 0,
    neutralSignals: 0,
    winRate: 0
  })

  const [exchangeStatus, setExchangeStatus] = useState({
    binance_spot: false,
    binance_futures: false,
    mexc_spot: false
  })

  // Fetch initial data
  useEffect(() => {
    fetchScannerStatus()
    fetchRecentSignals()
    fetchPerformanceStats()
    fetchExchangeStatus()

    // Set up polling for real-time updates
    const interval = setInterval(() => {
      fetchScannerStatus()
      fetchRecentSignals()
    }, 5000) // Update every 5 seconds

    return () => clearInterval(interval)
  }, [])

  const fetchScannerStatus = async () => {
    try {
      const response = await fetch('/api/scanner/status')
      if (response.ok) {
        const data = await response.json()
        setScannerStatus(data)
      }
    } catch (error) {
      console.error('Failed to fetch scanner status:', error)
    }
  }

  const fetchRecentSignals = async () => {
    try {
      const response = await fetch('/api/signals/recent?limit=10')
      if (response.ok) {
        const data = await response.json()
        setRecentSignals(data)
      }
    } catch (error) {
      console.error('Failed to fetch recent signals:', error)
    }
  }

  const fetchPerformanceStats = async () => {
    try {
      const response = await fetch('/api/performance/stats')
      if (response.ok) {
        const data = await response.json()
        setPerformanceStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch performance stats:', error)
    }
  }

  const fetchExchangeStatus = async () => {
    try {
      const response = await fetch('/api/exchanges/status')
      if (response.ok) {
        const data = await response.json()
        setExchangeStatus(data)
      }
    } catch (error) {
      console.error('Failed to fetch exchange status:', error)
    }
  }

  const handleStartScanner = async () => {
    try {
      const response = await fetch('/api/scanner/start', { method: 'POST' })
      if (response.ok) {
        fetchScannerStatus()
      }
    } catch (error) {
      console.error('Failed to start scanner:', error)
    }
  }

  const handleStopScanner = async () => {
    try {
      const response = await fetch('/api/scanner/stop', { method: 'POST' })
      if (response.ok) {
        fetchScannerStatus()
      }
    } catch (error) {
      console.error('Failed to stop scanner:', error)
    }
  }

  const handleTriggerScan = async () => {
    try {
      const response = await fetch('/api/scanner/trigger', { method: 'POST' })
      if (response.ok) {
        fetchScannerStatus()
      }
    } catch (error) {
      console.error('Failed to trigger scan:', error)
    }
  }

  const handleClearDatabase = async () => {
    if (!confirm('⚠️ This will delete ALL signals from the database. Are you sure?')) {
      return
    }
    
    try {
      const response = await fetch('/api/signals/clear', { method: 'POST' })
      if (response.ok) {
        const result = await response.json()
        alert(`✅ Successfully deleted ${result.deletedCount} signals from database`)
        // Refresh all data
        fetchRecentSignals()
        fetchPerformanceStats()
      }
    } catch (error) {
      console.error('Failed to clear database:', error)
      alert('❌ Failed to clear database')
    }
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Crypto Scanner Dashboard
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Real-time cryptocurrency signal detection across multiple exchanges
        </p>
      </div>

      {/* Scanner Controls */}
      <div className="mb-8">
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                Scanner Control
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Start, stop, or manually trigger the scanner
              </p>
            </div>
            <div className="flex space-x-3">
              {!scannerStatus.isRunning ? (
                <button
                  onClick={handleStartScanner}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  ▶️ Start Scanner
                </button>
              ) : (
                <>
                  <button
                    onClick={handleTriggerScan}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    🔄 Trigger Scan
                  </button>
                  <button
                    onClick={handleStopScanner}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    ⏹️ Stop Scanner
                  </button>
                </>
              )}
              <button
                onClick={handleClearDatabase}
                className="inline-flex items-center px-4 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                🗑️ Clear Database
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Status Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-4 mb-8">
        <ScannerStatus status={scannerStatus} />
        <PerformanceStats stats={performanceStats} />
        <ExchangeStatus status={exchangeStatus} />
        
        {/* Quick Stats Card */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">📊</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Quick Stats
              </h3>
              <div className="mt-2 space-y-1">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Signals Today: {recentSignals.length}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Win Rate: {(performanceStats.winRate * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Signal Trading Opportunities */}
      <div className="mb-8">
        <MultiSignalDashboard />
      </div>

      {/* Recent Signals */}
      <div className="mb-8">
        <RecentSignals signals={recentSignals} />
      </div>

      {/* Footer Info */}
      <div className="text-center text-sm text-gray-500 dark:text-gray-400">
        <p>
          Crypto Scanner v2.0 - Real-time signal detection with multi-exchange support
        </p>
        <p className="mt-1">
          Monitoring {Object.keys(exchangeStatus).length} exchanges • 
          {Object.values(exchangeStatus).filter(Boolean).length} connected
        </p>
      </div>
    </div>
  )
}
