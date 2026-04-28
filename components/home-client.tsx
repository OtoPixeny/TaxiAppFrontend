'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Menu } from 'lucide-react'
import Link from 'next/link'
import { MapView } from './map-view'
import { BottomSheet } from './bottom-sheet'
import { RideBooking } from './ride-booking'
import { ActiveRide } from './active-ride'
import { BottomNav } from './bottom-nav'
import { useSocket } from '@/hooks/use-socket'
import type { Ride, Profile, Location } from '@/lib/types'

interface HomeClientProps {
  activeRide: Ride | null
  profile: Profile | null
}

export function HomeClient({ activeRide, profile }: HomeClientProps) {
  const router = useRouter()
  const [pickup, setPickup] = useState<Location | null>(null)
  const [dropoff, setDropoff] = useState<Location | null>(null)
  const [userLocation, setUserLocation] = useState<Location | null>(null)
  const [driverLocation, setDriverLocation] = useState<Location | null>(null)
  const [currentRide, setCurrentRide] = useState<Ride | null>(activeRide)

  // Initialize socket for real-time updates
  const { rideStatus, isConnected } = useSocket('rider', profile?.id)

  // Handle real-time ride status updates
  useEffect(() => {
    console.log('Ride status changed:', rideStatus, 'Current ride:', currentRide)
    if (rideStatus === 'accepted' && currentRide) {
      console.log('Ride accepted by driver, refreshing page...')
      // Refresh the page to get updated ride data with driver info
      router.refresh()
    }
  }, [rideStatus, currentRide, router])

  // Update current ride when prop changes
  useEffect(() => {
    setCurrentRide(activeRide)
  }, [activeRide])

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
        },
        () => {
          // Default to Tbilisi if geolocation fails
          setUserLocation({ lat: 41.7151, lng: 44.8271 })
        }
      )
    }
  }, [])

  // Set up locations from active ride
  useEffect(() => {
    if (currentRide) {
      setPickup({
        lat: currentRide.pickup_lat,
        lng: currentRide.pickup_lng,
        address: currentRide.pickup_address,
      })
      setDropoff({
        lat: currentRide.dropoff_lat,
        lng: currentRide.dropoff_lng,
        address: currentRide.dropoff_address,
      })

      // Simulate driver location if ride is accepted
      if (currentRide.driver && (currentRide.status === 'accepted' || currentRide.status === 'arriving')) {
        if (currentRide.driver.current_lat && currentRide.driver.current_lng) {
          setDriverLocation({
            lat: currentRide.driver.current_lat,
            lng: currentRide.driver.current_lng,
          })
        }
      }
    }
  }, [currentRide])

  const handleLocationsChange = (newPickup: Location | null, newDropoff: Location | null) => {
    setPickup(newPickup)
    setDropoff(newDropoff)
  }

  const handleRideCancel = () => {
    router.refresh()
  }

  const handleMapClick = (location: Location) => {
    // If no pickup is set, set it as pickup
    if (!pickup) {
      setPickup(location)
      handleLocationsChange(location, dropoff)
    } 
    // If pickup is set but no dropoff, set it as dropoff
    else if (!dropoff) {
      setDropoff(location)
      handleLocationsChange(pickup, location)
    }
    // If both are set, reset and set new pickup
    else {
      setPickup(location)
      setDropoff(null)
      handleLocationsChange(location, null)
    }
  }

  return (
    <div className="h-screen flex flex-col relative">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-[1000] safe-top pointer-events-none">
        <div className="flex items-center justify-between px-4 py-3">
          <Link 
            href="/profile"
            className="w-10 h-10 bg-card rounded-full flex items-center justify-center shadow-lg pointer-events-auto"
          >
            <Menu className="w-5 h-5 text-foreground" />
          </Link>
          
          <div className="bg-card px-4 py-2 rounded-full shadow-lg pointer-events-auto">
            <span className="font-bold text-primary">Go</span>
            <span className="font-bold text-foreground">Taxi</span>
          </div>

          {profile ? (
            <Link
              href="/profile"
              className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-lg text-primary-foreground font-bold pointer-events-auto"
            >
              {profile.full_name?.charAt(0) || '?'}
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="bg-card px-4 py-2 rounded-full shadow-lg text-sm font-medium text-foreground pointer-events-auto"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Map */}
      <MapView
        pickup={pickup}
        dropoff={dropoff}
        userLocation={userLocation}
        driverLocation={driverLocation}
        onMapClick={handleMapClick}
        className="flex-1"
      />

      {/* Bottom Sheet */}
      <BottomSheet
        snapPoints={currentRide ? [0.35, 0.6] : [0.35, 0.55, 0.85]}
        defaultSnap={currentRide ? 0 : 0}
      >
        {currentRide ? (
          <ActiveRide ride={currentRide} onCancel={handleRideCancel} />
        ) : (
          <RideBooking onLocationsChange={handleLocationsChange} />
        )}
      </BottomSheet>

      {/* Bottom Navigation - only show when not in active ride */}
      {!currentRide && <BottomNav />}
    </div>
  )
}
