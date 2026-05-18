'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, MapPin, Phone, Navigation, Clock, User, Star, Power,
  Loader2, CheckCircle, X, CarFront, AlertCircle, Menu,
} from 'lucide-react'
import { toast } from 'sonner'

import { MapView } from './map-view'
import { BottomSheet } from './bottom-sheet'
import { useSocketContext } from '@/contexts/socket-context'
import { useSoundNotification } from '@/hooks/use-sound-notification'
import {
  updateDriverAvailability,
  updateDriverDetails,
  acceptRide as acceptRideAction,
  updateRideStatus,
} from '@/lib/actions/driver'

import type { Driver, Ride, Location } from '@/lib/types'

interface DriverDashboardProps {
  driver: Driver & { profile?: { full_name: string | null } }
  activeRide: Ride | null
  pendingRides: Ride[]
}

const DEFAULT_LOCATION: Location = { lat: 41.7151, lng: 44.8271 }

export function DriverDashboard({ driver, activeRide, pendingRides }: DriverDashboardProps) {
  const router = useRouter()
  const [isOnline, setIsOnline] = useState(driver.is_available)
  const [currentLocation, setCurrentLocation] = useState<Location | null>(DEFAULT_LOCATION)
  const [socketPendingRides, setSocketPendingRides] = useState<Ride[]>([])
  const [localActiveRide, setLocalActiveRide] = useState<Ride | null>(activeRide)
  const [isAcceptingRide, setIsAcceptingRide] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Check if driver needs to register car details
  const [needsRegistration, setNeedsRegistration] = useState(!driver.car_model || !driver.car_plate)
  const [localDriver, setLocalDriver] = useState(driver)

  const driverId = driver.id || driver.user_id

  const { playSound } = useSoundNotification(
    'https://www.myinstants.com/media/sounds/uber_driver_2019-99d7bb65-f449-4a38-b010-1ff9ff0454f2.mp3'
  )

  const {
    socket,
    isConnected,
    rideRequest,
    goOnline,
    goOffline,
    acceptRide: socketAcceptRide,
    rejectRide: socketRejectRide,
    updateDriverLocation: socketUpdateDriverLocation,
  } = useSocketContext()

  const allPendingRides = useMemo(() => {
    const map = new Map<string, Ride>()
    pendingRides.forEach((ride) => map.set(ride.id, ride))
    socketPendingRides.forEach((ride) => map.set(ride.id, ride))
    return Array.from(map.values())
  }, [pendingRides, socketPendingRides])

  useEffect(() => {
    setLocalActiveRide(activeRide)
  }, [activeRide])

  useEffect(() => {
    if (!rideRequest) return

    setSocketPendingRides((prev) => {
      if (prev.some((ride) => ride.id === rideRequest.id)) return prev
      playSound()
      return [rideRequest, ...prev]
    })
  }, [rideRequest, playSound])

  useEffect(() => {
    if (!isOnline || !navigator.geolocation) return

    const watcherId = navigator.geolocation.watchPosition(
      (position) => {
        const nextLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }

        // Only update if location changed significantly (more than 0.00001 degrees)
        setCurrentLocation(prev => {
          if (prev && 
              Math.abs(prev.lat - nextLocation.lat) < 0.00001 && 
              Math.abs(prev.lng - nextLocation.lng) < 0.00001) {
            return prev
          }
          return nextLocation
        })
        
        socketUpdateDriverLocation(nextLocation.lat, nextLocation.lng)

        if (localActiveRide?.rider_id && socket?.connected) {
          socket.emit('driver-location-update', {
            rideId: localActiveRide.id,
            riderId: localActiveRide.rider_id,
            location: nextLocation,
          })
        }
      },
      (error) => console.error('Location error:', error),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    )

    return () => navigator.geolocation.clearWatch(watcherId)
  }, [
    isOnline,
    localActiveRide?.id,
    localActiveRide?.rider_id,
    socket,
    socketUpdateDriverLocation,
  ])

  const handleToggleOnline = () => {
    const nextOnline = !isOnline
    setIsOnline(nextOnline)

    if (nextOnline) {
      goOnline({
        ...localDriver,
        id: driverId,
        is_available: true,
        current_lat: currentLocation?.lat ?? DEFAULT_LOCATION.lat,
        current_lng: currentLocation?.lng ?? DEFAULT_LOCATION.lng,
      })
    } else {
      goOffline(driverId)
    }

    startTransition(async () => {
      await updateDriverAvailability(nextOnline)
      router.refresh()
    })
  }

  const handleRegisterCar = async (details: any) => {
    console.log('🚗 Attempting to register car:', details)
    startTransition(async () => {
      try {
        const result = await updateDriverDetails(driverId, details)
        if (result.success) {
          console.log('✅ Car registration successful')
          
          // Update localStorage as well for persistence in mock/hybrid environment
          if (typeof window !== 'undefined') {
            try {
              const driverStr = localStorage.getItem('driverProfile')
              if (driverStr) {
                const driverObj = JSON.parse(driverStr)
                const updatedDriver = { ...driverObj, ...details }
                localStorage.setItem('driverProfile', JSON.stringify(updatedDriver))
                console.log('💾 Updated driverProfile in localStorage with new car details')
              }
            } catch (lsErr) {
              console.error('❌ Failed to update localStorage:', lsErr)
            }
          }

          toast.success('ავტომობილი წარმატებით დარეგისტრირდა')
          setLocalDriver({ ...localDriver, ...details })
          setNeedsRegistration(false)
          router.refresh()
        } else {
          console.error('❌ Car registration failed:', result.error)
          toast.error(result.error || 'რეგისტრაცია ვერ მოხერხდა')
        }
      } catch (err) {
        console.error('❌ Unexpected error during registration:', err)
        toast.error('მოხდა მოულოდნელი შეცდომა')
      }
    })
  }

  const handleAcceptRide = (rideId: string) => {
    setIsAcceptingRide(rideId)
    const ride = allPendingRides.find((item) => item.id === rideId)

    if (ride) {
      setLocalActiveRide({
        ...ride,
        driver_id: driverId,
        status: 'accepted',
        accepted_at: new Date().toISOString(),
      })
    }

    setSocketPendingRides((prev) => prev.filter((ride) => ride.id !== rideId))
    socketAcceptRide(rideId, driverId)

    startTransition(async () => {
      await acceptRideAction(rideId)
      setIsAcceptingRide(null)

      // Automatically open navigation to pickup location
      if (ride && currentLocation) {
        const url = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${ride.pickup_lat},${ride.pickup_lng}&travelmode=driving`
        window.open(url, '_blank')
      }

      router.refresh()
    })
  }

  const handleRejectRide = (rideId: string) => {
    setSocketPendingRides((prev) => prev.filter((ride) => ride.id !== rideId))
    socketRejectRide(rideId, driverId)
  }

  const handleUpdateStatus = (rideId: string, status: Ride['status']) => {
    setLocalActiveRide((prev) => {
      if (!prev || prev.id !== rideId) return prev

      return {
        ...prev,
        status,
        ...(status === 'in_progress' ? { started_at: new Date().toISOString() } : {}),
        ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
      }
    })

    startTransition(async () => {
      await updateRideStatus(rideId, status, localActiveRide?.rider_id)

      // Automatically open navigation to dropoff location when trip starts
      if (status === 'in_progress' && dropoff && currentLocation) {
        const url = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${dropoff.lat},${dropoff.lng}&travelmode=driving`
        window.open(url, '_blank')
      }

      router.refresh()
    })
  }

  const pickup = localActiveRide
    ? {
      lat: localActiveRide.pickup_lat,
      lng: localActiveRide.pickup_lng,
      address: localActiveRide.pickup_address,
    }
    : null

  const dropoff = localActiveRide
    ? {
      lat: localActiveRide.dropoff_lat,
      lng: localActiveRide.dropoff_lng,
      address: localActiveRide.dropoff_address,
    }
    : null

  return (
    <div className="h-screen flex flex-col relative overflow-hidden bg-background">
      {needsRegistration && (
        <CarRegistrationForm onRegister={handleRegisterCar} isPending={isPending} />
      )}

      {/* Floating Header */}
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

          <button
            onClick={handleToggleOnline}
            disabled={isPending}
            className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition pointer-events-auto active:scale-95 ${isOnline
              ? 'bg-emerald-500 text-white'
              : 'bg-card text-muted-foreground'
              }`}
          >
            {isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Power className={`h-5 w-5 ${isOnline ? 'text-white' : 'text-foreground'}`} />
            )}
          </button>
        </div>

        {/* Status Bar below header if needed, but keeping it simple as requested */}
        {isOnline && !localActiveRide && (
          <div className="flex justify-center mt-2 pointer-events-none">
            <div className="bg-emerald-500 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5 animate-pulse pointer-events-auto">
              <div className="w-1.5 h-1.5 bg-white rounded-full" />
              ONLINE & WAITING
            </div>
          </div>
        )}
      </header>

      {/* Map Background */}
      <div className="absolute inset-0 z-0">
        <MapView
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={currentLocation}
          className="h-full w-full"
          rideStatus={localActiveRide?.status}
          isDriverView={true}
        />
      </div>

      {/* Bottom Sheet for Actions */}
      <BottomSheet
        snapPoints={localActiveRide ? [0.35, 0.6] : [0.25, 0.5]}
        defaultSnap={0}
      >
        <div className="space-y-6">
          {/* Driver Quick Stats (Small) */}
          {!localActiveRide && (
            <div className="flex items-center justify-between bg-muted/30 rounded-2xl p-3 mb-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground leading-none">Rating</p>
                  <p className="text-sm font-bold">{driver.rating}</p>
                </div>
              </div>

              <div className="w-px h-8 bg-border" />

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <CarFront className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground leading-none">Rides</p>
                  <p className="text-sm font-bold">{driver.total_rides}</p>
                </div>
              </div>

              <div className="w-px h-8 bg-border" />

              <div className="flex items-center gap-2">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${isConnected ? 'bg-emerald-100' : 'bg-red-100'}`}>
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground leading-none">Socket</p>
                  <p className={`text-sm font-bold ${isConnected ? 'text-emerald-600' : 'text-red-500'}`}>
                    {isConnected ? 'OK' : 'Err'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {localActiveRide ? (
            <ActiveRideCard
              ride={localActiveRide}
              isPending={isPending}
              onUpdateStatus={handleUpdateStatus}
            />
          ) : isOnline && allPendingRides.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">New Requests</h2>
                  <p className="text-sm text-muted-foreground">Choose a ride to accept</p>
                </div>

                <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                  {allPendingRides.length}
                </div>
              </div>

              {allPendingRides.map((ride) => (
                <RideRequestCard
                  key={ride.id}
                  ride={ride}
                  isLoading={isPending || isAcceptingRide === ride.id}
                  onAccept={() => handleAcceptRide(ride.id)}
                  onReject={() => handleRejectRide(ride.id)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              isOnline={isOnline}
              isPending={isPending}
              onGoOnline={handleToggleOnline}
            />
          )}
        </div>
      </BottomSheet>
    </div>
  )
}

function ActiveRideCard({
  ride,
  isPending,
  onUpdateStatus,
}: {
  ride: Ride
  isPending: boolean
  onUpdateStatus: (rideId: string, status: Ride['status']) => void
}) {
  const statusLabel =
    ride.status === 'accepted'
      ? 'Accepted'
      : ride.status === 'arriving'
        ? 'On pickup'
        : ride.status === 'in_progress'
          ? 'In progress'
          : ride.status

  const nextAction =
    ride.status === 'accepted'
      ? { label: "I'm at Location", status: 'arriving' as Ride['status'], icon: Navigation }
      : ride.status === 'arriving'
        ? { label: 'Start Trip', status: 'in_progress' as Ride['status'], icon: Navigation }
        : ride.status === 'in_progress'
          ? { label: 'Complete Trip', status: 'completed' as Ride['status'], icon: CheckCircle }
          : null

  const ActionIcon = nextAction?.icon

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Active Ride</h2>
          <p className="text-sm text-muted-foreground">Trip details</p>
        </div>

        <span className="rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-bold">
          {statusLabel}
        </span>
      </div>

      <div className="rounded-2xl bg-secondary p-4 space-y-4">
        <RouteLine pickup={ride.pickup_address} dropoff={ride.dropoff_address} />

        <div className="flex items-center justify-between border-t border-border pt-4">
          <div className="flex items-center gap-2">
            <img
              src="https://i.imgur.com/oTS3dGB.png"
              alt="Cash"
              className="w-5 h-5 opacity-65"
            />
            <span className="text-muted-foreground text-sm">Earnings</span>
          </div>
          <span className="text-xl font-bold">{ride.estimated_price?.toFixed(2)} ₾</span>
        </div>
      </div>

      {nextAction && ActionIcon && (
        <button
          onClick={() => onUpdateStatus(ride.id, nextAction.status)}
          disabled={isPending}
          className="w-full h-14 rounded-2xl bg-primary text-primary-foreground font-bold flex items-center justify-center gap-2 hover:opacity-90 transition active:scale-[0.98] disabled:opacity-60"
        >
          {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ActionIcon className="h-5 w-5" />}
          {nextAction.label}
        </button>
      )}
    </div>
  )
}

function CarRegistrationForm({
  onRegister,
  isPending
}: {
  onRegister: (details: any) => void,
  isPending: boolean
}) {
  const [details, setDetails] = useState({
    car_make: '',
    car_model: '',
    car_color: '',
    car_plate: '',
    car_class: 'economy' as const
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!details.car_make || !details.car_model || !details.car_plate || !details.car_color) {
      toast.error('გთხოვთ შეავსოთ ყველა ველი')
      return
    }
    onRegister(details)
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-50 flex flex-col items-center justify-start sm:justify-center overflow-y-auto">
      <div className="w-full max-w-lg min-h-screen sm:min-h-0 bg-white sm:rounded-[2.5rem] p-6 sm:p-12 shadow-none sm:shadow-[0_20px_50px_rgba(0,0,0,0.05)] border-0 sm:border sm:border-slate-100 relative z-10">
        <div className="text-center mb-10 mt-6 sm:mt-0">
          <div className="mx-auto h-16 w-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-slate-200">
            <CarFront className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Vehicle Registration</h2>
          <p className="mt-2 text-sm sm:text-base text-slate-500 font-medium px-4">Please provide your car details to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-2 sm:px-0 pb-12 sm:pb-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
            <div className="space-y-2">
              <label className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Car Brand</label>
              <input
                required
                className="w-full h-12 sm:h-14 px-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 outline-none transition-all text-sm sm:text-base"
                placeholder="e.g. Toyota"
                value={details.car_make}
                onChange={e => setDetails({ ...details, car_make: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Car Model</label>
              <input
                required
                className="w-full h-12 sm:h-14 px-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 outline-none transition-all text-sm sm:text-base"
                placeholder="e.g. Prius"
                value={details.car_model}
                onChange={e => setDetails({ ...details, car_model: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
            <div className="space-y-2">
              <label className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Car Color</label>
              <input
                required
                className="w-full h-12 sm:h-14 px-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 outline-none transition-all text-sm sm:text-base"
                placeholder="e.g. White"
                value={details.car_color}
                onChange={e => setDetails({ ...details, car_color: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">License Plate</label>
              <input
                required
                className="w-full h-12 sm:h-14 px-5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 outline-none transition-all font-mono tracking-wider text-sm sm:text-base"
                placeholder="AA-000-BB"
                value={details.car_plate}
                onChange={e => setDetails({ ...details, car_plate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Service Class</label>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {(['economy', 'comfort', 'xl'] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setDetails({ ...details, car_class: cls })}
                  className={`h-12 sm:h-14 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-widest transition-all ${details.car_class === cls
                    ? 'bg-slate-900 text-white shadow-lg'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-200'
                    }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full h-14 sm:h-16 mt-4 bg-slate-900 text-white rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg shadow-xl shadow-slate-200 hover:bg-slate-800 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {isPending ? (
              <Loader2 className="h-5 w-5 sm:h-6 sm:w-6 animate-spin" />
            ) : (
              <span>Complete Registration</span>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

function RideRequestCard({
  ride,
  isLoading,
  onAccept,
  onReject,
}: {
  ride: Ride
  isLoading: boolean
  onAccept: () => void
  onReject: () => void
}) {
  const riderName = (ride.rider as { full_name?: string })?.full_name || 'Passenger'
  const phone = (ride.rider as { phone?: string })?.phone

  return (
    <div className="rounded-2xl bg-secondary p-4 space-y-4 shadow-sm border border-border/50">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
          <User className="h-5 w-5 text-muted-foreground" />
        </div>

        <div className="flex-1">
          <h3 className="font-bold text-sm">{riderName}</h3>
          <p className="text-[10px] text-muted-foreground">{phone || 'No phone number'}</p>
        </div>

        {phone && (
          <button
            onClick={() => {
              window.location.href = `tel:${phone}`
            }}
            className="h-10 w-10 rounded-xl bg-card text-foreground flex items-center justify-center hover:bg-muted transition shadow-sm"
          >
            <Phone className="h-4 w-4" />
          </button>
        )}
      </div>

      <RouteLine pickup={ride.pickup_address} dropoff={ride.dropoff_address} />

      <div className="flex items-center justify-between border-t border-border/50 pt-4">
        <div className="flex gap-4 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {ride.distance_km?.toFixed(1)} km
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {ride.duration_minutes} min
          </span>
        </div>

        <div className="text-right">
          <p className="text-[10px] text-muted-foreground">Price</p>
          <p className="text-lg font-bold">{ride.estimated_price?.toFixed(2)} ₾</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onReject}
          className="h-11 rounded-xl bg-card text-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-muted transition shadow-sm"
        >
          <X className="h-4 w-4" />
          Reject
        </button>

        <button
          onClick={onAccept}
          disabled={isLoading}
          className="h-11 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition disabled:opacity-60 shadow-md"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
          Accept
        </button>
      </div>
    </div>
  )
}

function RouteLine({ pickup, dropoff }: { pickup?: string | null; dropoff?: string | null }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <div className="mt-1.5 h-3 w-3 rounded-full bg-emerald-500" />
        <div className="flex-1">
          <p className="text-xs font-medium text-slate-500">Pickup</p>
          <p className="text-sm font-semibold text-slate-900">{pickup || 'Unknown pickup'}</p>
        </div>
      </div>

      <div className="ml-1.5 h-6 border-l-2 border-dashed border-slate-300" />

      <div className="flex gap-3">
        <div className="mt-1.5 h-3 w-3 rounded-full bg-red-500" />
        <div className="flex-1">
          <p className="text-xs font-medium text-slate-500">Destination</p>
          <p className="text-sm font-semibold text-slate-900">{dropoff || 'Unknown destination'}</p>
        </div>
      </div>
    </div>
  )
}

function EmptyState({
  isOnline,
  isPending,
  onGoOnline,
}: {
  isOnline: boolean
  isPending: boolean
  onGoOnline: () => void
}) {
  return (
    <div className="py-12 text-center">
      <div className="mx-auto mb-5 h-20 w-20 rounded-3xl bg-slate-100 flex items-center justify-center">
        <CarFront className="h-10 w-10 text-slate-400" />
      </div>

      <h2 className="text-xl font-black">
        {isOnline ? 'No ride requests yet' : 'You are offline'}
      </h2>

      <p className="mx-auto mt-2 max-w-xs text-sm text-slate-500">
        {isOnline
          ? 'New ride requests will appear here automatically.'
          : 'Go online to start receiving nearby ride requests.'}
      </p>

      {!isOnline && (
        <button
          onClick={onGoOnline}
          disabled={isPending}
          className="mt-6 h-13 px-7 rounded-2xl bg-slate-950 text-white font-bold inline-flex items-center gap-2 hover:bg-slate-800 transition disabled:opacity-60"
        >
          {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Power className="h-5 w-5" />}
          Go Online
        </button>
      )}
    </div>
  )
}