'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Power, 
  MapPin, 
  User, 
  Phone, 
  Navigation, 
  CheckCircle, 
  XCircle,
  Clock,
  Star,
  Loader2,
  ArrowLeft
} from 'lucide-react'
import { MapView } from './map-view'
import { 
  updateDriverAvailability, 
  updateDriverLocation,
  acceptRide,
  updateRideStatus
} from '@/lib/actions/driver'
import { useSocket } from '@/hooks/use-socket'
import type { Driver, Ride, Location } from '@/lib/types'

interface DriverDashboardProps {
  driver: Driver & { profile?: { full_name: string | null } }
  activeRide: Ride | null
  pendingRides: Ride[]
}

export function DriverDashboard({ driver, activeRide, pendingRides }: DriverDashboardProps) {
  const router = useRouter()
  const [isOnline, setIsOnline] = useState(false) // დავწყოთ offline-ზე და ავტომატურად გავაკეთ online-ზე
  const [currentLocation, setCurrentLocation] = useState<Location | null>(
    driver.current_lat && driver.current_lng
      ? { lat: driver.current_lat, lng: driver.current_lng }
      : null
  )
  const [isPending, startTransition] = useTransition()
  const [socketPendingRides, setSocketPendingRides] = useState<Ride[]>([])

  console.log('DriverDashboard - driver data:', driver)
  console.log('DriverDashboard - driver.user_id:', driver.user_id)
  console.log('DriverDashboard - driver.is_available:', driver.is_available)
  console.log('DriverDashboard - driver.current_lat:', driver.current_lat)
  
  const { 
    goOnline, 
    goOffline, 
    updateLocation, 
    rideRequest, 
    acceptRide: acceptRideSocket, 
    rejectRide,
    isConnected 
  } = useSocket('driver', driver.user_id || 'mock-driver-user-id')

  console.log('DriverDashboard - Socket connected:', isConnected)

  // Handle WebSocket ride requests
  useEffect(() => {
    if (rideRequest) {
      setSocketPendingRides(prev => [...prev, rideRequest])
    }
  }, [rideRequest])

  // Update driver location periodically
  useEffect(() => {
    if (!isOnline) return

    const updateDriverPosition = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords
            setCurrentLocation({ lat: latitude, lng: longitude })
            updateDriverLocation(latitude, longitude)
            // Update socket location
            updateLocation(driver.id, latitude, longitude)
          }
        )
      }
    }

    updateDriverPosition()
    const interval = setInterval(updateDriverPosition, 30000) // Every 30 seconds

    return () => clearInterval(interval)
  }, [isOnline, driver.id, updateLocation])

  // Auto-connect when component mounts
  useEffect(() => {
    console.log('Auto-connect useEffect triggered:', { isConnected, isOnline, driverId: driver.id })
    if (isConnected && !isOnline) {
      console.log('Auto-connecting driver on mount')
      const updatedDriver = {
        ...driver,
        is_available: true,
        current_lat: driver.current_lat || 41.6497,
        current_lng: driver.current_lng || 41.6421
      }
      console.log('Auto-calling goOnline with driver:', updatedDriver)
      goOnline(updatedDriver)
      setIsOnline(true)
    }
  }, [isConnected, isOnline, driver, goOnline])

  const handleToggleOnline = () => {
    console.log('handleToggleOnline called, current isOnline:', isOnline)
    
    if (!isOnline) {
      console.log('Going online - driver data:', driver)
      console.log('Socket connected:', isConnected)
      
      // დავაყენოთ is_available true-ზე
      const updatedDriver = {
        ...driver,
        is_available: true,
        current_lat: driver.current_lat || 41.6497,
        current_lng: driver.current_lng || 41.6421
      }
      
      console.log('Calling goOnline with available driver:', updatedDriver)
      goOnline(updatedDriver)
      setIsOnline(true)
      
      // დავაყენოთ დამატებით ერთიჯერად
      setTimeout(() => {
        console.log('Manual goOnline timeout check')
      }, 1000)
    } else {
      console.log('Going offline')
      goOffline(driver.id)
      setIsOnline(false)
    }

    startTransition(async () => {
      await updateDriverAvailability(!isOnline)
    })
  }

  const handleAcceptRide = (rideId: string, isSocketRide = false) => {
    console.log('handleAcceptRide called:', { rideId, isSocketRide, driverId: driver.id })
    
    if (isSocketRide) {
      // Accept via WebSocket first for real-time update
      console.log('Accepting via socket...')
      acceptRideSocket(rideId, driver.id)
      // Remove from pending rides but refresh to show as active ride
      setSocketPendingRides(prev => {
        console.log('Removing ride from pending:', rideId)
        return prev.filter(r => r.id !== rideId)
      })
      
      // Also update database for persistence
      startTransition(async () => {
        console.log('Updating database...')
        await acceptRide(rideId)
        // Refresh the page to show the ride as active
        setTimeout(() => {
          console.log('Refreshing page...')
          router.refresh()
        }, 500)
      })
    } else {
      // Accept via database
      console.log('Accepting via database...')
      startTransition(async () => {
        await acceptRide(rideId)
        router.refresh()
      })
    }
  }

  const handleRejectRide = (rideId: string) => {
    rejectRide(rideId, driver.id)
    setSocketPendingRides(prev => prev.filter(r => r.id !== rideId))
  }

  const handleUpdateStatus = (rideId: string, status: Ride['status']) => {
    startTransition(async () => {
      await updateRideStatus(rideId, status)
      
      // If ride is completed, automatically go back online
      if (status === 'completed' && isOnline) {
        const updatedDriver = {
          ...driver,
          is_available: true,
          current_lat: driver.current_lat || 41.6497,
          current_lng: driver.current_lng || 41.6421
        }
        goOnline(updatedDriver)
      }
      
      router.refresh()
    })
  }

  const pickup = activeRide ? {
    lat: activeRide.pickup_lat,
    lng: activeRide.pickup_lng,
    address: activeRide.pickup_address,
  } : null

  const dropoff = activeRide ? {
    lat: activeRide.dropoff_lat,
    lng: activeRide.dropoff_lng,
    address: activeRide.dropoff_address,
  } : null

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 safe-top z-10">
        <div className="flex items-center justify-between">
          <Link
            href="/profile"
            className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </Link>
          
          <div className="text-center">
            <div className="font-bold text-foreground">Driver Mode</div>
            <div className="flex items-center justify-center gap-2 text-sm">
              <Star className="w-4 h-4 text-primary fill-primary" />
              <span className="text-muted-foreground">{driver.rating}</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{driver.total_rides} rides</span>
            </div>
          </div>

          <button
            onClick={handleToggleOnline}
            disabled={isPending}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              isOnline ? 'bg-green-500' : 'bg-muted'
            }`}
          >
            {isPending ? (
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            ) : (
              <Power className={`w-6 h-6 ${isOnline ? 'text-white' : 'text-muted-foreground'}`} />
            )}
          </button>
        </div>
      </header>

      {/* Map */}
      <div className="flex-1 relative">
        <MapView
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={currentLocation}
          className="h-full"
        />

        {/* Status Banner */}
        <div className={`absolute top-4 left-4 right-4 rounded-xl p-3 ${
          isOnline ? 'bg-green-500' : 'bg-muted'
        }`}>
          <div className={`text-center font-medium ${isOnline ? 'text-white' : 'text-muted-foreground'}`}>
            {isOnline ? 'Online - Ready to accept rides' : 'Offline - Turn on to accept'}
          </div>
        </div>
      </div>

      {/* Bottom Panel */}
      <div className="bg-card border-t border-border p-4 safe-bottom max-h-[50vh] overflow-y-auto">
        {activeRide ? (
          // Active Ride UI
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-foreground">Active Ride</h3>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                activeRide.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                activeRide.status === 'arriving' ? 'bg-yellow-100 text-yellow-700' :
                'bg-green-100 text-green-700'
              }`}>
                {activeRide.status === 'accepted' ? 'Accepted' :
                 activeRide.status === 'arriving' ? 'On Location' :
                 'In Progress'}
              </span>
            </div>

            {/* Rider Info */}
            <div className="flex items-center gap-4 bg-secondary rounded-xl p-3">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-foreground">
                  {(activeRide.rider as { full_name?: string })?.full_name || 'Rider'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {(activeRide.rider as { phone?: string })?.phone || ''}
                </div>
              </div>
              <button className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                <Phone className="w-5 h-5 text-primary-foreground" />
              </button>
            </div>

            {/* Route */}
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground">Pickup Location</div>
                  <div className="text-sm text-foreground">{activeRide.pickup_address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground">Destination</div>
                  <div className="text-sm text-foreground">{activeRide.dropoff_address}</div>
                </div>
              </div>
            </div>

            {/* Price */}
            <div className="flex justify-between items-center py-3 border-t border-border">
              <span className="text-muted-foreground">Price</span>
              <span className="text-xl font-bold text-foreground">
                {activeRide.estimated_price?.toFixed(2)} ₾
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {activeRide.status === 'accepted' && (
                <button
                  onClick={() => handleUpdateStatus(activeRide.id, 'arriving')}
                  disabled={isPending}
                  className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-medium flex items-center justify-center gap-2"
                >
                  <Navigation className="w-5 h-5" />
                  I'm on location
                </button>
              )}
              {activeRide.status === 'arriving' && (
                <button
                  onClick={() => handleUpdateStatus(activeRide.id, 'in_progress')}
                  disabled={isPending}
                  className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-medium flex items-center justify-center gap-2"
                >
                  <Navigation className="w-5 h-5" />
                  Start trip
                </button>
              )}
              {activeRide.status === 'in_progress' && (
                <button
                  onClick={() => handleUpdateStatus(activeRide.id, 'completed')}
                  disabled={isPending}
                  className="flex-1 bg-green-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Complete
                </button>
              )}
            </div>
          </div>
        ) : isOnline && (pendingRides.length > 0 || socketPendingRides.length > 0) ? (
          // Pending Rides List
          <div className="space-y-4">
            <h3 className="font-bold text-foreground">
              New Orders ({pendingRides.length + socketPendingRides.length})
            </h3>
            
            {/* Socket pending rides (real-time) */}
            {socketPendingRides.map((ride) => (
              <div key={ride.id} className="bg-primary/10 border border-primary rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-primary">NEW ORDER</span>
                  <span className="text-xs text-muted-foreground">Real-time</span>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                  <div className="flex-1 text-sm text-foreground line-clamp-1">
                    {ride.pickup_address}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
                  <div className="flex-1 text-sm text-foreground line-clamp-1">
                    {ride.dropoff_address}
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {ride.distance_km?.toFixed(1)} km
                    <Clock className="w-4 h-4 ml-2" />
                    ~{ride.duration_minutes} min
                  </div>
                  <span className="font-bold text-foreground">
                    {ride.estimated_price?.toFixed(2)} ₾
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleRejectRide(ride.id)}
                    className="flex-1 bg-muted text-foreground py-2.5 rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleAcceptRide(ride.id, true)}
                    className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Accept
                  </button>
                </div>
              </div>
            ))}

            {/* Database pending rides */}
            {pendingRides.map((ride) => (
              <div key={ride.id} className="bg-secondary rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                  <div className="flex-1 text-sm text-foreground line-clamp-1">
                    {ride.pickup_address}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
                  <div className="flex-1 text-sm text-foreground line-clamp-1">
                    {ride.dropoff_address}
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {ride.distance_km?.toFixed(1)} km
                    <Clock className="w-4 h-4 ml-2" />
                    ~{ride.duration_minutes} min
                  </div>
                  <span className="font-bold text-foreground">
                    {ride.estimated_price?.toFixed(2)} ₾
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcceptRide(ride.id)}
                    disabled={isPending}
                    className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    {isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        Accept
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // No rides available
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-medium text-foreground">
              {isOnline ? 'No orders available' : 'Turn on online mode'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {isOnline 
                ? 'New orders will appear here' 
                : 'Turn on online mode to accept orders'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
