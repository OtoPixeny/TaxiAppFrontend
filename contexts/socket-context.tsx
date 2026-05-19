'use client'

import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useMemo } from 'react'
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
  setDriverLocation: (location: Location | null) => void
  // Rider functions
  connectAsRider: (riderId: string) => void
  startMockDriver: (riderId: string, pickupLat: number, pickupLng: number) => void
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
    console.log('🔄 Initializing real socket connection')
    
    // Only create socket if it doesn't exist
    if (socket) {
      console.log('⚠️ Socket already exists, skipping initialization')
      return
    }
    
    // Create real socket instance with better error handling
    const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'https://taxiappfrontend.onrender.com', {
      autoConnect: false, // Don't auto-connect immediately
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 3,
      timeout: 10000,
      transports: ['websocket', 'polling'] // Try websocket first
    })

    // Manually connect with error handling
    const connectWithTimeout = () => {
      try {
        socketInstance.connect()
      } catch (error) {
        console.error('❌ Failed to connect socket:', error)
        setError('Failed to establish socket connection')
      }
    }

    // Connection handlers
    socketInstance.on('connect', () => {
      console.log('✅ Socket connected:', socketInstance.id)
      setIsConnected(true)
      setError(null)
    })

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason)
      setIsConnected(false)
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, don't reconnect automatically
        socketInstance.connect()
      }
    })

    socketInstance.on('connect_error', (error) => { 
      console.error('❌ Socket connection error:', error)
      setIsConnected(false)
      setError('Socket connection failed. Server may be unavailable.')
    })

    // Listen for ride requests as driver
    socketInstance.on('ride-request', (ride: Ride) => {
      console.log('🚗 Received ride request:', ride)
      setRideRequest(ride)
    })

    // Listen for ride status updates as rider
    socketInstance.on('ride-status-update', (data: { status: string, ride: Ride }) => {
      console.log('📊 Ride status update:', data)
      setRideStatus(data.status)
      if (data.status === 'accepted') {
        setAcceptedRide(data.ride)
      }
    })

    // Listen for ride accepted events as rider
    socketInstance.on('ride-accepted', (ride: Ride) => {
      console.log('✅ Ride accepted by driver:', ride)
      setRideStatus('accepted')
      setAcceptedRide(ride)
    })

    // Listen for driver location updates
    socketInstance.on('driver-location-update', (data: any) => {
      console.log('📍 Driver location update received:', data)
      
      // Handle different data structures
      let location: Location | null = null
      
      if (data.location) {
        // From driver dashboard: { location: Location, rideId: string, riderId: string }
        location = data.location
      } else if (data.lat && data.lng) {
        // Direct location: { lat: number, lng: number }
        location = { lat: data.lat, lng: data.lng }
      } else if (data.lat && data.lng) {
        // Alternative structure
        location = { lat: data.lat, lng: data.lng }
      }
      
      if (location) {
        console.log('✅ Setting driver location:', location)
        setDriverLocation(location)
      } else {
        console.log('❌ Invalid location data:', data)
      }
    })

    // Listen for drivers viewing the ride request
    socketInstance.on('drivers-viewing', (data: { rideId: string, driverCount: number }) => {
      console.log('👀 Drivers are viewing ride request:', data)
      setRideStatus('drivers-viewing')
    })

    setSocket(socketInstance)
    
    // Connect with delay to avoid immediate errors
    setTimeout(connectWithTimeout, 100)

    // Cleanup on unmount
    return () => {
      console.log('🧹 Cleaning up socket connection')
      if (socketInstance) {
        socketInstance.removeAllListeners()
        socketInstance.disconnect()
      }
      setSocket(null)
      setIsConnected(false)
    }
  }, [])

  // Real socket functions
  const requestRide = useCallback((ride: Ride) => {
    console.log('🚗 Sending ride request via socket:', ride)
    
    if (socket && isConnected) {
      socket.emit('request-ride', ride)
      console.log('✅ Ride request sent via socket')
    } else {
      console.error('❌ Socket not connected, cannot send ride request')
      setError('Socket connection required to request rides')
    }
  }, [socket, isConnected])

  const goOnline = useCallback((driver: Driver) => {
    console.log('🚗 Driver going online:', driver)
    if (socket && isConnected) {
      socket.emit('driver-online', driver)
      console.log('✅ Driver online status sent via socket')
    } else {
      console.error('❌ Socket not connected, cannot go online')
    }
  }, [socket, isConnected])

  const goOffline = useCallback((driverId: string) => {
    console.log('🚗 Driver going offline:', driverId)
    if (socket && isConnected) {
      socket.emit('driver-offline', driverId)
      console.log('✅ Driver offline status sent via socket')
    } else {
      console.error('❌ Socket not connected, cannot go offline')
    }
  }, [socket, isConnected])

  const acceptRide = useCallback((rideId: string, driverId?: string) => {
    console.log('✅ Accepting ride:', rideId, driverId)
    if (socket && isConnected) {
      socket.emit('accept-ride', { rideId, driverId })
      console.log('✅ Ride acceptance sent via socket')
    } else {
      console.error('❌ Socket not connected, cannot accept ride')
    }
  }, [socket, isConnected])

  const rejectRide = useCallback((rideId: string, driverId?: string) => {
    console.log('❌ Rejecting ride:', rideId, driverId)
    if (socket && isConnected) {
      socket.emit('reject-ride', { rideId, driverId })
      console.log('✅ Ride rejection sent via socket')
    } else {
      console.error('❌ Socket not connected, cannot reject ride')
    }
  }, [socket, isConnected])

  const connectAsRider = useCallback((riderId: string) => {
    console.log('🏃 Connecting as rider:', riderId)
    if (socket && isConnected) {
      socket.emit('rider-connect', riderId)
      console.log('✅ Rider connected via socket')
    } else {
      console.error('❌ Socket not connected, cannot connect as rider')
    }
  }, [socket, isConnected])

  const startMockDriver = useCallback((riderId: string, pickupLat: number, pickupLng: number) => {
    console.log('🤖 Starting mock driver for rider:', riderId)
    if (socket && isConnected) {
      socket.emit('start-mock-driver', { riderId, pickupLat, pickupLng })
      console.log('✅ Mock driver started via socket')
    } else {
      console.error('❌ Socket not connected, cannot start mock driver')
    }
  }, [socket, isConnected])

  const updateDriverLocation = useCallback((lat: number, lng: number) => {
    console.log('📍 Updating driver location:', lat, lng)
    setDriverLocation({ lat, lng })
    if (socket && isConnected) {
      socket.emit('driver-location-update', { lat, lng })
      console.log('✅ Driver location sent via socket')
    }
  }, [socket, isConnected])

  const setDriverLocationFunc = useCallback((location: Location | null) => {
    console.log('📍 Setting driver location directly:', location)
    setDriverLocation(location)
  }, [])

  const value = useMemo(() => ({
    socket,
    isConnected,
    rideRequest,
    rideStatus,
    error,
    requestRide,
    driverLocation,
    acceptedRide,
    setDriverLocation: setDriverLocationFunc,
    connectAsRider,
    startMockDriver,
    goOnline,
    goOffline,
    acceptRide,
    rejectRide,
    updateDriverLocation
  }), [
    socket,
    isConnected,
    rideRequest,
    rideStatus,
    error,
    requestRide,
    driverLocation,
    acceptedRide,
    setDriverLocationFunc,
    connectAsRider,
    startMockDriver,
    goOnline,
    goOffline,
    acceptRide,
    rejectRide,
    updateDriverLocation
  ])

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocketContext() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider')
  }
  return context
}
