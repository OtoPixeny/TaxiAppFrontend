'use client'

import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { Ride, Driver } from '@/lib/types'

export const useSocket = (role: 'rider' | 'driver', userId?: string) => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [rideRequest, setRideRequest] = useState<Ride | null>(null)
  const [rideStatus, setRideStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log('Initializing socket connection to port 3002')
    const socketInstance = io('http://localhost:3002', {
      transports: ['websocket', 'polling'],
      forceNew: true
    })

    socketInstance.on('connect', () => {
      console.log('Connected to socket server, ID:', socketInstance.id)
      console.log('Role:', role, 'User ID:', userId)
      setIsConnected(true)
      
      if (userId) {
        if (role === 'rider') {
          console.log('Emitting rider-connect for:', userId)
          socketInstance.emit('rider-connect', userId)
        } else if (role === 'driver') {
          console.log('Driver connected, waiting for driver-online event')
          // Driver will emit 'driver-online' when they go online
        }
      } else {
        console.log('No user ID provided')
      }
    })

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from socket server')
      setIsConnected(false)
    })

    // Driver events
    socketInstance.on('ride-request', (ride: Ride) => {
      console.log('Received ride request:', ride)
      setRideRequest(ride)
    })

    socketInstance.on('ride-taken', (data: { rideId: string }) => {
      console.log('Ride was taken by another driver:', data.rideId)
      setRideRequest(null)
    })

    // Rider events
    socketInstance.on('ride-accepted', (ride: Ride) => {
      console.log('RIDE ACCEPTED EVENT RECEIVED:', ride)
      console.log('Current rideStatus:', rideStatus)
      setRideStatus('accepted')
      setRideRequest(null)
      console.log('Updated rideStatus to accepted')
    })

    socketInstance.on('no-drivers-available', (data: { rideId: string }) => {
      console.log('No drivers available for ride:', data.rideId)
      setError('მძღოლები არ არიან ხელმისაწვდომი')
      setRideStatus('no_drivers')
    })

    socketInstance.on('ride-timeout', (data: { rideId: string }) => {
      console.log('Ride request timed out:', data.rideId)
      setError('შეკვეთის დრო ამოიწურა')
      setRideStatus('timeout')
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
    if (socket && role === 'driver') {
      socket.emit('driver-offline', driverId)
    }
  }

  const updateLocation = (driverId: string, lat: number, lng: number) => {
    if (socket && role === 'driver') {
      socket.emit('update-location', { driverId, lat, lng })
    }
  }

  const requestRide = (ride: Ride) => {
    console.log('requestRide called:', { socket: !!socket, role, rideId: ride.id })
    if (socket && role === 'rider') {
      console.log('Emitting request-ride:', ride)
      setError(null)
      setRideStatus('pending')
      socket.emit('request-ride', ride)
    } else {
      console.log('Cannot request ride - socket not ready or not rider')
    }
  }

  const acceptRide = (rideId: string, driverId: string) => {
    if (socket && role === 'driver') {
      socket.emit('accept-ride', { rideId, driverId })
      setRideRequest(null)
    }
  }

  const rejectRide = (rideId: string, driverId: string) => {
    if (socket && role === 'driver') {
      socket.emit('reject-ride', { rideId, driverId })
      setRideRequest(null)
    }
  }

  return {
    socket,
    isConnected,
    rideRequest,
    rideStatus,
    error,
    goOnline,
    goOffline,
    updateLocation,
    requestRide,
    acceptRide,
    rejectRide,
  }
}
