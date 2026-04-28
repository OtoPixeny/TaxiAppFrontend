'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MapView } from './map-view'
import { BottomSheet } from './bottom-sheet'
import { ActiveRide } from './active-ride'
import type { Ride, Location } from '@/lib/types'

interface RideTrackerProps {
  ride: Ride
}

export function RideTracker({ ride }: RideTrackerProps) {
  const router = useRouter()
  const [driverLocation, setDriverLocation] = useState<Location | null>(null)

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

  // Simulate driver movement for demo
  useEffect(() => {
    if (ride.driver && (ride.status === 'accepted' || ride.status === 'arriving')) {
      // Set initial driver location near pickup
      const initialLat = pickup.lat + (Math.random() - 0.5) * 0.02
      const initialLng = pickup.lng + (Math.random() - 0.5) * 0.02
      setDriverLocation({ lat: initialLat, lng: initialLng })

      // Simulate movement towards pickup
      const interval = setInterval(() => {
        setDriverLocation((prev) => {
          if (!prev) return null
          const newLat = prev.lat + (pickup.lat - prev.lat) * 0.1
          const newLng = prev.lng + (pickup.lng - prev.lng) * 0.1
          return { lat: newLat, lng: newLng }
        })
      }, 3000)

      return () => clearInterval(interval)
    }
  }, [ride.driver, ride.status, pickup.lat, pickup.lng])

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
        className="flex-1"
      />

      {/* Bottom Sheet */}
      <BottomSheet snapPoints={[0.4, 0.65]} defaultSnap={0}>
        <ActiveRide ride={ride} onCancel={handleCancel} />
      </BottomSheet>
    </div>
  )
}
