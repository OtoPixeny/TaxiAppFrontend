'use client'

import { useEffect, useState, useRef } from 'react'
import type { Location } from '@/lib/types'

interface SimpleMapProps {
  center: [number, number]
  pickup?: Location | null
  dropoff?: Location | null
  driverLocation?: Location | null
  userLocation?: Location | null
  routeCoordinates: [number, number][]
  icons: {
    pickup?: L.Icon
    dropoff?: L.Icon
    driver?: L.Icon
    user?: L.Icon
  }
  rideStatus?: string
  isDriverView?: boolean
  mapRef: any
}

// Helper function to extract house number from address
function extractHouseNumber(address: string): string {
  if (!address) return ''
  
  // Look for house numbers at the beginning of the address
  const match = address.match(/^(\d+)[\s-]?/)
  if (match) {
    return match[1]
  }
  
  // Look for house numbers with common Georgian address patterns
  const geoMatch = address.match(/(\d+)\s*(ჩიხი|ქ|ქ\.|ქუჩა|მდე|ბინა|ბ-ნ)/i)
  if (geoMatch) {
    return geoMatch[1]
  }
  
  // Look for patterns like "ქუჩა სახლი 25" or "სახლი 25"
  const sakhlMatch = address.match(/სახლი\s*(\d+)/i)
  if (sakhlMatch) {
    return sakhlMatch[1]
  }
  
  // Return first number found in address
  const numberMatch = address.match(/(\d+)/)
  if (numberMatch) {
    return numberMatch[1]
  }
  
  return ''
}

export function SimpleMap({
  center,
  pickup,
  dropoff,
  driverLocation,
  userLocation,
  routeCoordinates,
  icons,
  rideStatus,
  isDriverView,
  mapRef
}: SimpleMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<any>(null)
  const isInitializing = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current || map || isInitializing.current) return

    const initializeMap = async () => {
      try {
        isInitializing.current = true
        // Check if container already has a map initialized
        if (mapContainerRef.current && (mapContainerRef.current as any)._leaflet_id) {
          console.log('Map already initialized, skipping')
          return
        }

        // Dynamically import Leaflet only on client side
        const L = await import('leaflet')
        
        // Fix default icon issue
        delete (L.Icon.Default.prototype as any)._getIconUrl
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        })

        // Check again after await in case it was unmounted
        if (!mapContainerRef.current || (mapContainerRef.current as any)._leaflet_id) return

        // Initialize map
        const leafletMap = L.map(mapContainerRef.current!, {
          center: center,
          zoom: 17
        })
        
        // Add tile layer
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }).addTo(leafletMap)

        setMap(leafletMap)
        isInitializing.current = false
        
        // Set the map ref for parent component
        if (mapRef) {
          mapRef.current = leafletMap
        }
      } catch (error) {
        console.error('Error initializing map:', error)
        isInitializing.current = false
      }
    }

    initializeMap()

    // Cleanup function
    return () => {
      if (map) {
        map.remove()
        setMap(null)
      }
      // Clear the container content
      if (mapContainerRef.current) {
        mapContainerRef.current.innerHTML = ''
        // Remove any leaflet-specific properties
        delete (mapContainerRef.current as any)._leaflet
      }
    }
  }, [])

  // Update map center when center prop changes
  useEffect(() => {
    if (map && center) {
      map.setView(center, 17)
    }
  }, [map, center])

  // Add markers when map is ready
  useEffect(() => {
    if (!map) return

    // Clear existing markers and polylines
    map.eachLayer((layer: any) => {
      try {
        if (layer instanceof (window as any).L.Marker || layer instanceof (window as any).L.Polyline) {
          map.removeLayer(layer)
        }
      } catch (error) {
        console.warn('Error removing layer:', error)
      }
    })

    // Add user location marker
    if (userLocation && icons.user) {
      try {
        (window as any).L.marker([userLocation.lat, userLocation.lng], { icon: icons.user }).addTo(map)
      } catch (error) {
        console.warn('Error adding user marker:', error)
      }
    }

    // Add pickup marker
    if (pickup && icons.pickup) {
      try {
        const marker = (window as any).L.marker([pickup.lat, pickup.lng], { icon: icons.pickup }).addTo(map)
        
        // Add tooltip for pickup
        const pickupText = pickup.address ? extractHouseNumber(pickup.address) : 'აღება'
        marker.bindTooltip(pickupText, {
          permanent: true,
          direction: 'top',
          offset: [0, -20],
          className: 'leaflet-tooltip'
        }).openTooltip()
      } catch (error) {
        console.warn('Error adding pickup marker:', error)
      }
    }

    // Add dropoff marker
    if (dropoff && icons.dropoff) {
      try {
        const marker = (window as any).L.marker([dropoff.lat, dropoff.lng], { icon: icons.dropoff }).addTo(map)
        
        // Add tooltip for dropoff
        const dropoffText = dropoff.address ? extractHouseNumber(dropoff.address) : 'ჩასვლა'
        marker.bindTooltip(dropoffText, {
          permanent: true,
          direction: 'top',
          offset: [0, -25],
          className: 'leaflet-tooltip-red'
        }).openTooltip()
      } catch (error) {
        console.warn('Error adding dropoff marker:', error)
      }
    }

    // Add driver location marker
    console.log('🗺️ SimpleMap: Adding driver marker', { driverLocation, hasDriverIcon: !!icons.driver, rideStatus })
    if (driverLocation && icons.driver) {
      try {
        const driverMarker = (window as any).L.marker([driverLocation.lat, driverLocation.lng], { icon: icons.driver }).addTo(map)
        
        // Add special tooltip when driver has arrived
        if (rideStatus === 'arriving' && !isDriverView) {
          driverMarker.bindTooltip('🚗 მძღოლი მივიდა! აქ ვარ!', {
            permanent: true,
            direction: 'top',
            offset: [0, -45],
            className: 'leaflet-tooltip-arrived'
          }).openTooltip()
          
          // Add a pulsing circle around driver location when arrived
          const pulseCircle = (window as any).L.circle([driverLocation.lat, driverLocation.lng], {
            color: '#22c55e',
            fillColor: '#22c55e',
            fillOpacity: 0.2,
            radius: 50,
            className: 'driver-arrival-pulse'
          }).addTo(map)
          
          // Animate the pulse circle
          let pulseRadius = 50
          let pulseDirection = 1
          const pulseInterval = setInterval(() => {
            try {
              pulseRadius += pulseDirection * 2
              if (pulseRadius > 80 || pulseRadius < 50) {
                pulseDirection *= -1
              }
              pulseCircle.setRadius(pulseRadius)
            } catch (error) {
              console.warn('Error animating pulse circle:', error)
            }
          }, 100)
          
          // Clear interval after 10 seconds
          setTimeout(() => clearInterval(pulseInterval), 10000)
        } else if (rideStatus === 'accepted' && !isDriverView) {
          // Show "coming to you" message when driver is on the way
          driverMarker.bindTooltip('🛣️ მოდი თქვენკენ', {
            permanent: true,
            direction: 'top',
            offset: [0, -30],
            className: 'leaflet-tooltip-coming'
          }).openTooltip()
        }
        
        console.log('✅ Driver marker added to map at:', [driverLocation.lat, driverLocation.lng])
      } catch (error) {
        console.warn('Error adding driver marker:', error)
      }
    } else {
      // Always log if we have driver location but no icon, as this indicates a problem
      if (driverLocation && !icons.driver) {
        console.log('❌ Driver icon not available:', { driverLocation: !!driverLocation, iconsDriver: !!icons.driver })
      } else if (!driverLocation) {
        console.log('ℹ️ Driver location not available for marker')
      } else {
        console.log('ℹ️ Driver marker conditions not met:', { driverLocation: !!driverLocation, iconsDriver: !!icons.driver })
      }
    }

    // Add route polyline
    if (routeCoordinates.length >= 2) {
      try {
        (window as any).L.polyline(routeCoordinates, {
          color: (rideStatus === 'accepted' || rideStatus === 'arriving') ? '#2563eb' : '#eab308',
          weight: 6,
          opacity: 0.8,
          dashArray: (rideStatus === 'accepted' || rideStatus === 'arriving') ? '20, 10' : '15, 5'
        }).addTo(map)
      } catch (error) {
        console.warn('Error adding route polyline:', error)
      }
    }
  }, [map, pickup, dropoff, driverLocation, userLocation, routeCoordinates, icons, rideStatus])

  return (
    <div 
      ref={mapContainerRef} 
      style={{ height: '100%', width: '100%', zIndex: 0 }}
    />
  )
}
