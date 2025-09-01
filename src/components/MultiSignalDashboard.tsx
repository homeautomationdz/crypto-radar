'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface MultiSignalSymbol {
  symbol: string
  exchange: string
  signalCount: number
  signalTypes: string[]
  latestSignal: {
    signalName: string
    timestamp: string
    price: number
    confidence: number
  }
  firstSignalTime: string
  timeSpan: number
  strengthScore: number
  timeSinceLastSignal: number
  isHot: boolean
  recentSignals: Array<{
    signalName: string
    timestamp: string
    price: number
    confidence: number
  }>
}

interface MultiSignalData {
  symbols: MultiSignalSymbol[]
  summary: {
    totalSymbols: number
    hotSymbols: number
    averageStrengthScore: string
  }
}

export default function MultiSignalDashboard() {
  const [data, setData] = useState<MultiSignalData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTimeframe, setSelectedTimeframe] = useState(24)

  const fetchMultiSignalData = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/signals/multi-signal?hours=${selectedTimeframe}&minSignals=2`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      }
    } catch (error) {
      console.error('Failed to fetch multi-signal data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMultiSignalData()
    const interval = setInterval(fetchMultiSignalData, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [selectedTimeframe])

  const getSignalIcon = (signalName: string) => {
    if (signalName.includes('🟢')) return '🟢'
    if (signalName.includes('🟣')) return '🟣'
    return '📊'
  }

  const getStrengthColor = (score: number) => {
    if (score >= 3) return 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-300'
    if (score >= 2.5) return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300'
    return 'text-blue-600 bg-blue-100 dark:bg-blue-900 dark:text-blue-300'
  }

  const formatTimeAgo = (minutes: number) => {
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          🎯 High-Confidence Trading Opportunities
        </h3>
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="ml-3 text-gray-500 dark:text-gray-400">Loading opportunities...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              🎯 High-Confidence Trading Opportunities
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Symbols detected by multiple signals - focus on these for trading
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(parseInt(e.target.value))}
              className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value={6}>Last 6h</option>
              <option value={12}>Last 12h</option>
              <option value={24}>Last 24h</option>
              <option value={48}>Last 48h</option>
            </select>
            <button
              onClick={fetchMultiSignalData}
              className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
        
        {/* Summary Stats */}
        {data && (
          <div className="flex items-center space-x-6 mt-3 text-sm">
            <div className="flex items-center">
              <span className="text-gray-500 dark:text-gray-400">Total Opportunities:</span>
              <span className="ml-1 font-medium text-gray-900 dark:text-white">{data.summary.totalSymbols}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-500 dark:text-gray-400">🔥 Hot:</span>
              <span className="ml-1 font-medium text-red-600">{data.summary.hotSymbols}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-500 dark:text-gray-400">Avg Strength:</span>
              <span className="ml-1 font-medium text-gray-900 dark:text-white">{data.summary.averageStrengthScore}</span>
            </div>
          </div>
        )}
      </div>

      {/* Symbols List */}
      <div className="max-h-96 overflow-y-auto">
        {data && data.symbols.length > 0 ? (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {data.symbols.map((symbolData, index) => (
              <div
                key={`${symbolData.symbol}-${symbolData.exchange}`}
                className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  symbolData.isHot ? 'bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {/* Symbol & Exchange */}
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {symbolData.symbol}
                        </span>
                        {symbolData.isHot && <span className="text-red-500">🔥</span>}
                      </div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {symbolData.exchange.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>

                    {/* Signal Types */}
                    <div className="flex items-center space-x-1">
                      {(symbolData.signalTypes || []).map((signalType, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-gray-200"
                        >
                          {getSignalIcon(signalType || '')} {(signalType || '').replace(/[🟢🟣]/g, '').trim()}
                        </span>
                      ))}
                    </div>

                    {/* Strength Score */}
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStrengthColor(symbolData.strengthScore || 0)}`}>
                      💪 {symbolData.strengthScore?.toFixed(1) || '0.0'}
                    </span>
                  </div>

                  {/* Right Side Info */}
                  <div className="flex items-center space-x-4 text-sm">
                    <div className="text-right">
                      <div className="text-gray-900 dark:text-white font-medium">
                        ${symbolData.latestSignal?.price?.toFixed(6) || 'N/A'}
                      </div>
                      <div className="text-gray-500 dark:text-gray-400">
                        {formatTimeAgo(symbolData.timeSinceLastSignal || 0)}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-gray-900 dark:text-white">
                        {symbolData.signalCount || 0} signals
                      </div>
                      <div className="text-gray-500 dark:text-gray-400">
                        {symbolData.timeSpan?.toFixed(1) || '0'}h span
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center space-x-2">
                      <Link
                        href={`/signals?symbol=${symbolData.symbol}&exchange=${symbolData.exchange}`}
                        className="inline-flex items-center px-2 py-1 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded hover:bg-indigo-200 dark:hover:bg-indigo-800"
                      >
                        📊 Details
                      </Link>
                      <button
                        onClick={() => {
                          // Copy trading pair to clipboard
                          navigator.clipboard.writeText(symbolData.symbol)
                          // You could add a toast notification here
                        }}
                        className="inline-flex items-center px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800"
                      >
                        📋 Copy
                      </button>
                    </div>
                  </div>
                </div>

                {/* Recent Signals Timeline */}
                <div className="mt-3 flex items-center space-x-2 overflow-x-auto">
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">Recent:</span>
                  {(symbolData.recentSignals || []).slice(0, 5).map((signal, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center space-x-1 px-2 py-1 bg-gray-100 dark:bg-gray-600 rounded text-xs whitespace-nowrap"
                    >
                      <span>{getSignalIcon(signal?.signalName || '')}</span>
                      <span className="text-gray-700 dark:text-gray-300">
                        {signal?.timestamp ? formatTimeAgo(Math.round((Date.now() - new Date(signal.timestamp).getTime()) / (1000 * 60))) : 'N/A'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-gray-400 text-lg mb-2">📊</div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No Multi-Signal Opportunities
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              No symbols detected by multiple signals in the last {selectedTimeframe} hours.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
