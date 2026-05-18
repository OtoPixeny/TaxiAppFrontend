'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Phone, MessageCircle, X, Star, Loader2, Banknote } from 'lucide-react'
import { cancelRide } from '@/lib/actions/rides'
import { useSocketContext } from '@/contexts/socket-context'
import { useSoundNotification } from '@/hooks/use-sound-notification'
import { DriverLocationDisplay } from './driver-location-display'
import type { Ride } from '@/lib/types'

interface ActiveRideProps {
  ride: Ride
  onCancel?: () => void
}

const statusMessages: Record<string, { title: string; description: string }> = {
  pending: {
    title: 'Connecting to Drivers',
    description: 'Your ride request is being sent to nearby drivers',
  },
  'drivers-viewing': {
    title: 'Drivers Notified',
    description: 'Nearby drivers are viewing your ride request',
  },
  accepted: {
    title: 'Driver Accepted Your Ride!',
    description: 'A driver has directly accepted your ride and is coming to you',
  },
  arriving: {
    title: 'Driver has arrived!',
    description: 'Your driver is waiting at the pickup location',
  },
  in_progress: {
    title: 'Trip started',
    description: 'Taking you to your destination',
  },
  completed: {
    title: 'Trip completed!',
    description: 'You have arrived at your destination',
  },
}

export function ActiveRide({ ride, onCancel }: ActiveRideProps) {
  const [showCancel, setShowCancel] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [currentRide, setCurrentRide] = useState<Ride>(ride)
  const [hasNotifiedArrival, setHasNotifiedArrival] = useState(false)
  const [showAcceptanceNotification, setShowAcceptanceNotification] = useState(false)
  const [hasNotifiedCompletion, setHasNotifiedCompletion] = useState(false)
  const router = useRouter()

  const { rideStatus, socket, driverLocation, acceptedRide, startMockDriver, setDriverLocation } = useSocketContext()

  // Sound notification for driver arrival
  const { playSound } = useSoundNotification('https://www.myinstants.com/media/sounds/vehicle-horn-zapsplat-nature.mp3')
  // Sound notification for ride acceptance
  const { playSound: playAcceptanceSound } = useSoundNotification('https://www.myinstants.com/media/sounds/success-fanfare-trumpets.mp3')
  // Sound notification for ride completion
  const { playSound: playCompletionSound } = useSoundNotification('/check.mp3')

  const handleTestMockDriver = () => {
    console.log('🧪 Starting mock driver for testing')
    console.log('🧪 Socket connected:', socket?.connected)
    console.log('🧪 Rider ID:', currentRide.rider_id)
    console.log('🧪 Pickup coords:', currentRide.pickup_lat, currentRide.pickup_lng)

    // Try socket first, but also provide fallback
    if (socket?.connected) {
      startMockDriver(currentRide.rider_id, currentRide.pickup_lat, currentRide.pickup_lng)
    } else {
      console.log('⚠️ Socket not connected, using local mock driver')
      // Local fallback - simulate driver movement locally
      simulateLocalDriver()
    }
  }

  const simulateLocalDriver = () => {
    console.log('🤖 Starting local mock driver simulation')

    let currentLat = currentRide.pickup_lat + 0.01
    let currentLng = currentRide.pickup_lng + 0.01
    const targetLat = currentRide.pickup_lat
    const targetLng = currentRide.pickup_lng

    const moveInterval = setInterval(() => {
      const step = 0.002
      const latDiff = targetLat - currentLat
      const lngDiff = targetLng - currentLng

      if (Math.abs(latDiff) > 0.001 || Math.abs(lngDiff) > 0.001) {
        currentLat += (latDiff > 0 ? 1 : -1) * Math.min(step, Math.abs(latDiff))
        currentLng += (lngDiff > 0 ? 1 : -1) * Math.min(step, Math.abs(lngDiff))

        // Update driver location directly
        setDriverLocation({ lat: currentLat, lng: currentLng })

        console.log('🤖 Local driver location updated:', currentLat, currentLng)
      } else {
        clearInterval(moveInterval)
        console.log('🎉 Local driver arrived at pickup!')
      }
    }, 2000)

    // Clean up after 30 seconds
    setTimeout(() => clearInterval(moveInterval), 30000)
  }

  useEffect(() => {
    if (socket?.connected && currentRide.rider_id) {
      console.log('🏃 ActiveRide connecting rider to socket:', currentRide.rider_id)
      socket.emit('rider-connect', currentRide.rider_id)
    }
  }, [socket?.connected, currentRide.rider_id])

  // Check if ride is already completed on mount and redirect
  useEffect(() => {
    if (currentRide.status === 'completed') {
      console.log('🏠 Ride already completed, redirecting to home')
      router.push('/')
    }
  }, [currentRide.status, router])

  useEffect(() => {
    console.log('🔄 ActiveRide status check:', { rideStatus, currentStatus: currentRide.status })

    if (rideStatus === 'accepted' && currentRide.status === 'pending') {
      console.log('✅ Ride accepted via socket, updating status')
      if (acceptedRide) {
        setCurrentRide(acceptedRide)
      } else {
        setCurrentRide(prev => ({ ...prev, status: 'accepted' }))
      }
      // Show acceptance notification and play sound
      setShowAcceptanceNotification(true)
      playAcceptanceSound()
      // Hide notification after 3 seconds
      setTimeout(() => setShowAcceptanceNotification(false), 3000)
    } else if (rideStatus === 'arriving' && currentRide.status === 'accepted') {
      console.log('🚗 Driver arrived via socket, updating status from accepted to arriving')
      setCurrentRide(prev => ({ ...prev, status: 'arriving' }))
      // Play sound notification for driver arrival (only once)
      if (!hasNotifiedArrival) {
        console.log('🔊 Playing arrival notification sound')
        playSound()
        setHasNotifiedArrival(true)
      }
    } else if (rideStatus === 'in_progress' && (currentRide.status === 'arriving' || currentRide.status === 'accepted')) {
      console.log('🚀 Trip started via socket, updating status to in_progress')
      setCurrentRide(prev => ({ ...prev, status: 'in_progress' }))
    } else if (rideStatus === 'completed' && currentRide.status === 'in_progress') {
      console.log('✅ Trip completed via socket, updating status to completed')
      setCurrentRide(prev => ({ ...prev, status: 'completed' }))
      // Play completion sound notification (only once)
      if (!hasNotifiedCompletion) {
        console.log('🔊 Playing completion notification sound')
        playCompletionSound()
        setHasNotifiedCompletion(true)
      }
      // Redirect to home after a short delay
      setTimeout(() => {
        router.push('/')
      }, 3000)
    } else if (rideStatus === 'arriving' && currentRide.status === 'arriving') {
      console.log('ℹ️ Already in arriving status, no update needed')
    }
  }, [rideStatus, currentRide.status, acceptedRide, hasNotifiedArrival, hasNotifiedCompletion, playSound, playAcceptanceSound, playCompletionSound])

  const status = statusMessages[currentRide.status] || statusMessages.pending
  const driver = currentRide.driver

  const handleCancel = () => {
    startTransition(async () => {
      try {
        await cancelRide(currentRide.id)
      } catch (error) {
        console.error('Cancel ride error:', error)
      }
      onCancel?.()
      router.push('/')
    })
  }

  return (
    <div className={`space-y-4 ${currentRide.status === 'completed' ? 'max-w-[300px] mx-auto' : ''}`}>
      {/* Acceptance Notification */}


      {/* Status */}
      {currentRide.status !== 'completed' && (
        <div className={`text-center `}>
          <h2 className={`text-xl font-bold text-foreground `}>
            {status.title}
          </h2>
          <p className="text-muted-foreground">{status.description}</p>
        </div>
      )}


      {/* Driver Location Display when driver location is available */}
      {driverLocation && (
        <DriverLocationDisplay
          driverLocation={driverLocation}
          rideStatus={currentRide.status}
          pickupLocation={{
            lat: currentRide.pickup_lat,
            lng: currentRide.pickup_lng,
            address: currentRide.pickup_address
          }}
          dropoffLocation={{
            lat: currentRide.dropoff_lat,
            lng: currentRide.dropoff_lng,
            address: currentRide.dropoff_address
          }}
        />
      )}

      {/* Completion Message */}
      {currentRide.status === 'completed' && (
        <div className="mt-8 text-center space-y-4">
          <div className="flex justify-center">
            <img
              src="https://i.imgur.com/eCuZRnp.png"
              alt="Success"
              className="w-[80px] h-[80px] "
            />
          </div>
          <div className="font-bold text-lg">Trip Completed Successfully!</div>
          <div className="text-black-600 text-sm">Thank you for riding with us</div>
        </div>
      )}

      {/* Progress Indicator */}
      {currentRide.status !== 'completed' && (
        <div className="flex items-center justify-center gap-2">
          {['pending', 'drivers-viewing', 'accepted', 'arriving', 'in_progress'].map((s, i) => {
            const statusOrder = ['pending', 'drivers-viewing', 'accepted', 'arriving', 'in_progress']
            const currentIndex = statusOrder.indexOf(currentRide.status)
            const isActive = i <= currentIndex
            const isArriving = s === 'arriving' && currentRide.status === 'arriving'

            return (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full transition-colors ${isArriving ? 'bg-green-500 animate-pulse' :
                  isActive ? 'bg-primary' : 'bg-muted'
                  }`}
              />
            )
          })}
        </div>
      )}

      {/* Driver Info */}
      {driver && currentRide.status !== 'completed' && (
        <div className="bg-secondary rounded-2xl p-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center text-2xl">
              {driver.profile?.full_name?.charAt(0) || '?'}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-foreground">
                {driver.profile?.full_name || 'Driver'}
              </div>
              <div className="text-sm text-muted-foreground">
                {driver.car_color} {driver.car_make} {driver.car_model} • <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-mono font-semibold">{driver.car_plate}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => {
                const phoneNumber = driver.profile?.phone
                if (phoneNumber) {
                  window.location.href = `tel:${phoneNumber}`
                }
              }}
              className="flex-1 flex items-center justify-center gap-2 bg-card py-3 rounded-xl text-foreground hover:bg-card/80 transition-colors"
            >
              <Phone className="w-5 h-5" />
              Call
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 bg-card py-3 rounded-xl text-foreground hover:bg-card/80 transition-colors">
              <MessageCircle className="w-5 h-5" />
              Message
            </button>
          </div>
        </div>
      )}

      {/* Route Info */}
      {currentRide.status !== 'completed' && (
        <div className="bg-secondary rounded-2xl p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
            <div className="flex-1">
              <div className="text-xs text-muted-foreground">From</div>
              <div className="font-medium text-foreground">{currentRide.pickup_address}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
            <div className="flex-1">
              <div className="text-xs text-muted-foreground">To</div>
              <div className="font-medium text-foreground">{currentRide.dropoff_address}</div>
            </div>
          </div>
        </div>
      )}

      {/* Price */}
      {currentRide.status !== 'completed' && (
        <div className="flex justify-between items-center bg-secondary rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <img
              src="https://i.imgur.com/oTS3dGB.png"
              alt="Cash"
              className="w-5 h-5 opacity-65"
            />
            <span className="text-muted-foreground">ride price</span>
          </div>
          <span className="text-xl font-bold text-foreground">
            {currentRide.estimated_price?.toFixed(2)}₾
          </span>
        </div>
      )}

      {/* Cancel Button */}
      {(currentRide.status === 'pending' || currentRide.status === 'accepted') && (
        <>
          {showCancel ? (
            <div className="space-y-3">
              <p className="text-center text-muted-foreground">
                Are you sure you want to cancel?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCancel(false)}
                  className="flex-1 bg-secondary text-foreground py-3 rounded-xl font-medium"
                >
                  No
                </button>
                <button
                  onClick={handleCancel}
                  disabled={isPending}
                  className="flex-1 bg-destructive text-destructive-foreground py-3 rounded-xl font-medium flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <X className="w-5 h-5" />
                      Cancel
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowCancel(true)}
              className="w-full text-destructive py-3 font-medium"
            >
              Cancel Ride
            </button>
          )}
        </>
      )}
    </div>
  )
}