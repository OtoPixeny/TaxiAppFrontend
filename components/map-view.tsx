'use client'

import { useEffect, useState, useRef } from 'react'
import dynamic from 'next/dynamic'
import type { Location } from '@/lib/types'

const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
)
const Polyline = dynamic(
  () => import('react-leaflet').then((mod) => mod.Polyline),
  { ssr: false }
)
const Tooltip = dynamic(
  () => import('react-leaflet').then((mod) => mod.Tooltip),
  { ssr: false }
)

interface MapViewProps {
  pickup?: Location | null
  dropoff?: Location | null
  driverLocation?: Location | null
  userLocation?: Location | null
  onMapClick?: (location: Location) => void
  className?: string
  rideStatus?: 'pending' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled'
}

// Helper function to extract house number from address
const extractHouseNumber = (address: string): string => {
  if (!address) return ''
  
  console.log('Extracting house number from:', address)
  
  // Look for house numbers at the beginning of the address
  const match = address.match(/^(\d+)[\s-]?/)
  if (match) {
    console.log('Found number at start:', match[1])
    return match[1]
  }
  
  // Look for house numbers with common Georgian address patterns
  const geoMatch = address.match(/(\d+)\s*(ჩიხი|ქ|ქ\.|ქუჩა|მდე|ბინა|ბ-ნ)/i)
  if (geoMatch) {
    console.log('Found number with Georgian pattern:', geoMatch[1])
    return geoMatch[1]
  }
  
  // Look for patterns like "ქუჩა სახლი 25" or "სახლი 25"
  const sakhlMatch = address.match(/სახლი\s*(\d+)/i)
  if (sakhlMatch) {
    console.log('Found number with სახლი:', sakhlMatch[1])
    return sakhlMatch[1]
  }
  
  // Return first number found in address
  const numberMatch = address.match(/(\d+)/)
  if (numberMatch) {
    console.log('Found first number:', numberMatch[1])
    return numberMatch[1]
  }
  
  console.log('No number found')
  return ''
}

export function MapView({ 
  pickup, 
  dropoff, 
  driverLocation,
  userLocation,
  className = '',
  rideStatus
}: MapViewProps) {
  const [isClient, setIsClient] = useState(false)
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([])
  const [icons, setIcons] = useState<{
    pickup?: L.Icon
    dropoff?: L.Icon
    driver?: L.Icon
    user?: L.Icon
  }>({})
  const mapRef = useRef<any>(null)

  // Default center (Tbilisi)
  const defaultCenter: [number, number] = [41.7151, 44.8271]
  
  const center: [number, number] = driverLocation 
    ? [driverLocation.lat, driverLocation.lng]
    : userLocation 
    ? [userLocation.lat, userLocation.lng]
    : pickup 
    ? [pickup.lat, pickup.lng] 
    : defaultCenter

  useEffect(() => {
    setIsClient(true)
    
    // Import Leaflet on client side only
    import('leaflet').then((L) => {
      // Fix default icon issue
      delete (L.Icon.Default.prototype as { _getIconUrl?: () => string })._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      })

      setIcons({
        pickup: new L.Icon({
          iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="32" height="32">
              <circle cx="12" cy="12" r="10" fill="#22c55e"/>
              <circle cx="12" cy="12" r="4" fill="white"/>
            </svg>
          `),
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        }),
        dropoff: new L.Icon({
          iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ef4444" width="32" height="32">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
              <circle cx="12" cy="9" r="3" fill="white"/>
            </svg>
          `),
          iconSize: [32, 40],
          iconAnchor: [16, 40],
        }),
        driver: new L.Icon({
          iconUrl: 'https://i.imgur.com/c9vL4ld.png',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          className: 'driver-location-icon'
        }),
        user: new L.Icon({
          iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
              <circle cx="12" cy="12" r="10" fill="#3b82f6" opacity="0.3"/>
              <circle cx="12" cy="12" r="6" fill="#3b82f6"/>
            </svg>
          `),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      })
    })
  }, [])

  // Calculate route using real routing API
  useEffect(() => {
    const calculateRoute = async () => {
      let start: Location | null = null
      let end: Location | null = null
      
      console.log('🗺️ MapView Route Calculation:', { rideStatus, driverLocation, pickup, dropoff })
      
      if (rideStatus === 'accepted' || rideStatus === 'arriving') {
        // Route from driver to pickup
        start = driverLocation || null
        end = pickup || null
        console.log('📍 Route: Driver → Pickup', { start, end })
      } else if (rideStatus === 'in_progress') {
        // Route from pickup to destination
        start = pickup || null
        end = dropoff || null
        console.log('📍 Route: Pickup → Dropoff', { start, end })
      } else {
        // Default: pickup to destination
        start = pickup || null
        end = dropoff || null
        console.log('📍 Route: Default (Pickup → Dropoff)', { start, end })
      }
      
      if (!start || !end) {
        console.log('❌ Missing start or end coordinates, clearing route')
        setRouteCoordinates([])
        return
      }
      
      try {
        // Use local API route to avoid CORS issues
        const apiUrl = `/api/route?start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`
        console.log('🌐 Fetching route from:', apiUrl)
        
        const response = await fetch(apiUrl)
        
        if (response.ok) {
          const data = await response.json()
          console.log('✅ Route API response:', data)
          
          const coordinates = data.features[0]?.geometry?.coordinates || []
          console.log('📍 Raw coordinates from API:', coordinates)
          
          // Convert [lng, lat] to [lat, lng] for Leaflet
          const routePoints: [number, number][] = coordinates.map((coord: number[]) => [coord[1], coord[0]])
          console.log('🗺️ Converted route points for Leaflet:', routePoints)
          
          setRouteCoordinates(routePoints)
        } else {
          // Fallback to straight line if API fails
          console.warn('⚠️ Route API failed, using straight line fallback. Status:', response.status)
          const fallbackRoute: [number, number][] = [[start.lat, start.lng], [end.lat, end.lng]]
          console.log('📍 Fallback route:', fallbackRoute)
          setRouteCoordinates(fallbackRoute)
        }
      } catch (error) {
        console.error('❌ Error calculating route:', error)
        // Fallback to straight line
        const fallbackRoute: [number, number][] = [[start.lat, start.lng], [end.lat, end.lng]]
        console.log('📍 Error fallback route:', fallbackRoute)
        setRouteCoordinates(fallbackRoute)
      }
    }
    
    if (isClient) {
      calculateRoute()
    }
  }, [pickup, dropoff, driverLocation, rideStatus, isClient])

  // Recalculate route when driver moves significantly (for accepted/arriving status)
  useEffect(() => {
    if ((rideStatus === 'accepted' || rideStatus === 'arriving') && driverLocation && pickup && isClient) {
      console.log('🚗 Driver moved, recalculating route to pickup')
      const timer = setTimeout(() => {
        // Trigger route recalculation
        const calculateRoute = async () => {
          try {
            const apiUrl = `/api/route?start=${driverLocation.lng},${driverLocation.lat}&end=${pickup.lng},${pickup.lat}`
            console.log('🔄 Recalculating route from driver movement:', apiUrl)
            
            const response = await fetch(apiUrl)
            
            if (response.ok) {
              const data = await response.json()
              const coordinates = data.features[0]?.geometry?.coordinates || []
              const routePoints: [number, number][] = coordinates.map((coord: number[]) => [coord[1], coord[0]])
              setRouteCoordinates(routePoints)
              console.log('✅ Route updated based on driver movement')
            }
          } catch (error) {
            console.error('❌ Error recalculating route:', error)
          }
        }
        
        calculateRoute()
      }, 500) // Small delay to avoid excessive API calls
      
      return () => clearTimeout(timer)
    }
  }, [driverLocation, pickup, rideStatus, isClient])

  // Update map center when driver location changes (for smooth auto-centering)
  useEffect(() => {
    if (isClient && mapRef.current && driverLocation) {
      // Only recenter if driver moved significantly (to avoid jittery updates)
      const currentCenter = mapRef.current.getCenter()
      const distance = Math.sqrt(
        Math.pow(currentCenter.lat - driverLocation.lat, 2) + 
        Math.pow(currentCenter.lng - driverLocation.lng, 2)
      )
      
      // Only recenter if moved more than ~10 meters
      if (distance > 0.0001) {
        console.log('🗺️ Smooth recentering map on driver location:', driverLocation)
        mapRef.current.panTo([driverLocation.lat, driverLocation.lng])
      }
    }
  }, [driverLocation, isClient])

  if (!isClient) {
    return (
      <div className={`bg-muted flex items-center justify-center ${className}`}>
        <div className="text-muted-foreground">რუკა იტვირთება...</div>
      </div>
    )
  }

  return (
    <div className={`${className} relative z-0`}>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css"
      />
      <style>{`
        .leaflet-pane { z-index: 1 !important; }
        .leaflet-tile-pane { z-index: 1 !important; }
        .leaflet-overlay-pane { z-index: 2 !important; }
        .leaflet-shadow-pane { z-index: 3 !important; }
        .leaflet-marker-pane { z-index: 4 !important; }
        .leaflet-tooltip-pane { z-index: 5 !important; }
        .leaflet-popup-pane { z-index: 6 !important; }
        .leaflet-control { z-index: 10 !important; }
        
        .leaflet-tooltip {
          background-color: #22c55e !important;
          color: white !important;
          border: none !important;
          border-radius: 0.375rem !important;
          font-weight: bold !important;
          font-size: 0.875rem !important;
          padding: 0.25rem 0.5rem !important;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
        }
        
        .leaflet-tooltip-top:before {
          border-top-color: #22c55e !important;
        }
        
        .leaflet-tooltip-red {
          background-color: #ef4444 !important;
        }
        
        .leaflet-tooltip-red.leaflet-tooltip-top:before {
          border-top-color: #ef4444 !important;
        }
      `}</style>
      <MapContainer
        center={center}
        zoom={17}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={false}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"
        />
        
        {userLocation && icons.user && (
          <Marker 
            position={[userLocation.lat, userLocation.lng]} 
            icon={icons.user}
          />
        )}
        
        {pickup && icons.pickup && (
          <Marker 
            position={[pickup.lat, pickup.lng]} 
            icon={icons.pickup}
          >
            <Tooltip 
              permanent={true}
              direction="top"
              offset={[0, -20]}
            >
              {pickup.address ? extractHouseNumber(pickup.address) : 'აღება'}
            </Tooltip>
          </Marker>
        )}
        
        {dropoff && icons.dropoff && (
          <Marker 
            position={[dropoff.lat, dropoff.lng]} 
            icon={icons.dropoff}
          >
            <Tooltip 
              permanent={true}
              direction="top"
              offset={[0, -25]}
              className="leaflet-tooltip-red"
            >
              {dropoff.address ? extractHouseNumber(dropoff.address) : 'ჩასვლა'}
            </Tooltip>
          </Marker>
        )}
        
        {driverLocation && icons.driver && (
          <Marker 
            position={[driverLocation.lat, driverLocation.lng]} 
            icon={icons.driver}
          />
        )}
        
        {routeCoordinates.length >= 2 && (
          <Polyline
            positions={routeCoordinates}
            color={rideStatus === 'accepted' || rideStatus === 'arriving' ? '#2563eb' : '#eab308'}
            weight={6}
            opacity={0.8}
            dashArray={rideStatus === 'accepted' || rideStatus === 'arriving' ? '20, 10' : '15, 5'}
            className={rideStatus === 'in_progress' ? 'animate-pulse' : ''}
          />
        )}
      </MapContainer>
      
      {/* Recenter Button */}
      {userLocation && (
        <button
          onClick={() => {
            if (mapRef.current) {
              mapRef.current.setView([userLocation.lat, userLocation.lng], 17)
            }
          }}
          className="absolute bottom-4 right-4 z-[1000] w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110"
          title="ჩემს ლოკაციაზე დაბრუნება"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="24" height="24" className="transform scale-x-[-1]">
            <path d="M12 2l-5 9h3v7l5-9h-3V2z" stroke="white" strokeWidth="1"/>
          </svg>
        </button>
      )}
    </div>
  )
}
