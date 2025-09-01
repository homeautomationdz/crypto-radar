'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface ScannerConfig {
  timeframe: string
  quoteCurrency: string
  loopDelaySeconds: number
  performanceCheckDelayHours: number
  VOL_MA_LEN: number
  VOL_STD_LEN: number
  VWAP_LEN: number
  VWAP_SMOOTH_LEN: number
  VWAP_EMA_LEN: number
  VOLATILITY_LOOKBACK_SHORT: number
  VOLATILITY_LOOKBACK_LONG: number
  VOLATILITY_MA_LEN: number
  IBO_RATIO: number
  IBO_MIN_VOLUME_MULTIPLIER: number
  IBO_AVG_VOLUME_LEN: number
  HISTOGRAM_STD_LEN: number
  HISTOGRAM_THRESHOLD_PERCENT: number
}

export default function SettingsPage() {
  const [config, setConfig] = useState<ScannerConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const timeframes = ['1m', '5m', '15m', '30m', '1h', '4h', '1d']
  const quoteCurrencies = ['USDT', 'BUSD', 'BTC', 'ETH']

  const parameterDescriptions = {
    VOL_MA_LEN: 'Volume Moving Average Length - Period for calculating volume moving average',
    VOL_STD_LEN: 'Volume Standard Deviation Length - Period for volume standard deviation calculation',
    VWAP_LEN: 'VWAP Length - Period for Volume Weighted Average Price calculation',
    VWAP_SMOOTH_LEN: 'VWAP Smooth Length - Smoothing period for VWAP distance',
    VWAP_EMA_LEN: 'VWAP EMA Length - Exponential moving average period for VWAP',
    VOLATILITY_LOOKBACK_SHORT: 'Short Volatility Lookback - Short-term volatility calculation period',
    VOLATILITY_LOOKBACK_LONG: 'Long Volatility Lookback - Long-term volatility calculation period',
    VOLATILITY_MA_LEN: 'Volatility MA Length - Moving average period for volatility',
    IBO_RATIO: 'IBO Ratio - Minimum ratio for imbalance detection (buying vs selling volume)',
    IBO_MIN_VOLUME_MULTIPLIER: 'IBO Volume Multiplier - Minimum volume multiplier for big orders',
    IBO_AVG_VOLUME_LEN: 'IBO Average Volume Length - Period for average volume calculation',
    HISTOGRAM_STD_LEN: 'Histogram Standard Deviation Length - Period for histogram calculations',
    HISTOGRAM_THRESHOLD_PERCENT: 'Histogram Threshold Percent - Threshold percentage for signal validation'
  }

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/settings/config')
      if (response.ok) {
        const data = await response.json()
        setConfig(data)
      }
    } catch (error) {
      console.error('Failed to fetch config:', error)
      setMessage({ type: 'error', text: 'Failed to load configuration' })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!config) return

    setSaving(true)
    setMessage(null)
    
    try {
      const response = await fetch('/api/settings/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      })

      if (response.ok) {
        const data = await response.json()
        setConfig(data.config)
        setMessage({ type: 'success', text: 'Configuration updated successfully!' })
      } else {
        throw new Error('Failed to update configuration')
      }
    } catch (error) {
      console.error('Failed to save config:', error)
      setMessage({ type: 'error', text: 'Failed to save configuration' })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all parameters to default values?')) {
      setConfig({
        timeframe: '30m',
        quoteCurrency: 'USDT',
        loopDelaySeconds: 600,
        performanceCheckDelayHours: 4,
        VOL_MA_LEN: 610,
        VOL_STD_LEN: 610,
        VWAP_LEN: 20,
        VWAP_SMOOTH_LEN: 10,
        VWAP_EMA_LEN: 5,
        VOLATILITY_LOOKBACK_SHORT: 10,
        VOLATILITY_LOOKBACK_LONG: 100,
        VOLATILITY_MA_LEN: 20,
        IBO_RATIO: 3.0,
        IBO_MIN_VOLUME_MULTIPLIER: 1.5,
        IBO_AVG_VOLUME_LEN: 20,
        HISTOGRAM_STD_LEN: 50,
        HISTOGRAM_THRESHOLD_PERCENT: 33.0
      })
      setMessage({ type: 'success', text: 'Configuration reset to defaults' })
    }
  }

  const updateConfig = (key: keyof ScannerConfig, value: string | number) => {
    if (!config) return
    
    setConfig({
      ...config,
      [key]: value
    })
  }

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <span className="ml-3 text-gray-500 dark:text-gray-400">Loading settings...</span>
        </div>
      </div>
    )
  }

  if (!config) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="text-center">
          <p className="text-red-600">Failed to load configuration</p>
          <button
            onClick={fetchConfig}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Retry
          </button>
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
              Scanner Settings
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Configure scanner parameters and Pine Script indicators
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleReset}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              🔄 Reset to Defaults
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

      {/* Message */}
      {message && (
        <div className={`mb-6 p-4 rounded-md ${
          message.type === 'success' 
            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200' 
            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200'
        }`}>
          {message.text}
        </div>
      )}

      {/* Basic Scanner Settings */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Basic Scanner Configuration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Timeframe
            </label>
            <select
              value={config.timeframe}
              onChange={(e) => updateConfig('timeframe', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {timeframes.map(tf => (
                <option key={tf} value={tf}>{tf}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Quote Currency
            </label>
            <select
              value={config.quoteCurrency}
              onChange={(e) => updateConfig('quoteCurrency', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {quoteCurrencies.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Scan Interval (seconds)
            </label>
            <input
              type="number"
              value={config.loopDelaySeconds}
              onChange={(e) => updateConfig('loopDelaySeconds', parseInt(e.target.value))}
              min="60"
              max="3600"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Performance Check Delay (hours)
            </label>
            <input
              type="number"
              value={config.performanceCheckDelayHours}
              onChange={(e) => updateConfig('performanceCheckDelayHours', parseInt(e.target.value))}
              min="1"
              max="24"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Pine Script Parameters */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Pine Script Indicator Parameters
        </h2>
        <div className="space-y-6">
          {/* Volume Parameters */}
          <div>
            <h3 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">
              📊 Volume Parameters
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Volume MA Length
                </label>
                <input
                  type="number"
                  value={config.VOL_MA_LEN}
                  onChange={(e) => updateConfig('VOL_MA_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VOL_MA_LEN}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Volume STD Length
                </label>
                <input
                  type="number"
                  value={config.VOL_STD_LEN}
                  onChange={(e) => updateConfig('VOL_STD_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VOL_STD_LEN}
                </p>
              </div>
            </div>
          </div>

          {/* VWAP Parameters */}
          <div>
            <h3 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">
              📈 VWAP Parameters
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  VWAP Length
                </label>
                <input
                  type="number"
                  value={config.VWAP_LEN}
                  onChange={(e) => updateConfig('VWAP_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VWAP_LEN}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  VWAP Smooth Length
                </label>
                <input
                  type="number"
                  value={config.VWAP_SMOOTH_LEN}
                  onChange={(e) => updateConfig('VWAP_SMOOTH_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VWAP_SMOOTH_LEN}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  VWAP EMA Length
                </label>
                <input
                  type="number"
                  value={config.VWAP_EMA_LEN}
                  onChange={(e) => updateConfig('VWAP_EMA_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VWAP_EMA_LEN}
                </p>
              </div>
            </div>
          </div>

          {/* Volatility Parameters */}
          <div>
            <h3 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">
              📊 Volatility Parameters
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Short Volatility Lookback
                </label>
                <input
                  type="number"
                  value={config.VOLATILITY_LOOKBACK_SHORT}
                  onChange={(e) => updateConfig('VOLATILITY_LOOKBACK_SHORT', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VOLATILITY_LOOKBACK_SHORT}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Long Volatility Lookback
                </label>
                <input
                  type="number"
                  value={config.VOLATILITY_LOOKBACK_LONG}
                  onChange={(e) => updateConfig('VOLATILITY_LOOKBACK_LONG', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VOLATILITY_LOOKBACK_LONG}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Volatility MA Length
                </label>
                <input
                  type="number"
                  value={config.VOLATILITY_MA_LEN}
                  onChange={(e) => updateConfig('VOLATILITY_MA_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.VOLATILITY_MA_LEN}
                </p>
              </div>
            </div>
          </div>

          {/* IBO Parameters */}
          <div>
            <h3 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">
              ⚖️ IBO (Imbalance Bar Order) Parameters
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  IBO Ratio
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.IBO_RATIO}
                  onChange={(e) => updateConfig('IBO_RATIO', parseFloat(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.IBO_RATIO}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  IBO Volume Multiplier
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.IBO_MIN_VOLUME_MULTIPLIER}
                  onChange={(e) => updateConfig('IBO_MIN_VOLUME_MULTIPLIER', parseFloat(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.IBO_MIN_VOLUME_MULTIPLIER}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  IBO Average Volume Length
                </label>
                <input
                  type="number"
                  value={config.IBO_AVG_VOLUME_LEN}
                  onChange={(e) => updateConfig('IBO_AVG_VOLUME_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.IBO_AVG_VOLUME_LEN}
                </p>
              </div>
            </div>
          </div>

          {/* Histogram Parameters */}
          <div>
            <h3 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">
              📊 Histogram Parameters
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Histogram STD Length
                </label>
                <input
                  type="number"
                  value={config.HISTOGRAM_STD_LEN}
                  onChange={(e) => updateConfig('HISTOGRAM_STD_LEN', parseInt(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.HISTOGRAM_STD_LEN}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Histogram Threshold Percent
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={config.HISTOGRAM_THRESHOLD_PERCENT}
                  onChange={(e) => updateConfig('HISTOGRAM_THRESHOLD_PERCENT', parseFloat(e.target.value))}
                  min="0"
                  max="100"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {parameterDescriptions.HISTOGRAM_THRESHOLD_PERCENT}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              💾 Save Configuration
            </>
          )}
        </button>
      </div>
    </div>
  )
}
