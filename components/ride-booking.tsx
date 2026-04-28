'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, CreditCard, Banknote, Loader2 } from 'lucide-react'
import { LocationInput } from './location-input'
import { RideOption } from './ride-option'
import { createRide } from '@/lib/actions/rides'
import { useSocket } from '@/hooks/use-socket'
import { getProfile } from '@/lib/actions/auth'
import type { Location, Ride } from '@/lib/types'

interface RideBookingProps {
  onLocationsChange: (pickup: Location | null, dropoff: Location | null) => void
}

const rideOptions = [
  { id: 'economy', name: 'Economy', description: 'Cheap and fast', multiplier: 1 },
  { id: 'comfort', name: 'Comfort', description: 'More space', multiplier: 1.5 },
  { id: 'xl', name: 'XL', description: '4+ passengers', multiplier: 2 },
]

export function RideBooking({ onLocationsChange }: RideBookingProps) {
  const router = useRouter()
  const [pickup, setPickup] = useState<Location | null>(null)
  const [dropoff, setDropoff] = useState<Location | null>(null)
  const [selectedOption, setSelectedOption] = useState('economy')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash')
  const [step, setStep] = useState<'location' | 'options' | 'confirm'>('location')
  const [isPending, startTransition] = useTransition()
  const [profile, setProfile] = useState<any>(null)
  const [isFindingDriver, setIsFindingDriver] = useState(false)
  
  const { requestRide, rideStatus, error, isConnected } = useSocket('rider', profile?.id)

  const handlePickupChange = (location: Location | null) => {
    setPickup(location)
    onLocationsChange(location, dropoff)
  }

  const handleDropoffChange = (location: Location | null) => {
    setDropoff(location)
    onLocationsChange(pickup, location)
  }

  // Get user profile
  useEffect(() => {
    const getProfileData = async () => {
      try {
        const profileData = await getProfile()
        setProfile(profileData)
      } catch (error) {
        console.error('Error getting profile:', error)
        // Use mock data if profile fails
        import('@/lib/mock-data').then(({ mockProfile }) => {
          setProfile(mockProfile)
        })
      }
    }
    getProfileData()
  }, [])

  // Calculate distance and price
  const calculateDistance = () => {
    if (!pickup || !dropoff) return 0
    const R = 6371 // Earth's radius in km
    const dLat = (dropoff.lat - pickup.lat) * Math.PI / 180
    const dLon = (dropoff.lng - pickup.lng) * Math.PI / 180
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(pickup.lat * Math.PI / 180) * Math.cos(dropoff.lat * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  const distance = calculateDistance()
  const basePrice = 3 + distance * 1.5 // Base fare + per km
  const selectedMultiplier = rideOptions.find(o => o.id === selectedOption)?.multiplier || 1
  const estimatedPrice = basePrice * selectedMultiplier
  const estimatedDuration = Math.round(distance * 3 + 5) // Rough estimate

  const handleContinue = () => {
    if (step === 'location' && pickup && dropoff) {
      setStep('options')
    } else if (step === 'options') {
      setStep('confirm')
    }
  }

  const handleBook = () => {
    if (!pickup || !dropoff) return

    setIsFindingDriver(true)

    startTransition(async () => {
      const result = await createRide({
        pickup_address: pickup.address || 'Unknown address',
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dropoff_address: dropoff.address || 'Unknown address',
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        estimated_price: estimatedPrice,
        distance_km: distance,
        duration_minutes: estimatedDuration,
        payment_method: paymentMethod,
      })

      if (result.error) {
        setIsFindingDriver(false)
        if (result.error.includes('authorization')) {
          router.push('/auth/login')
        }
        return
      }

      // Send ride request via WebSocket
      if (result.ride) {
        requestRide(result.ride as Ride)
      }
    })
  }

  // Handle ride status changes
  useEffect(() => {
    if (rideStatus === 'accepted') {
      setIsFindingDriver(false)
      router.refresh()
    } else if (rideStatus === 'no_drivers' || rideStatus === 'timeout') {
      setIsFindingDriver(false)
    }
  }, [rideStatus, router])

  return (
    <div className="space-y-4">
      {step === 'location' && (
        <>
          <h2 className="text-xl font-bold text-foreground">Where are you going?</h2>
          
          <div className="space-y-3">
            <LocationInput
              placeholder="From?"
              value={pickup}
              onChange={handlePickupChange}
              icon="pickup"
            />
            <LocationInput
              placeholder="To?"
              value={dropoff}
              onChange={handleDropoffChange}
              icon="dropoff"
            />
          </div>

          {pickup && dropoff && (
            <button
              onClick={handleContinue}
              className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-semibold flex items-center justify-center gap-2"
            >
              Continue
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </>
      )}

      {step === 'options' && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Choose a car</h2>
            <button
              onClick={() => setStep('location')}
              className="text-sm text-primary"
            >
              Change
            </button>
          </div>

          <div className="space-y-3">
            {rideOptions.map((option) => (
              <RideOption
                key={option.id}
                id={option.id}
                name={option.name}
                description={option.description}
                price={basePrice * option.multiplier}
                duration={estimatedDuration}
                selected={selectedOption === option.id}
                onSelect={setSelectedOption}
              />
            ))}
          </div>

          <button
            onClick={handleContinue}
            className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-semibold"
          >
            Book - {estimatedPrice.toFixed(2)} ₾
          </button>
        </>
      )}

      {step === 'confirm' && (
        <>
          <h2 className="text-xl font-bold text-foreground">
            {isFindingDriver ? 'Finding driver...' : 'Confirm booking'}
          </h2>

          {/* Route Summary */}
          <div className="bg-secondary rounded-2xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
              <div>
                <div className="text-xs text-muted-foreground">From</div>
                <div className="font-medium">{pickup?.address}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
              <div>
                <div className="text-xs text-muted-foreground">To</div>
                <div className="font-medium">{dropoff?.address}</div>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">Payment method</div>
            <div className="flex gap-3">
              <button
                onClick={() => setPaymentMethod('cash')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-primary/10 border-2 border-primary text-primary'
                    : 'bg-secondary text-foreground'
                }`}
              >
                <Banknote className="w-5 h-5" />
                Cash
              </button>
              <button
                onClick={() => setPaymentMethod('card')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-colors ${
                  paymentMethod === 'card'
                    ? 'bg-primary/10 border-2 border-primary text-primary'
                    : 'bg-secondary text-foreground'
                }`}
              >
                <CreditCard className="w-5 h-5" />
                Card
              </button>
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-secondary rounded-2xl p-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Estimated price</span>
              <span className="text-2xl font-bold">{estimatedPrice.toFixed(2)} ₾</span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {distance.toFixed(1)} km • ~{estimatedDuration} min
            </div>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive text-destructive p-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setStep('options')}
              disabled={isFindingDriver}
              className="flex-1 bg-secondary text-foreground py-4 rounded-2xl font-semibold disabled:opacity-50"
            >
              Back
            </button>
            <button
              onClick={handleBook}
              disabled={isPending || isFindingDriver}
              className="flex-1 bg-primary text-primary-foreground py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isFindingDriver ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Finding driver...
                </>
              ) : isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Confirm'
              )}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
