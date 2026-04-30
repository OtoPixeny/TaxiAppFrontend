'use client'

import { useEffect, useState } from 'react'
import { Navigation, RotateCw } from 'lucide-react'
import type { Location } from '@/lib/types'

interface DriverLocationDisplayProps {
  driverLocation: Location | null
  className?: string
}

export function DriverLocationDisplay({ driverLocation, className = '' }: DriverLocationDisplayProps) {
  const [address, setAddress] = useState<string>('მიმდინარე მდებარეობა')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (driverLocation) {
      fetchAddress(driverLocation.lat, driverLocation.lng)
    }
  }, [driverLocation])

  const fetchAddress = async (lat: number, lng: number) => {
    setIsLoading(true)
    try {
      // Using our proxy API to avoid CORS issues
      const response = await fetch(
        `/api/reverse-geocode?lat=${lat}&lng=${lng}`
      )
      
      if (response.ok) {
        const data = await response.json()
        setAddress(data.address || 'მიმდინარე მდებარეობა')
      } else {
        throw new Error('API request failed')
      }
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

  return (
    <div className={`bg-gradient-to-r from-card to-card/90 backdrop-blur-sm border border-border/50 rounded-2xl p-4 shadow-lg ${className}`}>
      <div className="flex items-center gap-3">
        {/* Location Icon - CSS Crescent */}
        <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center shadow-md relative">
          <img 
            src='https://i.imgur.com/c9vL4ld.png' 
            alt="Location Icon"
            className="w-4 h-4 object-contain"
            onLoad={() => console.log('Imgur icon loaded successfully')}
            onError={(e) => {
              console.error('Failed to load Imgur icon, using fallback');
              // Fallback to simple CSS icon
              e.currentTarget.style.display = 'none';
              const parent = e.currentTarget.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div class="w-6 h-6 bg-primary-foreground rounded-full opacity-90 relative">
                    <div class="absolute top-1 right-1 w-3 h-3 bg-white rounded-full opacity-95"></div>
                  </div>
                `;
              }
            }}
          />
        </div>
        
        {/* Location Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs text-muted-foreground font-medium">მძღოლის მდებარეობა</span>
          </div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-foreground truncate">
              {isLoading ? 'იტვირთება...' : address}
            </p>
            <button
              onClick={handleRefreshLocation}
              className="flex-shrink-0 w-6 h-6 bg-secondary/80 hover:bg-secondary rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
              title="განახლება"
            >
              <RotateCw className={`w-3 h-3 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Navigation Arrow - Flipped/Mirrored */}
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md transform scale-x-[-1]">
          <Navigation className="w-5 h-5 text-white" />
        </div>
      </div>
      
      {/* Coordinates Info */}
      {driverLocation && (
        <div className="mt-2 pt-2 border-t border-border/30">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>ლატ: {driverLocation.lat.toFixed(6)}</span>
            <span>ლონ: {driverLocation.lng.toFixed(6)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
