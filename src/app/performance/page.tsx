'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

interface PerformanceStats {
  totalSignals: number
  goodSignals: number
  badSignals: number
  neutralSignals: number
  winRate: number
}

interface ChartData {
  winRateTrend: Array<{
    date: string
    totalSignals: number
    goodSignals: number
    winRate: number
  }>
  signalTypeDistribution: Array<{
    signalName: string
    count: number
    goodCount: number
    winRate: number
  }>
  performanceByExchange: Array<{
    exchange: string
    totalSignals: number
    goodSignals: number
    badSignals: number
    neutralSignals: number
    winRate: number
  }>
  confidenceDistribution: Array<{
    range: number | string
    count: number
    goodCount: number
    winRate: number
  }>
  hourlyDistribution: Array<{
    hour: number
    count: number
  }>
}

export default function PerformancePage() {
  const [stats, setStats] = useState<PerformanceStats>({
    totalSignals: 0,
    goodSignals: 0,
    badSignals: 0,
    neutralSignals: 0,
    winRate: 0
  })
  const [chartData, setChartData] = useState<ChartData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState(30)
  const [filters, setFilters] = useState({
    signalType: [] as string[],
    exchange: '',
    startDate: '',
    endDate: ''
  })

  const periods = [
    { label: '7 Days', value: 7 },
    { label: '30 Days', value: 30 },
    { label: '90 Days', value: 90 },
    { label: 'All Time', value: 365 }
  ]

  const signalTypes = [
    'Reverss to Buy',
    'In Now'
  ]

  const exchanges = ['binance_spot', 'binance_futures', 'mexc_spot']

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      // Build query parameters
      const params = new URLSearchParams({
        days: selectedPeriod.toString()
      })

      // Add filters
      if (filters.signalType.length > 0) {
        params.append('signalType', filters.signalType.join(','))
      }
      if (filters.exchange) {
        params.append('exchange', filters.exchange)
      }
      if (filters.startDate) {
        params.append('startDate', filters.startDate)
      }
      if (filters.endDate) {
        params.append('endDate', filters.endDate)
      }

      const [statsResponse, chartsResponse] = await Promise.all([
        fetch(`/api/performance/stats?${params}`),
        fetch(`/api/performance/charts?${params}`)
      ])

      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        setStats(statsData)
      }

      if (chartsResponse.ok) {
        const chartsData = await chartsResponse.json()
        setChartData(chartsData)
      }
    } catch (error) {
      console.error('Failed to fetch performance data:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedPeriod, filters])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const dropdown = document.getElementById('performance-signal-type-dropdown');
      const trigger = event.target as Element;
      if (dropdown && !trigger.closest('#performance-signal-type-dropdown') && !trigger.closest('[data-dropdown-trigger]')) {
        dropdown.style.display = 'none';
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [])

  // Filter handler functions
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleSignalTypeToggle = (signalType: string) => {
    setFilters(prev => ({
      ...prev,
      signalType: prev.signalType.includes(signalType)
        ? prev.signalType.filter(type => type !== signalType)
        : [...prev.signalType, signalType]
    }))
  }

  const selectAllSignalTypes = () => {
    setFilters(prev => ({ ...prev, signalType: [...signalTypes] }))
  }

  const clearSignalTypes = () => {
    setFilters(prev => ({ ...prev, signalType: [] }))
  }

  const clearFilters = () => {
    setFilters({
      signalType: [],
      exchange: '',
      startDate: '',
      endDate: ''
    })
  }

  const getWinRateColor = (winRate: number) => {
    if (winRate >= 0.7) return 'text-green-600'
    if (winRate >= 0.5) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getWinRateBgColor = (winRate: number) => {
    if (winRate >= 0.7) return 'bg-green-500'
    if (winRate >= 0.5) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const formatConfidenceRange = (range: number | string) => {
    if (typeof range === 'string') return range
    if (range === 0) return '0-50%'
    if (range === 0.5) return '50-60%'
    if (range === 0.6) return '60-70%'
    if (range === 0.7) return '70-80%'
    if (range === 0.8) return '80-90%'
    if (range === 0.9) return '90-100%'
    return `${Math.round(range * 100)}%+`
  }

  const SimpleBarChart = ({ data, xKey, yKey, title }: {
    data: Array<Record<string, string | number>>
    xKey: string
    yKey: string
    title: string
  }) => {
    if (!data || data.length === 0) return null

    const maxValue = Math.max(...data.map(item => Number(item[yKey])))

    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">{title}</h3>
        <div className="space-y-3">
          {data.map((item, index) => (
            <div key={index} className="flex items-center">
              <div className="w-24 text-sm text-gray-600 dark:text-gray-300 truncate">
                {typeof item[xKey] === 'string' ? 
                  item[xKey].replace(/[📈📉🟢🟣✅🔴]/g, '').trim().substring(0, 15) : 
                  item[xKey]
                }
              </div>
              <div className="flex-1 mx-3">
                <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-4 relative">
                  <div
                    className="bg-indigo-600 h-4 rounded-full flex items-center justify-end pr-2"
                    style={{ width: `${(Number(item[yKey]) / maxValue) * 100}%` }}
                  >
                    <span className="text-xs text-white font-medium">
                      {item[yKey]}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const SimpleLineChart = ({ data, title }: {
    data: Array<{ date: string; winRate: number }>
    title: string
  }) => {
    if (!data || data.length === 0) return null

    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">{title}</h3>
        <div className="h-64 flex items-end space-x-1">
          {data.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="bg-indigo-600 w-full rounded-t"
                style={{ height: `${item.winRate * 100}%` }}
                title={`${item.date}: ${(item.winRate * 100).toFixed(1)}%`}
              ></div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 transform -rotate-45 origin-left">
                {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <span className="ml-3 text-gray-500 dark:text-gray-400">Loading performance data...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Performance Analytics
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Detailed analysis of signal performance and trading statistics
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {periods.map(period => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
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
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Signal Type Filter */}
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
                  const dropdown = document.getElementById('performance-signal-type-dropdown');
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
                id="performance-signal-type-dropdown"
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

          {/* Exchange Filter */}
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

          {/* Start Date Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* End Date Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Active Filters Summary & Clear Button */}
        <div className="flex items-center justify-between mt-4">
          <div className="flex flex-wrap items-center gap-2">
            {(filters.signalType.length > 0 || filters.exchange || filters.startDate || filters.endDate) && (
              <>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active Filters:</span>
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
                {filters.startDate && (
                  <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                    From: {filters.startDate}
                  </span>
                )}
                {filters.endDate && (
                  <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                    To: {filters.endDate}
                  </span>
                )}
              </>
            )}
          </div>
          {(filters.signalType.length > 0 || filters.exchange || filters.startDate || filters.endDate) && (
            <button
              onClick={clearFilters}
              className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">📊</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Total Signals
              </h3>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.totalSignals.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className={`w-8 h-8 rounded-md flex items-center justify-center ${getWinRateBgColor(stats.winRate)}`}>
                <span className="text-white text-sm font-medium">📈</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Win Rate
              </h3>
              <p className={`text-2xl font-bold ${getWinRateColor(stats.winRate)}`}>
                {(stats.winRate * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">✅</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Good Signals
              </h3>
              <p className="text-2xl font-bold text-green-600">
                {stats.goodSignals.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">❌</span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Bad Signals
              </h3>
              <p className="text-2xl font-bold text-red-600">
                {stats.badSignals.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      {chartData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Win Rate Trend */}
          <SimpleLineChart
            data={chartData.winRateTrend}
            title="Win Rate Trend Over Time"
          />

          {/* Signal Type Distribution */}
          <SimpleBarChart
            data={chartData.signalTypeDistribution.slice(0, 8)}
            xKey="signalName"
            yKey="count"
            title="Signal Type Distribution"
          />

          {/* Performance by Exchange */}
          <SimpleBarChart
            data={chartData.performanceByExchange}
            xKey="exchange"
            yKey="totalSignals"
            title="Signals by Exchange"
          />

          {/* Hourly Distribution */}
          <SimpleBarChart
            data={chartData.hourlyDistribution}
            xKey="hour"
            yKey="count"
            title="Signals by Hour of Day"
          />
        </div>
      )}

      {/* Detailed Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Signal Type Performance Table */}
        {chartData && chartData.signalTypeDistribution.length > 0 && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Signal Type Performance
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Signal Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Count
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Win Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {chartData.signalTypeDistribution.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.signalName.replace(/[📈📉🟢🟣✅🔴]/g, '').trim()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${getWinRateColor(item.winRate)}`}>
                          {(item.winRate * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Exchange Performance Table */}
        {chartData && chartData.performanceByExchange.length > 0 && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Exchange Performance
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Exchange
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Win Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {chartData.performanceByExchange.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.exchange.replace('_', ' ').toUpperCase()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {item.totalSignals}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${getWinRateColor(item.winRate)}`}>
                          {(item.winRate * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Confidence Distribution */}
      {chartData && chartData.confidenceDistribution.length > 0 && (
        <div className="mt-6 bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Performance by Confidence Level
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Confidence Range
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Total Signals
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Good Signals
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Win Rate
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {chartData.confidenceDistribution.map((item, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatConfidenceRange(item.range)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {item.count}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                      {item.goodCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${getWinRateColor(item.winRate)}`}>
                        {(item.winRate * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
