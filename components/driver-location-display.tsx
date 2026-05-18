'use client'

import { useEffect, useState } from 'react'
import { Navigation, RotateCw } from 'lucide-react'
import type { Location } from '@/lib/types'

interface DriverLocationDisplayProps {
  driverLocation: Location | null
  className?: string
  rideStatus?: 'pending' | 'drivers-viewing' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled'
  pickupLocation?: Location | null
  dropoffLocation?: Location | null
}

export function DriverLocationDisplay({
  driverLocation,
  className = '',
  rideStatus,
  pickupLocation,
  dropoffLocation,
}: DriverLocationDisplayProps) {
  const [address, setAddress] = useState<string>('მიმდინარე მდებარეობა')
  const [isLoading, setIsLoading] = useState(false)

  // Determine status text and icon color based on ride status
  const getStatusInfo = () => {
    if (rideStatus === 'arriving') {
      return {
        text: 'მძღოლი მივიდა! აქ ვარ!',
        iconBg: 'bg-green-500',
        iconUrl: 'https://i.imgur.com/vV3S2qv.png'
      }
    }
    if (rideStatus === 'in_progress') {
      return {
        text: 'ოგზაურობა მიმდინარეობს',
        iconBg: 'bg-green-500',
        iconUrl: 'https://i.imgur.com/vV3S2qv.png'
      }
    }
    return {
      text: 'მძღოლის მდებარეობა',
      iconBg: 'bg-yellow-400',
      iconUrl: 'https://i.imgur.com/c9vL4ld.png'
    }
  }

  const statusInfo = getStatusInfo()

  useEffect(() => {
    if (driverLocation) {
      fetchAddress(driverLocation.lat, driverLocation.lng)
    }
  }, [driverLocation])

  const fetchAddress = async (lat: number, lng: number) => {
    setIsLoading(true)

    try {
      const response = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}`)

      if (!response.ok) {
        throw new Error('API request failed')
      }

      const data = await response.json()
      setAddress(data.address || 'მიმდინარე მდებარეობა')
    } catch (error) {
      console.error('Error fetching address:', error)
      setAddress('მიმდინარე მდებარეობა')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefreshLocation = () => {
    if (driverLocation) {
      fetchAddress(driverLocation.lat, driverLocation.lng)
    }
  }

  const handleOpenNavigation = () => {
    if (!driverLocation) return

    let destinationLat = 0
    let destinationLng = 0

    if (rideStatus === 'in_progress' && dropoffLocation) {
      destinationLat = dropoffLocation.lat
      destinationLng = dropoffLocation.lng
    } else if ((rideStatus === 'accepted' || rideStatus === 'arriving') && pickupLocation) {
      destinationLat = pickupLocation.lat
      destinationLng = pickupLocation.lng
    } else {
      // Fallback: search for the address if coordinates aren't clear,
      // but usually we want to return if we don't have a clear target
      return
    }

    const url = `https://www.google.com/maps/dir/?api=1&origin=${driverLocation.lat},${driverLocation.lng}&destination=${destinationLat},${destinationLng}&travelmode=driving`
    window.open(url, '_blank')
  }

  return (
    <div className={`w-full bg-white border-b border-slate-200 ${className}`}>
      <div className="w-full px-2 py-2">
        <div className="flex items-center gap-2">
          <div className={`w-10 h-10 ${statusInfo.iconBg} rounded-full flex items-center justify-center shrink-0`}>
            <img
              src={statusInfo.iconUrl}
              alt="Driver Location"
              className={`${rideStatus === 'arriving' ? 'w-6 h-6' : 'w-4 h-4'} object-contain`}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-0.5">
              <div className={`w-2 h-2 ${rideStatus === 'arriving' ? 'bg-green-500' : 'bg-emerald-500'} rounded-full`} />
              <span className={`text-[11px] ${rideStatus === 'arriving' ? 'text-green-700 font-bold' : 'text-slate-500'} font-medium`}>
                {statusInfo.text}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <p className={`text-xs font-semibold ${rideStatus === 'arriving' ? 'text-green-900' : 'text-slate-900'} truncate`}>
                {isLoading ? 'იტვირთება...' : address}
              </p>

              <button
                onClick={handleRefreshLocation}
                className={`w-6 h-6 ${rideStatus === 'arriving' ? 'bg-green-100 hover:bg-green-200' : 'bg-slate-100 hover:bg-slate-200'} rounded-full flex items-center justify-center shrink-0 transition`}
                title="განახლება"
              >
                <RotateCw
                  className={`w-3 h-3 ${rideStatus === 'arriving' ? 'text-green-600' : 'text-slate-500'} ${isLoading ? 'animate-spin' : ''
                    }`}
                />
              </button>
            </div>
          </div>

          <button
            onClick={handleOpenNavigation}
            className={`w-9 h-9 ${rideStatus === 'arriving' ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} rounded-full flex items-center justify-center shrink-0 transition`}
            title="ნავიგაცია"
          >
            <Navigation className="w-4 h-4 text-white scale-x-[-1]" />
          </button>
        </div>

        {driverLocation && (
          <div className="mt-1 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
            <div>ლატ: {driverLocation.lat.toFixed(6)}</div>
            <div>ლონგ: {driverLocation.lng.toFixed(6)}</div>
          </div>
        )}
      </div>
    </div>
  )
}