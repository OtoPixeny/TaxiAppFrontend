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
import { useSocketContext } from '@/contexts/socket-context'
import { getCurrentUser } from '@/lib/auth-client'
import type { Ride, Profile, Location } from '@/lib/types'

interface HomeClientProps {
  activeRide: Ride | null
  profile: Profile | null
}

export function HomeClient({ activeRide, profile }: HomeClientProps) {
  const [userProfile, setUserProfile] = useState<any>(null)
  const router = useRouter()
  const [pickup, setPickup] = useState<Location | null>(null)
  const [dropoff, setDropoff] = useState<Location | null>(null)
  const [userLocation, setUserLocation] = useState<Location | null>(null)
  const [driverLocation, setDriverLocation] = useState<Location | null>(null)
  const [sheetSnap, setSheetSnap] = useState(0)
  const [currentActiveRide, setCurrentActiveRide] = useState<Ride | null>(activeRide)

  // Listen for socket updates
  const { rideStatus, socket, acceptedRide } = useSocketContext()

  // Check for user session on client side
  useEffect(() => {
    const checkUser = async () => {
      const user = await getCurrentUser()
      setUserProfile(user)
    }
    checkUser()
  }, [])

  // Connect rider to socket when profile is available
  useEffect(() => {
    const effectiveProfile = userProfile || profile
    if (effectiveProfile?.id && socket?.connected) {
      console.log('🏃 Connecting rider to socket:', effectiveProfile.id)
      socket.emit('rider-connect', effectiveProfile.id)
    }
  }, [profile?.id, userProfile?.id, socket?.connected])

  // Update ride status when socket receives update
  useEffect(() => {
    if (!currentActiveRide || !rideStatus) return

    console.log('Socket status update:', rideStatus, 'Current ride status:', currentActiveRide.status)

    if (rideStatus === 'drivers-viewing' && currentActiveRide.status === 'pending') {
      console.log('Drivers are viewing ride request via socket, updating status')
      setCurrentActiveRide(prev => prev ? { ...prev, status: 'drivers-viewing' } : null)
    } else if (rideStatus === 'accepted' && (currentActiveRide.status === 'pending' || currentActiveRide.status === 'drivers-viewing')) {
      console.log('Ride accepted via socket in HomeClient, updating status')
      setCurrentActiveRide(acceptedRide || (prev => prev ? { ...prev, status: 'accepted' } : null))
    } else if (rideStatus === 'arriving' && currentActiveRide.status === 'accepted') {
      console.log('Driver arriving via socket, updating status')
      setCurrentActiveRide(prev => prev ? { ...prev, status: 'arriving' } : null)
    } else if (rideStatus === 'in_progress' && currentActiveRide.status === 'arriving') {
      console.log('Trip started via socket, updating status')
      setCurrentActiveRide(prev => prev ? { ...prev, status: 'in_progress' } : null)
    } else if (rideStatus === 'completed' && currentActiveRide.status === 'in_progress') {
      console.log('Trip completed via socket, updating status')
      setCurrentActiveRide(prev => prev ? { ...prev, status: 'completed' } : null)
    }
  }, [rideStatus, currentActiveRide, acceptedRide])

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

  // Sync currentActiveRide with prop
  useEffect(() => {
    setCurrentActiveRide(activeRide)
  }, [activeRide])

  // Poll for active ride updates every 5 seconds when there's an active ride
  useEffect(() => {
    if (!currentActiveRide || currentActiveRide.status === 'completed') return

    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/rides/active', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (response.ok) {
          const data = await response.json()
          if (data.ride && data.ride.status !== currentActiveRide.status) {
            console.log('🔄 Ride status updated via polling:', data.ride.status)
            setCurrentActiveRide(data.ride)
          }
        }
      } catch (error) {
        console.error('Error polling ride status:', error)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [currentActiveRide])

  // Set up locations from active ride
  useEffect(() => {
    if (currentActiveRide) {
      setPickup({
        lat: currentActiveRide.pickup_lat,
        lng: currentActiveRide.pickup_lng,
        address: currentActiveRide.pickup_address,
      })
      setDropoff({
        lat: currentActiveRide.dropoff_lat,
        lng: currentActiveRide.dropoff_lng,
        address: currentActiveRide.dropoff_address,
      })

      // Simulate driver location if ride is accepted
      if (currentActiveRide.driver && (currentActiveRide.status === 'accepted' || currentActiveRide.status === 'arriving')) {
        if (currentActiveRide.driver.current_lat && currentActiveRide.driver.current_lng) {
          setDriverLocation({
            lat: currentActiveRide.driver.current_lat,
            lng: currentActiveRide.driver.current_lng,
          })
        }
      }
    }
  }, [currentActiveRide])

  const handleLocationsChange = (newPickup: Location | null, newDropoff: Location | null) => {
    setPickup(newPickup)
    setDropoff(newDropoff)
  }

  const handleRideCancel = () => {
    router.refresh()
  }

  const handleSheetExpand = () => {
    setSheetSnap(1) // Expand to second snap point (0.55)
  }

  const handleSheetMinimize = () => {
    setSheetSnap(0) // Return to first snap point (0.35)
  }

  return (
    <div className="h-screen flex flex-col relative">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-[1000] safe-top pointer-events-none">
        <div className="flex items-center justify-between px-4 py-3">
          <Link
            href="/profile"
            className="w-10 h-10 bg-card rounded-xl flex items-center justify-center shadow-lg pointer-events-auto"
          >
            <Menu className="w-5 h-5 text-foreground" />
          </Link>

          <div className="bg-card px-4 py-2 rounded-xl shadow-lg pointer-events-auto">
            <span className="font-bold text-primary">Batumi</span>
            <span className="font-bold text-foreground">.Go</span>
          </div>

          {(userProfile || profile) ? (
            <Link
              href="/profile"
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold pointer-events-auto"
            >
              <img src="https://i.imgur.com/EM5LKTx.jpeg" className='w-10 h-10 rounded-xl flex items-center justify-center font-bold pointer-events-auto'></img>
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="bg-card px-4 py-2 rounded-xl shadow-lg text-sm font-medium text-foreground pointer-events-auto"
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
        className="flex-1"
      />

      {/* Bottom Sheet */}
      <BottomSheet
        snapPoints={currentActiveRide ? [0.35, 0.6] : [0.35, 0.55, 0.85]}
        defaultSnap={currentActiveRide ? 0 : sheetSnap}
      >
        {currentActiveRide ? (
          <ActiveRide ride={currentActiveRide} onCancel={handleRideCancel} />
        ) : (
          <RideBooking
            onLocationsChange={handleLocationsChange}
            onSheetExpand={handleSheetExpand}
            onSheetMinimize={handleSheetMinimize}
            profile={userProfile || profile}
            onRideCreated={(ride) => setCurrentActiveRide(ride)}
          />
        )}
      </BottomSheet>

      {/* Bottom Navigation - only show when not in active ride */}
      {!currentActiveRide && <BottomNav />}
    </div>
  )
}
