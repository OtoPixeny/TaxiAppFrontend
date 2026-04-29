'use client'

import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import type { Ride, Driver } from '@/lib/types'

interface UseSocketReturn {
  goOnline: (driver: Driver) => void
  goOffline: (driverId: string) => void
  updateLocation: (lat: number, lng: number) => void
  rideRequest: Ride | null
  acceptRide: (rideId: string, driverId?: string) => void
  rejectRide: (rideId: string, driverId?: string) => void
  requestRide: (ride: Ride) => void
  rideStatus: string | null
  error: string | null
  isConnected: boolean
  socket: any
}

export const useSocket = (role: 'rider' | 'driver', userId?: string): UseSocketReturn => {
  const [socket, setSocket] = useState<any>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [rideRequest, setRideRequest] = useState<Ride | null>(null)
  const [rideStatus, setRideStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log('Initializing socket connection to port 3002')
    console.log('Socket params:', { role, userId })
    const socketInstance = io('http://localhost:3002', {
      transports: ['websocket', 'polling'],
      forceNew: true
    })

    socketInstance.on('connect', () => {
      console.log('✅ Connected to socket server, ID:', socketInstance.id)
      console.log('Role:', role, 'User ID:', userId)
      setIsConnected(true)
      
      if (userId) {
        if (role === 'rider') {
          console.log('🏃 Emitting rider-connect for:', userId)
          socketInstance.emit('rider-connect', userId)
        } else if (role === 'driver') {
          console.log('🚗 Driver connected, waiting for driver-online event')
        }
      } else {
        console.log('❌ No user ID provided')
      }
    })

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from socket server')
      setIsConnected(false)
    })

    // Driver events
    socketInstance.on('ride-request', (ride: Ride) => {
      console.log('🚗 Ride request received:', ride)
      setRideRequest(ride)
    })

    socketInstance.on('ride-accepted', (data: any) => {
      console.log('✅ Ride accepted:', data)
      setRideStatus('accepted')
      setRideRequest(null)
    })

    socketInstance.on('ride-rejected', (data: any) => {
      console.log('❌ Ride rejected:', data)
      setRideRequest(null)
    })

    // Rider events
    socketInstance.on('no-drivers-available', (data: any) => {
      console.log('❌ No drivers available for ride:', data.rideId)
      setError('No drivers available')
      setRideStatus('no-drivers')
    })

    socketInstance.on('ride-timeout', (data: any) => {
      console.log('⏰ Ride timeout:', data.rideId)
      setError('Ride request timed out')
      setRideStatus('timeout')
    })

    socketInstance.on('ride-taken', (data: any) => {
      console.log('🚕 Ride taken by another driver:', data.rideId)
      setError('Ride taken by another driver')
      setRideStatus('taken')
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.disconnect()
    }
  }, [role, userId])

  const goOnline = (driver: Driver) => {
    console.log('goOnline called:', { socket: !!socket, role, driverId: driver.id, connected: socket?.connected })
    if (socket && role === 'driver' && socket.connected) {
      console.log('Emitting driver-online:', driver)
      socket.emit('driver-online', driver)
      
      // დავაყენოთ დამადასტურებელი ტაიმერი
      setTimeout(() => {
        console.log('Checking if driver is online after emit...')
      }, 1000)
    } else {
      console.log('Cannot go online - socket not ready or not driver or not connected')
      // თუ სოკეტი არ არის დაკავშირებული, დაველოდოთ რამდენიმე წამი
      if (socket && !socket.connected) {
        console.log('Socket not connected, waiting...')
        setTimeout(() => {
          if (socket.connected) {
            console.log('Socket reconnected, trying goOnline again')
            goOnline(driver)
          }
        }, 2000)
      }
    }
  }

  const goOffline = (driverId: string) => {
    if (socket && socket.connected) {
      console.log('Emitting driver-offline:', driverId)
      socket.emit('driver-offline', driverId)
    }
  }

  const updateLocation = (lat: number, lng: number) => {
    if (socket && socket.connected && role === 'driver') {
      socket.emit('update-location', { driverId: userId, lat, lng })
    }
  }

  const acceptRide = (rideId: string, driverId?: string) => {
    if (socket && socket.connected) {
      socket.emit('accept-ride', { rideId, driverId: driverId || userId })
    }
  }

  const rejectRide = (rideId: string, driverId?: string) => {
    if (socket && socket.connected) {
      socket.emit('reject-ride', { rideId, driverId: driverId || userId })
    }
  }

  const requestRide = (ride: Ride) => {
    console.log('requestRide called:', { socket: !!socket, role, rideId: ride.id, connected: socket?.connected })
    if (socket && role === 'rider' && socket.connected) {
      console.log('Emitting request-ride:', ride)
      socket.emit('request-ride', ride)
    } else {
      console.log('Cannot request ride - socket not ready or not rider or not connected')
      setError('Not connected to server')
    }
  }

  return {
    goOnline,
    goOffline,
    updateLocation,
    rideRequest,
    acceptRide,
    rejectRide,
    requestRide,
    rideStatus,
    error,
    isConnected,
    socket
  }
}
