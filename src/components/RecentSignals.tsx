'use client'

import Link from 'next/link'

interface Signal {
  _id: string
  timestamp: string
  exchange: string
  symbol: string
  timeframe: string
  signalName: string
  signalPrice: number
  confidence: number
  performance?: 'good' | 'bad' | 'neutral'
}

interface RecentSignalsProps {
  signals: Signal[]
}

export function RecentSignals({ signals }: RecentSignalsProps) {
  const getSignalIcon = (signalName: string) => {
    if (signalName.includes('📈')) return '📈'
    if (signalName.includes('📉')) return '📉'
    if (signalName.includes('🟢')) return '🟢'
    if (signalName.includes('🟣')) return '🟣'
    if (signalName.includes('✅')) return '✅'
    if (signalName.includes('🔴')) return '🔴'
    return '🎯'
  }

  const getSignalColor = (signalName: string) => {
    if (signalName.includes('📈') || signalName.includes('🟢') || signalName.includes('✅')) {
      return 'text-green-600 bg-green-50 dark:bg-green-900/20'
    }
    if (signalName.includes('📉') || signalName.includes('🔴')) {
      return 'text-red-600 bg-red-50 dark:bg-red-900/20'
    }
    if (signalName.includes('🟣')) {
      return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20'
    }
    return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
  }

  const getPerformanceColor = (performance?: string) => {
    switch (performance) {
      case 'good': return 'text-green-600'
      case 'bad': return 'text-red-600'
      case 'neutral': return 'text-yellow-600'
      default: return 'text-gray-500'
    }
  }

  const getPerformanceIcon = (performance?: string) => {
    switch (performance) {
      case 'good': return '✅'
      case 'bad': return '❌'
      case 'neutral': return '⚪'
      default: return '⏳'
    }
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 6
    })
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
          Recent Signals
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Latest signals detected across all exchanges
        </p>
      </div>
      
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {signals.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <div className="text-gray-400 text-4xl mb-2">🔍</div>
            <p className="text-gray-500 dark:text-gray-400">No signals detected yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              Start the scanner to begin detecting signals
            </p>
          </div>
        ) : (
          signals.map((signal) => (
            <div key={signal._id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${getSignalColor(signal.signalName)}`}>
                    <span className="text-sm">{getSignalIcon(signal.signalName)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {signal.signalName.replace(/[📈📉🟢🟣✅🔴]/g, '').trim()}
                      </p>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                        {signal.symbol}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 mt-1">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {signal.exchange.replace('_', ' ').toUpperCase()}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {formatPrice(signal.signalPrice)}
                      </p>
                      <p className={`text-sm font-medium ${getConfidenceColor(signal.confidence)}`}>
                        {(signal.confidence * 100).toFixed(0)}% confidence
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <span className="text-sm">{getPerformanceIcon(signal.performance)}</span>
                      <span className={`text-sm font-medium ${getPerformanceColor(signal.performance)}`}>
                        {signal.performance || 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTime(signal.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {signals.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing {signals.length} recent signals
            </p>
            <Link
              href="/signals"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all signals →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
