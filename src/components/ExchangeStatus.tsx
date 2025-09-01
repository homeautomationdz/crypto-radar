'use client'

interface ExchangeStatusProps {
  status: {
    binance_spot: boolean
    binance_futures: boolean
    mexc_spot: boolean
  }
}

export function ExchangeStatus({ status }: ExchangeStatusProps) {
  const exchanges = [
    { key: 'binance_spot', name: 'Binance Spot', icon: '🟡' },
    { key: 'binance_futures', name: 'Binance Futures', icon: '🟠' },
    { key: 'mexc_spot', name: 'MEXC Spot', icon: '🔵' }
  ]

  const connectedCount = Object.values(status).filter(Boolean).length
  const totalCount = Object.keys(status).length

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
            connectedCount === totalCount ? 'bg-green-500' : 
            connectedCount > 0 ? 'bg-yellow-500' : 'bg-red-500'
          }`}>
            <span className="text-white text-sm font-medium">🌐</span>
          </div>
        </div>
        <div className="ml-4 flex-1">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            Exchanges
          </h3>
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Connected:
              </span>
              <span className={`text-sm font-medium ${
                connectedCount === totalCount ? 'text-green-600' : 
                connectedCount > 0 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {connectedCount}/{totalCount}
              </span>
            </div>

            <div className="space-y-1">
              {exchanges.map((exchange) => (
                <div key={exchange.key} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">{exchange.icon}</span>
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                      {exchange.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 rounded-full ${
                      status[exchange.key as keyof typeof status] ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <span className={`text-xs font-medium ${
                      status[exchange.key as keyof typeof status] ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {status[exchange.key as keyof typeof status] ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Connection Status Bar */}
            <div className="mt-3">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    connectedCount === totalCount ? 'bg-green-500' : 
                    connectedCount > 0 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${(connectedCount / totalCount) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
              {connectedCount === totalCount ? 'All exchanges connected' :
               connectedCount > 0 ? 'Some exchanges offline' : 'All exchanges offline'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
