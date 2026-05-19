'use client'

import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import type { Driver, Ride } from '@/lib/types'

export default function TestRidePage() {
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [logs, setLogs] = useState<string[]>([])
  const [rideRequest, setRideRequest] = useState<Ride | null>(null)
  const [isDriverOnline, setIsDriverOnline] = useState(false)
  const [driverStats, setDriverStats] = useState({
    rating: 4.8,
    totalRides: 156
  })
  const [activeDriverCount, setActiveDriverCount] = useState(0)

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  useEffect(() => {
    addLog('🚀 Initializing socket connection...')
    
    const socketInstance = io('https://taxiappfrontend.onrender.com', {
      transports: ['websocket', 'polling']
    })

    socketInstance.on('connect', () => {
      addLog(`✅ Connected to socket server, ID: ${socketInstance.id}`)
      setIsConnected(true)
      // Connect as rider
      socketInstance.emit('rider-connect', 'test-rider-id')
      addLog('👤 Connected as rider')
    })

    socketInstance.on('disconnect', () => {
      addLog('❌ Disconnected from socket server')
      setIsConnected(false)
      setIsDriverOnline(false)
    })

    socketInstance.on('ride-request', (ride) => {
      addLog(`🚗 RIDE REQUEST RECEIVED!`)
      addLog(`📍 From: ${ride.pickup_address}`)
      addLog(`📍 To: ${ride.dropoff_address}`)
      addLog(`💰 Price: ${ride.estimated_price} ₾`)
      addLog(`⏱️ Distance: ${ride.distance} km`)
      setRideRequest(ride)
    })

    socketInstance.on('ride-accepted', (data) => {
      addLog(`✅ Ride accepted by driver: ${data.driverId}`)
      setRideRequest(null)
    })

    socketInstance.on('ride-rejected', (data) => {
      addLog(`❌ Ride rejected by driver: ${data.driverId}`)
      setRideRequest(null)
    })

    socketInstance.on('no-drivers-available', (data) => {
      addLog(`❌ No drivers available for ride: ${data.rideId}`)
    })

    socketInstance.on('ride-timeout', (data) => {
      addLog(`⏰ Ride request timed out: ${data.rideId}`)
      setRideRequest(null)
    })

    socketInstance.on('active-drivers-count', (count) => {
      addLog(`📊 Active drivers: ${count}`)
      setActiveDriverCount(count)
    })

    socketInstance.on('ride-taken', (data) => {
      addLog(`🚗 Ride taken by another driver: ${data.rideId}`)
      setRideRequest(null)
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
        rating: driverStats.rating,
        total_rides: driverStats.totalRides,
        created_at: new Date().toISOString(),
      }
      
      addLog('🟢 Going online with driver data...')
      addLog(`📍 Location: ${driver.current_lat}, ${driver.current_lng}`)
      addLog(`✅ Available: ${driver.is_available}`)
      addLog(`⭐ Rating: ${driver.rating}`)
      addLog(`🚗 Car: ${driver.car_model} ${driver.car_color}`)
      
      socket.emit('driver-online', driver)
      addLog('📡 Emitted driver-online event')
      setIsDriverOnline(true)
    }
  }

  const goOffline = () => {
    if (socket && isConnected) {
      addLog('🔴 Going offline')
      socket.emit('driver-offline', 'test-driver-id')
      addLog('📡 Emitted driver-offline event')
      setIsDriverOnline(false)
      setRideRequest(null)
    }
  }

  const acceptRide = () => {
    if (socket && isConnected && rideRequest) {
      addLog(`✅ Accepting ride: ${rideRequest.id}`)
      socket.emit('accept-ride', { rideId: rideRequest.id, driverId: 'test-driver-id' })
      addLog('📡 Emitted accept-ride event')
      setDriverStats(prev => ({
        ...prev,
        totalRides: prev.totalRides + 1
      }))
    }
  }

  const rejectRide = () => {
    if (socket && isConnected && rideRequest) {
      addLog(`❌ Rejecting ride: ${rideRequest.id}`)
      socket.emit('reject-ride', { rideId: rideRequest.id, driverId: 'test-driver-id' })
      addLog('📡 Emitted reject-ride event')
    }
  }

  const createRide = () => {
    if (socket && isConnected) {
      const ride: Ride = {
        id: `ride-${Date.now()}`,
        rider_id: 'test-rider-id',
        driver_id: null,
        pickup_address: 'Batu, Zviad Gamsakhurdia Street, Old Batumi',
        dropoff_address: 'Salami Street, Betlemi, Kala',
        pickup_lat: 41.6497208,
        pickup_lng: 41.6421356,
        dropoff_lat: 41.6421356,
        dropoff_lng: 41.6497208,
        status: 'pending',
        estimated_price: 15.50,
        distance: 2.3,
        duration: 8,
        created_at: new Date().toISOString(),
      }
      
      addLog('🚗 Creating ride request...')
      addLog(`📍 From: ${ride.pickup_address}`)
      addLog(`📍 To: ${ride.dropoff_address}`)
      addLog(`💰 Price: ${ride.estimated_price} ₾`)
      
      socket.emit('request-ride', ride)
      addLog('📡 Emitted request-ride event')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">🚕 Taxi Test System</h1>
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${
              isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Driver Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4">
            <h2 className="text-lg font-semibold">🚗 Driver Panel</h2>
          </div>
          
          <div className="p-4">
            {/* Driver Status */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-lg">👨‍✈️</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Test Driver</p>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <span className="flex items-center">
                      ⭐ {driverStats.rating}
                    </span>
                    <span>•</span>
                    <span>{driverStats.totalRides} rides</span>
                  </div>
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                isDriverOnline ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                {isDriverOnline ? 'Online' : 'Offline'}
              </div>
            </div>

            {/* Online/Offline Toggle */}
            <div className="flex space-x-2 mb-4">
              <button
                onClick={goOnline}
                disabled={!isConnected || isDriverOnline}
                className="flex-1 bg-green-500 text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-600 transition-colors"
              >
                🟢 Go Online
              </button>
              <button
                onClick={goOffline}
                disabled={!isConnected || !isDriverOnline}
                className="flex-1 bg-red-500 text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-600 transition-colors"
              >
                🔴 Go Offline
              </button>
            </div>

            {/* Ride Request */}
            {rideRequest && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-yellow-800">🚕 NEW ORDER!</h3>
                  <span className="text-2xl font-bold text-yellow-800">
                    💰 {rideRequest.estimated_price} ₾
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-700 mb-3">
                  <div className="flex items-start">
                    <span className="mr-2">📍</span>
                    <div>
                      <p className="font-medium">Pickup:</p>
                      <p>{rideRequest.pickup_address}</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <span className="mr-2">🎯</span>
                    <div>
                      <p className="font-medium">Dropoff:</p>
                      <p>{rideRequest.dropoff_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <span className="mr-2">⏱️</span>
                    <span>{rideRequest.distance} km • {rideRequest.duration} min</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={acceptRide}
                    className="flex-1 bg-green-500 text-white py-2 rounded-lg font-medium hover:bg-green-600 transition-colors"
                  >
                    ✅ Accept
                  </button>
                  <button
                    onClick={rejectRide}
                    className="flex-1 bg-red-500 text-white py-2 rounded-lg font-medium hover:bg-red-600 transition-colors"
                  >
                    ❌ Reject
                  </button>
                </div>
              </div>
            )}

            {!rideRequest && isDriverOnline && (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">🚗</div>
                <p>Waiting for ride requests...</p>
              </div>
            )}

            {!isDriverOnline && (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">🔴</div>
                <p>Driver is offline</p>
              </div>
            )}
          </div>
        </div>

        {/* Rider Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4">
            <h2 className="text-lg font-semibold">👤 Rider Panel</h2>
          </div>
          
          <div className="p-4">
            {/* Create Ride */}
            <button
              onClick={createRide}
              disabled={!isConnected}
              className="w-full bg-purple-500 text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-purple-600 transition-colors mb-4"
            >
              🚗 Request Ride
            </button>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">📋 How to Test:</h3>
              <ol className="text-blue-800 space-y-2 text-sm">
                <li>1. Click "Go Online" in Driver Panel</li>
                <li>2. Wait for driver to be online (green status)</li>
                <li>3. Click "Request Ride" in Rider Panel</li>
                <li>4. Driver should receive ride request</li>
                <li>5. Driver can Accept or Reject the ride</li>
              </ol>
            </div>

            {/* Status */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Driver Status:</span>
                <span className={`font-medium ${
                  isDriverOnline ? 'text-green-600' : 'text-gray-600'
                }`}>
                  {isDriverOnline ? '🟢 Online' : '🔴 Offline'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Active Ride:</span>
                <span className={`font-medium ${
                  rideRequest ? 'text-yellow-600' : 'text-gray-600'
                }`}>
                  {rideRequest ? '🚕 Pending' : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Active Drivers:</span>
                <span className={`font-medium ${
                  activeDriverCount > 0 ? 'text-green-600' : 'text-gray-600'
                }`}>
                  {activeDriverCount} 🚗
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Console Logs */}
        <div className="lg:col-span-2 bg-gray-900 text-green-400 rounded-xl shadow-sm border border-gray-700 overflow-hidden">
          <div className="bg-gray-800 px-4 py-2 border-b border-gray-700">
            <h3 className="font-mono text-sm">📡 Console Logs</h3>
          </div>
          <div className="p-4 h-64 overflow-y-auto">
            <div className="font-mono text-xs space-y-1">
              {logs.length === 0 ? (
                <p className="text-gray-500">No logs yet...</p>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="whitespace-pre-wrap">{log}</div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
