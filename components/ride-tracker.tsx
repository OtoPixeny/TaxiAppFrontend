'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MapView } from './map-view'
import { BottomSheet } from './bottom-sheet'
import { ActiveRide } from './active-ride'
import { useSocketContext } from '@/contexts/socket-context'
import type { Ride, Location } from '@/lib/types'

interface RideTrackerProps {
  ride: Ride
}

export function RideTracker({ ride }: RideTrackerProps) {
  const router = useRouter()
  const [currentRide, setCurrentRide] = useState<Ride>(ride)
  
  // Listen for socket updates
  const { rideStatus, socket, driverLocation, acceptedRide, setDriverLocation } = useSocketContext()

  // Connect rider to socket when component mounts
  useEffect(() => {
    if (socket?.connected && currentRide.rider_id) {
      console.log('🏃 RideTracker connecting rider to socket:', currentRide.rider_id)
      socket.emit('rider-connect', currentRide.rider_id)
    }
  }, [socket?.connected, currentRide.rider_id])

  // Update ride status when socket receives update
  useEffect(() => {
    console.log('🔄 RideTracker status check:', { rideStatus, currentStatus: currentRide.status })
    
    if (rideStatus === 'accepted' && currentRide.status === 'pending') {
      console.log('Ride accepted via socket in RideTracker, updating status')
      if (acceptedRide) {
        setCurrentRide(acceptedRide)
      } else {
        setCurrentRide(prev => ({ ...prev, status: 'accepted' }))
      }
    } else if (rideStatus === 'arriving' && currentRide.status === 'accepted') {
      console.log('🚗 Driver arrived via socket in RideTracker, updating status to arriving')
      setCurrentRide(prev => ({ ...prev, status: 'arriving' }))
      // When driver arrives, set driver location to pickup location
      setDriverLocation({ lat: currentRide.pickup_lat, lng: currentRide.pickup_lng })
      console.log('📍 Set driver location to pickup:', currentRide.pickup_lat, currentRide.pickup_lng)
    } else if (rideStatus === 'in_progress' && (currentRide.status === 'arriving' || currentRide.status === 'accepted')) {
      console.log('🚀 Trip started via socket in RideTracker, updating status to in_progress')
      setCurrentRide(prev => ({ ...prev, status: 'in_progress' }))
    } else if (rideStatus === 'completed' && currentRide.status === 'in_progress') {
      console.log('✅ Trip completed via socket in RideTracker, updating status to completed')
      setCurrentRide(prev => ({ ...prev, status: 'completed' }))
    }
  }, [rideStatus, currentRide.status, acceptedRide])

  const pickup: Location = {
    lat: ride.pickup_lat,
    lng: ride.pickup_lng,
    address: ride.pickup_address,
  }

  const dropoff: Location = {
    lat: ride.dropoff_lat,
    lng: ride.dropoff_lng,
    address: ride.dropoff_address,
  }

  // Driver location is now handled by socket context
  // No simulation needed - real-time updates from driver

  // Refresh page periodically to get updated ride status
  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh()
    }, 5000)

    return () => clearInterval(interval)
  }, [router])

  const handleCancel = () => {
    router.push('/')
    router.refresh()
  }

  return (
    <div className="h-screen flex flex-col relative">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-30 safe-top">
        <div className="flex items-center justify-center px-4 py-3">
          <div className="bg-card px-4 py-2 rounded-full shadow-lg">
            <span className="font-bold text-primary">Go</span>
            <span className="font-bold text-foreground">Taxi</span>
          </div>
        </div>
      </header>

      {/* Map */}
      <MapView
        pickup={pickup}
        dropoff={dropoff}
        driverLocation={driverLocation}
        rideStatus={currentRide.status}
        className="flex-1"
      />
      
      {/* Debug Info - Remove in production */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute top-20 left-4 bg-black/80 text-white p-2 rounded text-xs z-50">
          <div>Ride Status: {currentRide.status}</div>
          <div>Driver Location: {driverLocation ? `${driverLocation.lat.toFixed(4)}, ${driverLocation.lng.toFixed(4)}` : 'null'}</div>
          <div>Socket Connected: {socket?.connected ? '✅' : '❌'}</div>
          <button 
            onClick={() => {
              console.log('🧪 Manually setting driver location to pickup')
              setDriverLocation({ lat: currentRide.pickup_lat, lng: currentRide.pickup_lng })
              setCurrentRide(prev => ({ ...prev, status: 'arriving' }))
            }}
            className="mt-2 bg-green-600 px-2 py-1 rounded text-xs"
          >
            Set Driver at Pickup
          </button>
        </div>
      )}

      {/* Bottom Sheet */}
      <BottomSheet snapPoints={[0.4, 0.65]} defaultSnap={0}>
        <ActiveRide ride={currentRide} onCancel={handleCancel} />
      </BottomSheet>
    </div>
  )
}
