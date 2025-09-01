'use client'

import { useState, useEffect, useCallback } from 'react'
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

interface PaginationInfo {
  currentPage: number
  totalPages: number
  totalCount: number
  hasNextPage: boolean
  hasPrevPage: boolean
  limit: number
}

export default function SignalsPage() {
  const [signals, setSignals] = useState<Signal[]>([])
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
    limit: 50
  })
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    exchange: '',
    signalType: [] as string[], // Array for multiple signal type selections
    performance: '',
    symbol: '',
    startDate: '',
    endDate: '',
    sortBy: 'timestamp',
    sortOrder: 'desc'
  })

  const signalTypes = [
    'Reverss to Buy',
    'In Now'
  ]

  const exchanges = ['binance_spot', 'binance_futures', 'mexc_spot']
  const performances = ['good', 'bad', 'neutral']

  const fetchSignals = useCallback(async () => {
    setLoading(true)
    try {
      // Prepare params handling signalType array
      const paramsObj: Record<string, string> = {
        page: pagination.currentPage.toString(),
        limit: pagination.limit.toString()
      }
      
      // Add filters, handling signalType array specially
      Object.entries(filters).forEach(([key, value]) => {
        if (key === 'signalType' && Array.isArray(value) && value.length > 0) {
          paramsObj.signalType = value.join(',') // Join array with commas
        } else if (value !== '' && !Array.isArray(value)) {
          paramsObj[key] = value
        }
      })
      
      const params = new URLSearchParams(paramsObj)

      const response = await fetch(`/api/signals/all?${params}`)
      if (response.ok) {
        const data = await response.json()
        setSignals(data.signals)
        setPagination(data.pagination)
      }
    } catch (error) {
      console.error('Failed to fetch signals:', error)
    } finally {
      setLoading(false)
    }
  }, [pagination.currentPage, pagination.limit, filters])

  useEffect(() => {
    fetchSignals()
  }, [fetchSignals])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const dropdown = document.getElementById('signal-type-dropdown');
      const trigger = event.target as Element;
      if (dropdown && !trigger.closest('#signal-type-dropdown') && !trigger.closest('[data-dropdown-trigger]')) {
        dropdown.style.display = 'none';
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const handleSignalTypeToggle = (signalType: string) => {
    setFilters(prev => ({
      ...prev,
      signalType: prev.signalType.includes(signalType)
        ? prev.signalType.filter(type => type !== signalType)
        : [...prev.signalType, signalType]
    }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const selectAllSignalTypes = () => {
    setFilters(prev => ({ ...prev, signalType: [...signalTypes] }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const clearSignalTypes = () => {
    setFilters(prev => ({ ...prev, signalType: [] }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, currentPage: newPage }))
  }

  const handleSort = (column: string) => {
    const newOrder = filters.sortBy === column && filters.sortOrder === 'desc' ? 'asc' : 'desc'
    setFilters(prev => ({ ...prev, sortBy: column, sortOrder: newOrder }))
  }

  const clearFilters = () => {
    setFilters({
      exchange: '',
      signalType: [], // Reset to empty array
      performance: '',
      symbol: '',
      startDate: '',
      endDate: '',
      sortBy: 'timestamp',
      sortOrder: 'desc'
    })
  }

  const getSignalIcon = (signalName: string) => {
    if (signalName.includes('📈')) return '📈'
    if (signalName.includes('📉')) return '📉'
    if (signalName.includes('🟢')) return '🟢'
    if (signalName.includes('🟣')) return '🟣'
    if (signalName.includes('✅')) return '✅'
    if (signalName.includes('🔴')) return '🔴'
    return '🎯'
  }

  const getPerformanceColor = (performance?: string) => {
    switch (performance) {
      case 'good': return 'text-green-600 bg-green-50'
      case 'bad': return 'text-red-600 bg-red-50'
      case 'neutral': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-gray-500 bg-gray-50'
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 8
    })
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Exchange', 'Symbol', 'Signal', 'Price', 'Confidence', 'Performance']
    const csvData = signals.map(signal => [
      formatTime(signal.timestamp),
      signal.exchange,
      signal.symbol,
      signal.signalName.replace(/[📈📉🟢🟣✅🔴]/g, '').trim(),
      signal.signalPrice,
      (signal.confidence * 100).toFixed(1) + '%',
      signal.performance || 'Pending'
    ])

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `signals-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Signal History
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Comprehensive view of all detected signals with advanced filtering
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={exportToCSV}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              📊 Export CSV
            </button>
            <Link
              href="/"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Exchange
            </label>
            <select
              value={filters.exchange}
              onChange={(e) => handleFilterChange('exchange', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">All Exchanges</option>
              {exchanges.map(exchange => (
                <option key={exchange} value={exchange}>
                  {exchange.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Signal Type {filters.signalType.length > 0 && (
                <span className="ml-2 px-2 py-1 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 rounded-full">
                  {filters.signalType.length} selected
                </span>
              )}
            </label>
            <div className="relative">
              <div
                data-dropdown-trigger
                className={`w-full px-3 py-2 border rounded-md cursor-pointer bg-white dark:bg-gray-700 ${
                  filters.signalType.length > 0
                    ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-100'
                    : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white'
                }`}
                onClick={() => {
                  const dropdown = document.getElementById('signal-type-dropdown');
                  if (dropdown) {
                    dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
                  }
                }}
              >
                <div className="flex justify-between items-center">
                  <span>
                    {filters.signalType.length === 0 
                      ? 'All Signal Types' 
                      : filters.signalType.length === 1 
                      ? filters.signalType[0]
                      : `${filters.signalType.length} Signal Types Selected`
                    }
                  </span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              
              <div
                id="signal-type-dropdown"
                className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg"
                style={{ display: 'none' }}
              >
                <div className="py-1">
                  {signalTypes.map(type => (
                    <div
                      key={type}
                      className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer flex items-center space-x-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSignalTypeToggle(type);
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={filters.signalType.includes(type)}
                        onChange={() => {}} // Handled by parent click
                        className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                      />
                      <span className="text-sm text-gray-900 dark:text-white">{type}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-200 dark:border-gray-600 px-3 py-2 flex justify-between">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      selectAllSignalTypes();
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Select All
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSignalTypes();
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Performance
            </label>
            <select
              value={filters.performance}
              onChange={(e) => handleFilterChange('performance', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">All Performance</option>
              {performances.map(perf => (
                <option key={perf} value={perf}>
                  {perf.charAt(0).toUpperCase() + perf.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Symbol
            </label>
            <input
              type="text"
              value={filters.symbol}
              onChange={(e) => handleFilterChange('symbol', e.target.value)}
              placeholder="Search symbol..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="datetime-local"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="datetime-local"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Showing {signals.length} of {pagination.totalCount} signals
          </div>
          <button
            onClick={clearFilters}
            className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Clear all filters
          </button>
        </div>
      </div>

      {/* Active Filters Summary */}
      {(filters.signalType.length > 0 || filters.exchange || filters.performance || filters.symbol) && (
        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">Active Filters:</span>
              {filters.signalType.length > 0 && (
                <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                  Signals: {filters.signalType.join(', ')}
                </span>
              )}
              {filters.exchange && (
                <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                  Exchange: {filters.exchange.replace('_', ' ').toUpperCase()}
                </span>
              )}
              {filters.performance && (
                <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                  Performance: {filters.performance}
                </span>
              )}
              {filters.symbol && (
                <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                  Symbol: {filters.symbol}
                </span>
              )}
            </div>
            <button
              onClick={clearFilters}
              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300"
            >
              Clear All
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th
                  onClick={() => handleSort('timestamp')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  Timestamp {filters.sortBy === 'timestamp' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th
                  onClick={() => handleSort('exchange')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  Exchange {filters.sortBy === 'exchange' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th
                  onClick={() => handleSort('symbol')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  Symbol {filters.sortBy === 'symbol' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Signal
                </th>
                <th
                  onClick={() => handleSort('signalPrice')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  Price {filters.sortBy === 'signalPrice' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th
                  onClick={() => handleSort('confidence')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  Confidence {filters.sortBy === 'confidence' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Performance
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                      <span className="ml-2 text-gray-500 dark:text-gray-400">Loading signals...</span>
                    </div>
                  </td>
                </tr>
              ) : signals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="text-gray-400 text-4xl mb-2">🔍</div>
                    <p className="text-gray-500 dark:text-gray-400">No signals found</p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                      Try adjusting your filters or date range
                    </p>
                  </td>
                </tr>
              ) : (
                signals.map((signal) => (
                  <tr key={signal._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatTime(signal.timestamp)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {signal.exchange.replace('_', ' ').toUpperCase()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                        {signal.symbol}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">{getSignalIcon(signal.signalName)}</span>
                        <span className="text-sm text-gray-900 dark:text-white">
                          {signal.signalName.replace(/[📈📉🟢🟣✅🔴]/g, '').trim()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatPrice(signal.signalPrice)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${getConfidenceColor(signal.confidence)}`}>
                        {(signal.confidence * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPerformanceColor(signal.performance)}`}>
                        {signal.performance || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="bg-white dark:bg-gray-800 px-4 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={!pagination.hasPrevPage}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={!pagination.hasNextPage}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Showing{' '}
                  <span className="font-medium">{(pagination.currentPage - 1) * pagination.limit + 1}</span>
                  {' '}to{' '}
                  <span className="font-medium">
                    {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)}
                  </span>
                  {' '}of{' '}
                  <span className="font-medium">{pagination.totalCount}</span>
                  {' '}results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    const page = i + 1
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === pagination.currentPage
                            ? 'z-10 bg-indigo-50 dark:bg-indigo-900 border-indigo-500 text-indigo-600 dark:text-indigo-400'
                            : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  })}
                  <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
