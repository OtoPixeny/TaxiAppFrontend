'use client'

import { useState, useTransition } from 'react'
import { Phone, MessageCircle, X, Star, Loader2 } from 'lucide-react'
import { cancelRide } from '@/lib/actions/rides'
import type { Ride } from '@/lib/types'

interface ActiveRideProps {
  ride: Ride
  onCancel?: () => void
}

const statusMessages: Record<string, { title: string; description: string }> = {
  pending: {
    title: 'Finding driver',
    description: 'Please wait, we will find you a driver soon',
  },
  accepted: {
    title: 'Driver is on the way',
    description: 'Driver is coming to you soon',
  },
  arriving: {
    title: 'Driver is on location',
    description: 'Driver is waiting for you',
  },
  in_progress: {
    title: 'Trip started',
    description: 'Taking you to your destination',
  },
}

export function ActiveRide({ ride, onCancel }: ActiveRideProps) {
  const [showCancel, setShowCancel] = useState(false)
  const [isPending, startTransition] = useTransition()

  const status = statusMessages[ride.status] || statusMessages.pending
  const driver = ride.driver

  const handleCancel = () => {
    startTransition(async () => {
      await cancelRide(ride.id)
      onCancel?.()
    })
  }

  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-foreground">{status.title}</h2>
        <p className="text-muted-foreground">{status.description}</p>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-center gap-2">
        {['pending', 'accepted', 'arriving', 'in_progress'].map((s, i) => {
          const statusOrder = ['pending', 'accepted', 'arriving', 'in_progress']
          const currentIndex = statusOrder.indexOf(ride.status)
          const isActive = i <= currentIndex
          
          return (
            <div
              key={s}
              className={`h-2 flex-1 rounded-full transition-colors ${
                isActive ? 'bg-primary' : 'bg-muted'
              }`}
            />
          )
        })}
      </div>

      {/* Driver Info */}
      {driver && (
        <div className="bg-secondary rounded-2xl p-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center text-2xl">
              {driver.profile?.full_name?.charAt(0) || '?'}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-foreground">
                {driver.profile?.full_name || 'Driver'}
              </div>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star className="w-4 h-4 text-primary fill-primary" />
                {driver.rating}
              </div>
              <div className="text-sm text-muted-foreground">
                {driver.car_color} {driver.car_model} • {driver.car_plate}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-4">
            <button className="flex-1 flex items-center justify-center gap-2 bg-card py-3 rounded-xl text-foreground">
              <Phone className="w-5 h-5" />
              Call
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 bg-card py-3 rounded-xl text-foreground">
              <MessageCircle className="w-5 h-5" />
              Message
            </button>
          </div>
        </div>
      )}

      {/* Route Info */}
      <div className="bg-secondary rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
          <div className="flex-1">
            <div className="text-xs text-muted-foreground">From</div>
            <div className="font-medium text-foreground">{ride.pickup_address}</div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5" />
          <div className="flex-1">
            <div className="text-xs text-muted-foreground">To</div>
            <div className="font-medium text-foreground">{ride.dropoff_address}</div>
          </div>
        </div>
      </div>

      {/* Price */}
      <div className="flex justify-between items-center bg-secondary rounded-2xl p-4">
        <span className="text-muted-foreground">Estimated price</span>
        <span className="text-xl font-bold text-foreground">
          {ride.estimated_price?.toFixed(2)} ₾
        </span>
      </div>

      {/* Cancel Button */}
      {(ride.status === 'pending' || ride.status === 'accepted') && (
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
              Cancel order
            </button>
          )}
        </>
      )}
    </div>
  )
}
