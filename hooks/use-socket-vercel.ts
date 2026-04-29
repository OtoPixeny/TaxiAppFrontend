import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

export const useSocketVercel = (userId?: string) => {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    // For Vercel deployment, use the same domain
    const socketUrl = process.env.NODE_ENV === 'production' 
      ? window.location.origin 
      : 'http://localhost:3000'

    socketRef.current = io(socketUrl, {
      path: '/api/socket',
      transports: ['websocket', 'polling']
    })

    const socket = socketRef.current

    // Connect as rider if userId provided
    if (userId) {
      socket.emit('rider-connect', userId)
    }

    return () => {
      socket.disconnect()
    }
  }, [userId])

  return socketRef.current
}
