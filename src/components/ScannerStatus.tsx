'use client'

interface ScannerStatusProps {
  status: {
    isRunning: boolean
    totalSymbols: number
    processedSymbols: number
    signalsFound: number
    lastScanTime: string | null
    nextScanTime: string | null
    currentExchange: string | null
    currentSymbol: string | null
  }
}

export function ScannerStatus({ status }: ScannerStatusProps) {
  const formatTime = (timeString: string | null) => {
    if (!timeString) return 'N/A'
    return new Date(timeString).toLocaleTimeString()
  }

  const getProgressPercentage = () => {
    if (status.totalSymbols === 0) return 0
    return Math.round((status.processedSymbols / status.totalSymbols) * 100)
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
            status.isRunning ? 'bg-green-500' : 'bg-gray-400'
          }`}>
            <span className="text-white text-sm font-medium">
              {status.isRunning ? '🔄' : '⏸️'}
            </span>
          </div>
        </div>
        <div className="ml-4 flex-1">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            Scanner Status
          </h3>
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Status:
              </span>
              <span className={`text-sm font-medium ${
                status.isRunning ? 'text-green-600' : 'text-gray-500'
              }`}>
                {status.isRunning ? 'Running' : 'Stopped'}
              </span>
            </div>
            
            {status.isRunning && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Progress:
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {status.processedSymbols}/{status.totalSymbols} ({getProgressPercentage()}%)
                  </span>
                </div>
                
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${getProgressPercentage()}%` }}
                  ></div>
                </div>

                {status.currentExchange && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                      Exchange:
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {status.currentExchange.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                )}

                {status.currentSymbol && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                      Symbol:
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {status.currentSymbol}
                    </span>
                  </div>
                )}
              </>
            )}

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Signals Found:
              </span>
              <span className="text-sm font-medium text-blue-600">
                {status.signalsFound}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Last Scan:
              </span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {formatTime(status.lastScanTime)}
              </span>
            </div>

            {status.nextScanTime && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Next Scan:
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {formatTime(status.nextScanTime)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
