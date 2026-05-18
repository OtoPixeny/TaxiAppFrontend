'use client'

import { useState, useCallback, useEffect } from 'react'
import { MapPin, Navigation, Search, X } from 'lucide-react'
import type { Location } from '@/lib/types'

interface LocationInputProps {
  placeholder: string
  value: Location | null
  onChange: (location: Location | null) => void
  icon?: 'pickup' | 'dropoff'
  autoFocus?: boolean
  onFocus?: () => void
  onBlur?: () => void
}

interface SearchResult {
  display_name: string
  lat: string
  lon: string
}

export function LocationInput({
  placeholder,
  value,
  onChange,
  icon = 'pickup',
  autoFocus = false,
  onFocus,
  onBlur,
}: LocationInputProps) {
  const [query, setQuery] = useState(value?.address || '')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)

  useEffect(() => {
    if (value?.address) {
      setQuery(value.address)
    }
  }, [value?.address])

  const searchLocations = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < 3) {
      setResults([])
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery + ', Georgia'
        )}&limit=5`
      )
      const data = await response.json()
      setResults(data)
    } catch (error) {
      console.error('Search error:', error)
      setResults([])
    }
    setIsSearching(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query && query !== value?.address) {
        searchLocations(query)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [query, searchLocations, value?.address])

  const handleSelect = (result: SearchResult) => {
    const address = result.display_name.split(',').slice(0, 3).join(',')
    onChange({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      address,
    })
    setQuery(address)
    setShowResults(false)
    setResults([])
  }

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords

          // Reverse geocode
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            )
            const data = await response.json()
            const address = data.display_name?.split(',').slice(0, 3).join(',') || 'ჩემი ადგილმდებარეობა'

            onChange({
              lat: latitude,
              lng: longitude,
              address,
            })
            setQuery(address)
          } catch {
            onChange({
              lat: latitude,
              lng: longitude,
              address: 'ჩემი ადგილმდებარეობა',
            })
            setQuery('ჩემი ადგილმდებარეობა')
          }
        },
        (error) => {
          console.error('Geolocation error:', error)
        }
      )
    }
  }

  const handleClear = () => {
    setQuery('')
    onChange(null)
    setResults([])
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-3 bg-secondary rounded-xl px-4 py-auto min-h-[48px]">
        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${icon === 'pickup' ? 'bg-green-500' : 'bg-red-500'
          }`} />

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setShowResults(true)
          }}
          onFocus={() => {
            setShowResults(true)
            onFocus?.()
          }}
          onBlur={() => {
            // Delay hiding results to allow click events to fire
            setTimeout(() => {
              setShowResults(false)
              onBlur?.()
            }, 150)
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="flex-1 bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
          suppressHydrationWarning
          data-fdprocessedid={undefined}
        />

        {query ? (
          <button onClick={handleClear} className="text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        ) : icon === 'pickup' ? (
          <button
            onClick={handleUseCurrentLocation}
            className="text-muted-foreground"
          >
            <Navigation className="w-5 h-5" />
          </button>
        ) : (
          <Search className="w-5 h-5 text-muted-foreground" />
        )}
      </div>

      {showResults && (results.length > 0 || isSearching) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card rounded-xl shadow-lg border border-border overflow-hidden z-50">
          {isSearching ? (
            <div className="p-4 text-center text-muted-foreground">
              იძებნება...
            </div>
          ) : (
            results.map((result, index) => (
              <button
                key={index}
                onClick={() => handleSelect(result)}
                className="w-full flex items-center gap-3 p-4 hover:bg-secondary transition-colors text-left"
              >
                <MapPin className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                <span className="text-sm line-clamp-2">
                  {result.display_name}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
