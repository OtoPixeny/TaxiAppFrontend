'use client'

import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import type { Driver } from '@/lib/types'

export default function TestDriverPage() {
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [logs, setLogs] = useState<string[]>([])

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  useEffect(() => {
    addLog('Initializing socket connection...')
    
    const socketInstance = io('http://localhost:3002', {
      transports: ['websocket', 'polling']
    })

    socketInstance.on('connect', () => {
      addLog(`Connected to socket server, ID: ${socketInstance.id}`)
      setIsConnected(true)
    })

    socketInstance.on('disconnect', () => {
      addLog('Disconnected from socket server')
      setIsConnected(false)
    })

    socketInstance.on('ride-request', (ride) => {
      addLog(`🚗 RIDE REQUEST RECEIVED: ${ride.id}`)
      addLog(`From: ${ride.pickup_address}`)
      addLog(`To: ${ride.dropoff_address}`)
      addLog(`Price: ${ride.estimated_price} ₾`)
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  const goOnline = () => {
    if (socket && isConnected) {
      const driver: Driver = {
        id: 'test-driver-id',
        user_id: 'test-driver-user-id',
        car_model: 'Mercedes-Benz',
        car_color: 'Black',
        car_plate: 'AA12345',
        license_number: '123456789',
        is_available: true,
        current_lat: 41.6497,
        current_lng: 41.6421,
        rating: 4.8,
        total_rides: 156,
        created_at: new Date().toISOString(),
      }
      
      addLog('Going online with driver data...')
      addLog(`Driver ID: ${driver.id}`)
      addLog(`Location: ${driver.current_lat}, ${driver.current_lng}`)
      addLog(`Available: ${driver.is_available}`)
      
      socket.emit('driver-online', driver)
      addLog('Emitted driver-online event')
    }
  }

  const acceptRide = (rideId: string) => {
    if (socket && isConnected) {
      addLog(`Accepting ride: ${rideId}`)
      socket.emit('accept-ride', { rideId, driverId: 'test-driver-id' })
      addLog('Emitted accept-ride event')
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">🚗 Driver Test Page</h1>
      
      <div className="space-y-6">
        {/* Connection Status */}
        <div className={`p-4 rounded-lg ${isConnected ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'}`}>
          <h2 className="font-bold mb-2">Connection Status</h2>
          <p className={isConnected ? 'text-green-700' : 'text-red-700'}>
            {isConnected ? '✅ Connected to WebSocket Server' : '❌ Not Connected'}
          </p>
        </div>

        {/* Actions */}
        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-4">Actions</h2>
          <div className="space-y-3">
            <button
              onClick={goOnline}
              disabled={!isConnected}
              className="w-full bg-green-500 text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🟢 Go Online
            </button>
          </div>
        </div>

        {/* Logs */}
        <div className="bg-gray-900 text-green-400 p-4 rounded-lg h-96 overflow-y-auto">
          <h2 className="font-bold mb-2">Console Logs</h2>
          <div className="font-mono text-sm space-y-1">
            {logs.length === 0 ? (
              <p className="text-gray-500">No logs yet...</p>
            ) : (
              logs.map((log, index) => (
                <div key={index}>{log}</div>
              ))
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
          <h2 className="font-bold text-blue-900 mb-2">📋 Test Instructions:</h2>
          <ol className="text-blue-800 space-y-1 text-sm">
            <li>1. Click "Go Online" button</li>
            <li>2. Open rider page in another tab</li>
            <li>3. Create a ride request</li>
            <li>4. Check if ride request appears here</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
