'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, CreditCard, Banknote, Loader2 } from 'lucide-react'
import { LocationInput } from './location-input'
import { RideOption } from './ride-option'
import { createRide } from '@/lib/actions/rides'
import { useSocketContext } from '@/contexts/socket-context'
import type { Location, Profile } from '@/lib/types'

interface RideBookingProps {
  onLocationsChange: (pickup: Location | null, dropoff: Location | null) => void
  onSelectionModeChange?: (mode: 'pickup' | 'dropoff', enabled: boolean) => void
  onSheetExpand?: () => void
  onSheetMinimize?: () => void
  profile?: Profile | null
}

const rideOptions = [
  { id: 'economy', name: 'ეკონომი', description: 'იაფი და სწრაფი', multiplier: 1 },
  { id: 'comfort', name: 'კომფორტი', description: 'მეტი სივრცე', multiplier: 1.5 },
  { id: 'xl', name: 'XL', description: '4+ მგზავრი', multiplier: 2 },
]

export function RideBooking({ onLocationsChange, onSheetExpand, onSheetMinimize, profile }: RideBookingProps) {
  const router = useRouter()
  const [pickup, setPickup] = useState<Location | null>(null)
  const [dropoff, setDropoff] = useState<Location | null>(null)
  const [selectedOption, setSelectedOption] = useState('economy')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash')
  const [step, setStep] = useState<'location' | 'options' | 'confirm'>('location')
  const [isPending, startTransition] = useTransition()
  
  const { requestRide, isConnected } = useSocketContext()

  const handlePickupChange = (location: Location | null) => {
    setPickup(location)
    onLocationsChange(location, dropoff)
  }

  const handleDropoffChange = (location: Location | null) => {
    setDropoff(location)
    onLocationsChange(pickup, location)
  }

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

    startTransition(async () => {
      const result = await createRide({
        pickup_address: pickup.address || 'უცნობი მისამართი',
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dropoff_address: dropoff.address || 'უცნობი მისამართი',
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        estimated_price: estimatedPrice,
        distance_km: distance,
        duration_minutes: estimatedDuration,
        payment_method: paymentMethod,
      })

      if (result.error) {
        if (result.error.includes('ავტორიზაცია')) {
          router.push('/auth/login')
        }
        return
      }

      // Send ride request via socket
      if (result.ride) {
        console.log('Ride created, checking socket connection...')
        
        if (isConnected) {
          console.log('✅ Socket connected, sending ride request:', result.ride)
          requestRide(result.ride)
        } else {
          console.log('⏳ Socket not connected, waiting...')
          
          // Wait for socket to connect (max 5 seconds)
          let attempts = 0
          const checkInterval = setInterval(() => {
            attempts++
            console.log(`Checking connection... attempt ${attempts}`)
            
            if (isConnected) {
              console.log('✅ Socket reconnected, sending ride request:', result.ride)
              requestRide(result.ride)
              clearInterval(checkInterval)
            } else if (attempts >= 10) { // 10 attempts * 500ms = 5 seconds
              console.log('❌ Socket failed to connect, ride request not sent')
              clearInterval(checkInterval)
            }
          }, 500)
        }
      }

      router.push('/ride/' + result.ride?.id)
    })
  }

  return (
    <div className="space-y-4 mb-5">
      {step === 'location' && (
        <>
          <h2 className="text-xl font-bold text-foreground">Whare To?</h2>
          
          <div className="space-y-3">
            <LocationInput
              placeholder="from?"
              value={pickup}
              onChange={handlePickupChange}
              icon="pickup"
              onFocus={() => !pickup && onSheetExpand?.()}
              onBlur={() => onSheetMinimize?.()}
            />
            <LocationInput
              placeholder="to?"
              value={dropoff}
              onChange={handleDropoffChange}
              icon="dropoff"
              onFocus={() => !dropoff && onSheetExpand?.()}
              onBlur={() => onSheetMinimize?.()}
            />
          </div>

          {pickup && dropoff && (
            <button
              onClick={handleContinue}
              className="w-full bg-primary text-primary-foreground py-auto rounded-xl font-semibold flex items-center justify-center gap-2 min-h-[56px]"
            >
              გაგრძელება
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </>
      )}

      {step === 'options' && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">აირჩიე მანქანა</h2>
            <button
              onClick={() => setStep('location')}
              className="text-sm text-primary"
            >
              შეცვლა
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
            className="w-full bg-primary text-primary-foreground py-auto rounded-2xl font-semibold min-h-[56px]"
          >
            შეკვეთა - {estimatedPrice.toFixed(2)} ₾
          </button>
        </>
      )}

      {step === 'confirm' && (
        <>
          <h2 className="text-xl font-bold text-foreground">დაადასტურე შეკვეთა</h2>

          {/* Route Summary */}
          <div className="bg-secondary rounded-2xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-xl bg-green-500 mt-1.5" />
              <div>
                <div className="text-xs text-muted-foreground">საიდან</div>
                <div className="font-medium">{pickup?.address}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-xl bg-red-500 mt-1.5" />
              <div>
                <div className="text-xs text-muted-foreground">სად</div>
                <div className="font-medium">{dropoff?.address}</div>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">გადახდის მეთოდი</div>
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
                ნაღდი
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
                ბარათი
              </button>
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-secondary rounded-2xl p-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">სავარაუდო ფასი</span>
              <span className="text-2xl font-bold">{estimatedPrice.toFixed(2)} ₾</span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {distance.toFixed(1)} კმ • ~{estimatedDuration} წუთი
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep('options')}
              className="flex-1 bg-secondary text-foreground py-auto rounded-2xl font-semibold min-h-[56px]"
            >
              უკან
            </button>
            <button
              onClick={handleBook}
              disabled={isPending}
              className="flex-1 bg-primary text-primary-foreground py-auto rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 min-h-[56px]"
            >
              {isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'დადასტურება'
              )}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
