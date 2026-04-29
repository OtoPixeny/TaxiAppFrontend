'use client'

import { useState, useEffect, useRef } from 'react'

interface UseSocketReturn {
  requestRide: (ride: any) => void
  rideStatus: string | null
  error: string | null
  isConnected: boolean
}

export function useSocket(role: string, userId?: string): UseSocketReturn {
  const [isConnected, setIsConnected] = useState(false)
  const [rideStatus, setRideStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const socketRef = useRef<any>(null)

  useEffect(() => {
    // Mock WebSocket connection for development
    // In production, this would connect to a real WebSocket server
    const mockConnect = () => {
      setIsConnected(true)
      console.log(`Mock WebSocket connected as ${role}${userId ? ` for user ${userId}` : ''}`)
    }

    const timer = setTimeout(mockConnect, 1000)

    return () => {
      clearTimeout(timer)
      if (socketRef.current) {
        socketRef.current.close()
      }
    }
  }, [role, userId])

  const requestRide = (ride: any) => {
    if (!isConnected) {
      setError('Not connected to server')
      return
    }

    console.log('Mock ride request:', ride)
    
    // Simulate driver finding process
    setTimeout(() => {
      // Randomly simulate success or no drivers available
      const hasDriver = Math.random() > 0.3
      
      // Rider events
      socketRef.current.on('ride-accepted', (ride: any) => {
        console.log('Ride accepted:', ride)
        setRideStatus('accepted')
        setRideRequest(null)
      })
    }, 3000) // Simulate 3 second wait time
  }

  return {
    requestRide,
    rideStatus,
    error,
    isConnected
  }
}
