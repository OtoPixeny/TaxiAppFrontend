'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSocketContext } from '@/contexts/socket-context'
import { useSoundNotification } from '@/hooks/use-sound-notification'
import { 
  ArrowLeft, 
  MapPin, 
  Phone, 
  Navigation,
  DollarSign,
  Clock,
  User,
  Star,
  Power,
  Loader2,
  CheckCircle
} from 'lucide-react'
import { MapView } from './map-view'
import { DriverLocationDisplay } from './driver-location-display'
import { 
  updateDriverAvailability, 
  updateDriverLocation,
  acceptRide,
  updateRideStatus
} from '@/lib/actions/driver'
import type { Driver, Ride, Location } from '@/lib/types'

interface DriverDashboardProps {
  driver: Driver & { profile?: { full_name: string | null } }
  activeRide: Ride | null
  pendingRides: Ride[]
}

export function DriverDashboard({ driver, activeRide, pendingRides }: DriverDashboardProps) {
  const router = useRouter()
  const [isOnline, setIsOnline] = useState(driver.is_available)
  const [currentLocation, setCurrentLocation] = useState<Location | null>(
    { lat: 41.7151, lng: 44.8271 } // Tbilisi center coordinates
  )
  const [isPending, startTransition] = useTransition()
  const [socketPendingRides, setSocketPendingRides] = useState<Ride[]>([])
  const [currentDriverId] = useState(driver.id || driver.user_id)
  
  console.log('DriverDashboard initialized:', { driverId: driver.id, userId: driver.user_id, currentDriverId })
  const [localActiveRide, setLocalActiveRide] = useState<Ride | null>(activeRide)
  const [isAcceptingRide, setIsAcceptingRide] = useState<string | null>(null)
  
  // Sound notification for new ride requests
  const { playSound, testSound } = useSoundNotification('https://www.myinstants.com/media/sounds/uber_driver_2019-99d7bb65-f449-4a38-b010-1ff9ff0454f2.mp3')

  const { 
    socket,
    isConnected,
    rideRequest,
    goOnline,
    goOffline,
    acceptRide,
    rejectRide,
    updateDriverLocation
  } = useSocketContext()

  console.log('DriverDashboard - Socket connected:', isConnected)

  // Handle WebSocket ride requests
  useEffect(() => {
    if (rideRequest) {
      console.log('New ride request received:', rideRequest)
      setSocketPendingRides(prev => {
        // Avoid duplicates
        if (!prev.find(r => r.id === rideRequest.id)) {
          // Play sound notification for new ride request
          playSound()
          return [...prev, rideRequest]
        }
        return prev
      })
    }
  }, [rideRequest, playSound])

  // Update driver location periodically
  useEffect(() => {
    if (!isOnline) return

    const updateLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords
            const newLocation = { lat: latitude, lng: longitude }
            
            // Only update if location actually changed significantly (to avoid unnecessary re-renders)
            if (!currentLocation || 
                Math.abs(currentLocation.lat - latitude) > 0.00001 || 
                Math.abs(currentLocation.lng - longitude) > 0.00001) {
              
              setCurrentLocation(newLocation)
              updateDriverLocation(latitude, longitude)
              
              // Send location to rider via socket if there's an active ride
              if (localActiveRide && localActiveRide.rider_id && socket?.connected) {
                socket.emit('driver-location-update', {
                  rideId: localActiveRide.id,
                  riderId: localActiveRide.rider_id,
                  location: newLocation
                })
              }
            }
          },
          (error) => {
            console.error('Error getting location:', error)
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          }
        )
      }
    }

    updateLocation()
    const interval = setInterval(updateLocation, 500) // Every 0.5 seconds for real-time tracking

    return () => clearInterval(interval)
  }, [isOnline, currentLocation, localActiveRide, socket])

  // Sync local active ride with prop
  useEffect(() => {
    setLocalActiveRide(activeRide)
  }, [activeRide])

  // Auto-connect and center on driver location when socket connects or component mounts
  useEffect(() => {
    console.log('Auto-connect useEffect triggered:', { isConnected, isOnline, driverId: driver.id, currentDriverId })
    
    // For testing: automatically go online when component mounts
    if (currentDriverId && !isOnline) {
      console.log('Auto-connecting driver for testing')
      const updatedDriver = {
        ...driver,
        id: currentDriverId,
        is_available: true,
        current_lat: 41.7151,
        current_lng: 44.8271
      }
      console.log('Auto-calling goOnline with driver:', updatedDriver)
      
      // Wait a bit for socket to connect, then go online
      setTimeout(() => {
        if (isConnected) {
          goOnline(updatedDriver)
          setIsOnline(true)
        } else {
          console.log('Socket not ready, trying again in 2 seconds')
          setTimeout(() => {
            if (isConnected) {
              goOnline(updatedDriver)
              setIsOnline(true)
            }
          }, 2000)
        }
      }, 1000)
    }
  }, [isConnected, isOnline, driver, goOnline, currentDriverId])

  // Auto-center on driver location when component mounts
  useEffect(() => {
    if (currentLocation) {
      console.log('Auto-centering on driver location:', currentLocation)
      // This will be handled by the MapView component's center prop
    }
  }, [])

  const handleToggleOnline = () => {
    console.log('handleToggleOnline called, current isOnline:', isOnline)
    
    if (!isOnline) {
      console.log('Going online - driver data:', driver)
      console.log('Socket connected:', isConnected)
      
      // დავაყენოთ is_available true-ზე
      const updatedDriver = {
        ...driver,
        id: currentDriverId,
        is_available: true,
        current_lat: 41.7151,
        current_lng: 44.8271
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

  const handleAcceptRide = (rideId: string) => {
    console.log('Accepting ride:', rideId, 'Driver ID:', currentDriverId)
    
    // Set accepting state for visual feedback
    setIsAcceptingRide(rideId)
    
    // Find the ride in pending rides
    const acceptedRide = [...socketPendingRides, ...pendingRides].find(r => r.id === rideId)
    
    if (acceptedRide) {
      // Immediately set local active ride with updated status
      const updatedRide = {
        ...acceptedRide,
        driver_id: currentDriverId,
        status: 'accepted' as const,
        accepted_at: new Date().toISOString()
      }
      setLocalActiveRide(updatedRide)
    }
    
    // Remove from pending rides
    setSocketPendingRides(prev => prev.filter(r => r.id !== rideId))
    
    // Accept via socket
    acceptRide(rideId, currentDriverId)
    
    startTransition(async () => {
      await acceptRide(rideId)
      setIsAcceptingRide(null) // Clear accepting state
      router.refresh()
    })
  }

  const handleRejectRide = (rideId: string) => {
    console.log('Rejecting ride:', rideId, 'Driver ID:', currentDriverId)
    
    // Remove from pending rides
    setSocketPendingRides(prev => prev.filter(r => r.id !== rideId))
    
    // Reject via socket
    rejectRide(rideId, currentDriverId)
  }

  const handleUpdateStatus = (rideId: string, status: Ride['status']) => {
    // Update local state immediately for better UX
    if (localActiveRide && localActiveRide.id === rideId) {
      const updateData: Partial<Ride> = { status }
      
      if (status === 'in_progress') {
        updateData.started_at = new Date().toISOString()
      } else if (status === 'completed') {
        updateData.completed_at = new Date().toISOString()
      }
      
      setLocalActiveRide(prev => prev ? { ...prev, ...updateData } : null)
    }
    
    startTransition(async () => {
      await updateRideStatus(rideId, status)
      router.refresh()
    })
  }

  const pickup = localActiveRide ? {
    lat: localActiveRide.pickup_lat,
    lng: localActiveRide.pickup_lng,
    address: localActiveRide.pickup_address,
  } : null

  const dropoff = localActiveRide ? {
    lat: localActiveRide.dropoff_lat,
    lng: localActiveRide.dropoff_lng,
    address: localActiveRide.dropoff_address,
  } : null

  // Debug logging for route tracking
  console.log('🚗 Driver Dashboard Route Debug:', {
    rideStatus: localActiveRide?.status,
    driverLocation: currentLocation,
    pickup,
    dropoff,
    rideId: localActiveRide?.id
  })

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="mt-2 bg-gradient-to-r from-card to-card/90 backdrop-blur-sm border-b border-border/50 px-4 py-4 safe-top z-10 shadow-sm">
        <div className="flex items-center justify-between">
          <Link
            href="/profile"
            className="w-10 h-10 bg-secondary/80 hover:bg-secondary rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </Link>
          
          <div className="text-center">
            <div className="font-bold text-foreground text-lg">Driver Mode</div>
            <div className="flex items-center justify-center gap-3 text-sm mt-1">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                <span className="text-foreground font-medium">{driver.rating}</span>
              </div>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{driver.total_rides} rides</span>
            </div>        
          </div>

          <button
            onClick={handleToggleOnline}
            disabled={isPending}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-105 shadow-lg ${
              isOnline 
                ? 'bg-gradient-to-br from-green-500 to-green-600 shadow-green-500/25' 
                : 'bg-gradient-to-br from-muted to-muted/80 shadow-muted/25'
            }`}
          >
            {isPending ? (
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            ) : (
              <Power className={`w-6 h-6 transition-colors ${
                isOnline ? 'text-white' : 'text-muted-foreground'
              }`} />
            )}
          </button>
        </div>
      </header>

      {/* Location Display */}
      <div className="px-4 py-2">
        <DriverLocationDisplay driverLocation={currentLocation} />
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        <MapView
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={currentLocation}
          className="h-full"
          rideStatus={localActiveRide?.status}
        />
      </div>

      {/* Bottom Panel */}
      <div className="bg-gradient-to-t from-card to-card/90 backdrop-blur-sm border-t border-border/50 p-4 safe-bottom max-h-[50vh] overflow-y-auto shadow-lg">
        {localActiveRide ? (
          // Active Ride UI
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-foreground text-lg">Active Ride</h3>
              <span className={`px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2 ${
                localActiveRide.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                localActiveRide.status === 'arriving' ? 'bg-yellow-100 text-yellow-700' :
                'bg-green-100 text-green-700'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  localActiveRide.status === 'accepted' ? 'bg-blue-500' :
                  localActiveRide.status === 'arriving' ? 'bg-yellow-500' :
                  'bg-green-500'
                }`} />
                {localActiveRide.status === 'accepted' ? 'Accepted' :
                 localActiveRide.status === 'arriving' ? 'On Location' :
                 'In Progress'}
              </span>
            </div>

            {/* Rider Info */}
            <div className="flex items-center gap-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-2xl p-4 border border-border/50">
              <div className="w-14 h-14 bg-gradient-to-br from-muted to-muted/80 rounded-full flex items-center justify-center shadow-sm">
                <User className="w-7 h-7 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-foreground text-lg">
                  {(localActiveRide.rider as { full_name?: string })?.full_name || 'Passenger'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {(localActiveRide.rider as { phone?: string })?.phone || ''}
                </div>
              </div>
              <button 
                onClick={() => {
                  const phoneNumber = (localActiveRide.rider as { phone?: string })?.phone
                  if (phoneNumber) {
                    window.location.href = `tel:${phoneNumber}`
                  }
                }}
                className="w-12 h-12 bg-gradient-to-br from-primary to-primary/90 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all duration-200"
              >
                <Phone className="w-6 h-6 text-primary-foreground" />
              </button>
            </div>

            {/* Route */}
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground">Pickup Location</div>
                  <div className="text-sm text-foreground">{localActiveRide.pickup_address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground">Destination</div>
                  <div className="text-sm text-foreground">{localActiveRide.dropoff_address}</div>
                </div>
              </div>
            </div>

            {/* Price */}
            <div className="flex justify-between items-center py-3 border-t border-border">
              <span className="text-muted-foreground">Price</span>
              <span className="text-xl font-bold text-foreground">
                {localActiveRide.estimated_price?.toFixed(2)} ₾
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {localActiveRide.status === 'accepted' && (
                <button
                  onClick={() => handleUpdateStatus(localActiveRide.id, 'arriving')}
                  disabled={isPending}
                  className="flex-1 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
                >
                  <Navigation className="w-5 h-5" />
                  I'm at Location
                </button>
              )}
              {localActiveRide.status === 'arriving' && (
                <button
                  onClick={() => handleUpdateStatus(localActiveRide.id, 'in_progress')}
                  disabled={isPending}
                  className="flex-1 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
                >
                  <Navigation className="w-5 h-5" />
                  Start Trip
                </button>
              )}
              {localActiveRide.status === 'in_progress' && (
                <button
                  onClick={() => handleUpdateStatus(localActiveRide.id, 'completed')}
                  disabled={isPending}
                  className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
                >
                  <CheckCircle className="w-5 h-5" />
                  Complete Trip
                </button>
              )}
            </div>
          </div>
        ) : isOnline && (pendingRides.length > 0 || socketPendingRides.length > 0) ? (
          // Pending Rides List
          <div className="space-y-4">
            <h3 className="font-bold text-foreground">
              New Rides ({pendingRides.length + socketPendingRides.length})
            </h3>
            
            {/* Socket pending rides */}
            {socketPendingRides.map((ride) => (
              <div key={ride.id} className="bg-secondary rounded-xl p-4 space-y-3 mb-5 border-2 border-primary">
                <div className="flex items-center justify-between">
                  <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded-full font-medium">
                    Live Ride
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date().toLocaleTimeString('ka-GE')}
                  </span>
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
                  <div className="flex items-center gap-2">
                    {(ride.rider as { phone?: string })?.phone && (
                      <button
                        onClick={() => {
                          const phoneNumber = (ride.rider as { phone?: string })?.phone
                          if (phoneNumber) {
                            window.location.href = `tel:${phoneNumber}`
                          }
                        }}
                        className="w-8 h-8 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center transition-colors"
                      >
                        <Phone className="w-4 h-4 text-white" />
                      </button>
                    )}
                    <span className="font-bold text-foreground">
                      {ride.estimated_price?.toFixed(2)} ₾
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleRejectRide(ride.id)}
                    className="flex-1 bg-muted text-muted-foreground py-2.5 rounded-xl font-medium"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleAcceptRide(ride.id)}
                    disabled={isPending || isAcceptingRide === ride.id}
                    className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    {isAcceptingRide === ride.id ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Accepting...
                      </>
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
            
            {/* Regular pending rides */}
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
                  <div className="flex items-center gap-2">
                    {(ride.rider as { phone?: string })?.phone && (
                      <button
                        onClick={() => {
                          const phoneNumber = (ride.rider as { phone?: string })?.phone
                          if (phoneNumber) {
                            window.location.href = `tel:${phoneNumber}`
                          }
                        }}
                        className="w-8 h-8 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center transition-colors"
                      >
                        <Phone className="w-4 h-4 text-white" />
                      </button>
                    )}
                    <span className="font-bold text-foreground">
                      {ride.estimated_price?.toFixed(2)} ₾
                    </span>
                  </div>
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
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-muted to-muted/80 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Clock className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground text-lg mb-2">
              {isOnline ? 'No rides available' : 'Turn on online mode'}
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">
              {isOnline 
                ? 'New rides will appear here when riders request trips in your area' 
                : 'Turn on online mode to start accepting ride requests'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
