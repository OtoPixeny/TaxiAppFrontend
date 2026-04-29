'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { io } from 'socket.io-client'
import type { Ride, Driver, Location } from '@/lib/types'

interface SocketContextType {
  socket: any
  isConnected: boolean
  rideRequest: Ride | null
  rideStatus: string | null
  error: string | null
  requestRide: (ride: Ride) => void
  driverLocation: Location | null
  acceptedRide: Ride | null
  // Driver functions
  goOnline: (driver: Driver) => void
  goOffline: (driverId: string) => void
  acceptRide: (rideId: string, driverId?: string) => void
  rejectRide: (rideId: string, driverId?: string) => void
  updateDriverLocation: (lat: number, lng: number) => void
}

const SocketContext = createContext<SocketContextType | null>(null)

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [rideRequest, setRideRequest] = useState<Ride | null>(null)
  const [rideStatus, setRideStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [driverLocation, setDriverLocation] = useState<Location | null>(null)
  const [acceptedRide, setAcceptedRide] = useState<Ride | null>(null)

  useEffect(() => {
    console.log('🔄 Initializing global socket connection')
    
    // For Vercel deployment, use the same domain with /api/socket path
    const socketUrl = process.env.NODE_ENV === 'production' 
      ? window.location.origin 
      : 'http://localhost:3002'
    
    const socketConfig = process.env.NODE_ENV === 'production'
      ? { path: '/api/socket', transports: ['websocket', 'polling'] as ['websocket', 'polling'] }
      : { transports: ['websocket', 'polling'], forceNew: true as const }
    
    const socketInstance = io(socketUrl, socketConfig)

    socketInstance.on('connect', () => {
      console.log('✅ Global socket connected, ID:', socketInstance.id)
      setIsConnected(true)
    })

    socketInstance.on('disconnect', () => {
      console.log('❌ Global socket disconnected')
      setIsConnected(false)
      
      // Auto-reconnect after 2 seconds
      setTimeout(() => {
        console.log('🔄 Attempting to reconnect...')
        socketInstance.connect()
      }, 2000)
    })

    // Driver events
    socketInstance.on('ride-request', (ride: Ride) => {
      console.log('🚗 Global ride request received:', ride)
      setRideRequest(ride)
    })

    // Rider events
    socketInstance.on('ride-accepted', (data: any) => {
      console.log('✅ Global ride accepted:', data)
      setRideStatus('accepted')
      setRideRequest(null)
      // The ride data is sent directly as data, not as data.ride
      if (data && data.id) {
        setAcceptedRide(data)
      }
    })

    socketInstance.on('ride-status-update', (data: any) => {
      console.log('🔄 Global ride status update:', data)
      setRideStatus(data.status)
    })

    socketInstance.on('driver-location', (data: any) => {
      console.log('📍 Global driver location update:', data)
      setDriverLocation(data.location)
    })

    socketInstance.on('no-drivers-available', (data: any) => {
      console.log('❌ Global no drivers available:', data.rideId)
      setError('No drivers available')
      setRideStatus('no-drivers')
    })

    socketInstance.on('ride-timeout', (data: any) => {
      console.log('⏰ Global ride timeout:', data.rideId)
      setError('Ride request timed out')
      setRideStatus('timeout')
    })

    socketInstance.on('ride-taken', (data: any) => {
      console.log('🚕 Global ride taken by another driver:', data.rideId)
      setError('Ride taken by another driver')
      setRideStatus('taken')
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  const requestRide = (ride: Ride) => {
    if (socket && socket.connected) {
      console.log('🚗 Global requesting ride:', ride)
      socket.emit('request-ride', ride)
    } else {
      console.log('❌ Global socket not connected')
      setError('Not connected to server')
    }
  }

  // Driver functions
  const goOnline = (driver: Driver) => {
    if (socket && socket.connected) {
      console.log('🚗 Global driver going online:', driver)
      socket.emit('driver-online', driver)
    }
  }

  const goOffline = (driverId: string) => {
    if (socket && socket.connected) {
      console.log('🚗 Global driver going offline:', driverId)
      socket.emit('driver-offline', driverId)
    }
  }

  const acceptRide = (rideId: string, driverId?: string) => {
    if (socket && socket.connected) {
      console.log('🚗 Global accepting ride:', rideId, driverId)
      socket.emit('accept-ride', { rideId, driverId })
    }
  }

  const rejectRide = (rideId: string, driverId?: string) => {
    if (socket && socket.connected) {
      console.log('🚗 Global rejecting ride:', rideId, driverId)
      socket.emit('reject-ride', { rideId, driverId })
    }
  }

  const updateDriverLocation = (lat: number, lng: number) => {
    if (socket && socket.connected) {
      socket.emit('update-location', { driverId: 'current-driver', lat, lng })
    }
  }

  const value: SocketContextType = {
    socket,
    isConnected,
    rideRequest,
    rideStatus,
    error,
    requestRide,
    driverLocation,
    acceptedRide,
    goOnline,
    goOffline,
    acceptRide,
    rejectRide,
    updateDriverLocation
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocketContext() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocketContext must be used within SocketProvider')
  }
  return context
}
