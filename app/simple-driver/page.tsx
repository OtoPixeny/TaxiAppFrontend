'use client'

import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'

export default function SimpleDriverPage() {
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [logs, setLogs] = useState<string[]>([])

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  useEffect(() => {
    addLog('Initializing socket...')
    
    const socketInstance = io('http://localhost:3002')
    
    socketInstance.on('connect', () => {
      addLog(`✅ Connected! ID: ${socketInstance.id}`)
      setIsConnected(true)
      
      // ავტომატურად გავაკეთ online-ზე
      const driver = {
        id: 'simple-driver-id',
        user_id: 'simple-driver-user-id',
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
      
      addLog('🚗 Going online...')
      addLog(`Driver ID: ${driver.id}`)
      addLog(`Location: ${driver.current_lat}, ${driver.current_lng}`)
      
      socketInstance.emit('driver-online', driver)
      addLog('✅ Driver online event sent!')
    })

    socketInstance.on('disconnect', () => {
      addLog('❌ Disconnected')
      setIsConnected(false)
    })

    socketInstance.on('ride-request', (ride) => {
      addLog(`🎯 RIDE REQUEST!`)
      addLog(`From: ${ride.pickup_address}`)
      addLog(`To: ${ride.dropoff_address}`)
      addLog(`Price: ${ride.estimated_price} ₾`)
      addLog(`Ride ID: ${ride.id}`)
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-center">🚗 Simple Driver Test</h1>
      
      <div className="space-y-4">
        {/* Status */}
        <div className={`p-4 rounded-lg text-center ${
          isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          <h2 className="font-bold text-lg">
            {isConnected ? '✅ Connected to Server' : '❌ Not Connected'}
          </h2>
        </div>

        {/* Logs */}
        <div className="bg-black text-green-400 p-4 rounded-lg h-96 overflow-y-auto">
          <h2 className="font-bold mb-2">📋 Logs:</h2>
          <div className="font-mono text-sm space-y-1">
            {logs.length === 0 ? (
              <p className="text-gray-500">No logs yet...</p>
            ) : (
              logs.map((log, index) => <div key={index}>{log}</div>)
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
          <h2 className="font-bold text-blue-900 mb-2">📋 Test Steps:</h2>
          <ol className="text-blue-800 space-y-1 text-sm list-decimal list-inside">
            <li>1. This page should auto-connect to WebSocket server</li>
            <li>2. You should see "Going online..." message</li>
            <li>3. Open rider page and create a ride</li>
            <li>4. Check if ride request appears here</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
