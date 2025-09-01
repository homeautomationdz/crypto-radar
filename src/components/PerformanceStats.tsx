'use client'

interface PerformanceStatsProps {
  stats: {
    totalSignals: number
    goodSignals: number
    badSignals: number
    neutralSignals: number
    winRate: number
  }
}

export function PerformanceStats({ stats }: PerformanceStatsProps) {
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

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`w-8 h-8 rounded-md flex items-center justify-center ${getWinRateBgColor(stats.winRate)}`}>
            <span className="text-white text-sm font-medium">📈</span>
          </div>
        </div>
        <div className="ml-4 flex-1">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            Performance
          </h3>
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Win Rate:
              </span>
              <span className={`text-sm font-bold ${getWinRateColor(stats.winRate)}`}>
                {(stats.winRate * 100).toFixed(1)}%
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Total Signals:
              </span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {stats.totalSignals}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3">
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400">Good</div>
                <div className="text-sm font-medium text-green-600">
                  {stats.goodSignals}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400">Neutral</div>
                <div className="text-sm font-medium text-yellow-600">
                  {stats.neutralSignals}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 dark:text-gray-400">Bad</div>
                <div className="text-sm font-medium text-red-600">
                  {stats.badSignals}
                </div>
              </div>
            </div>

            {/* Performance Bar */}
            {stats.totalSignals > 0 && (
              <div className="mt-3">
                <div className="flex rounded-full overflow-hidden h-2">
                  <div 
                    className="bg-green-500"
                    style={{ width: `${(stats.goodSignals / stats.totalSignals) * 100}%` }}
                  ></div>
                  <div 
                    className="bg-yellow-500"
                    style={{ width: `${(stats.neutralSignals / stats.totalSignals) * 100}%` }}
                  ></div>
                  <div 
                    className="bg-red-500"
                    style={{ width: `${(stats.badSignals / stats.totalSignals) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
