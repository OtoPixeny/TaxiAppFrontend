'use client'

import { useEffect, useState } from 'react'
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

  // Default center (Tbilisi)
  const defaultCenter: [number, number] = [41.7151, 44.8271]
  
  const center: [number, number] = userLocation 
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
          iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#facc15" width="40" height="40">
              <rect x="2" y="6" width="20" height="12" rx="3" fill="#facc15" stroke="#000" stroke-width="1"/>
              <circle cx="6" cy="18" r="2" fill="#333"/>
              <circle cx="18" cy="18" r="2" fill="#333"/>
              <rect x="14" y="8" width="6" height="4" rx="1" fill="#87CEEB"/>
            </svg>
          `),
          iconSize: [40, 40],
          iconAnchor: [20, 20],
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

  if (!isClient) {
    return (
      <div className={`bg-muted flex items-center justify-center ${className}`}>
        <div className="text-muted-foreground">რუკა იტვირთება...</div>
      </div>
    )
  }

  // Calculate route using real routing API
  useEffect(() => {
    const calculateRoute = async () => {
      let start: Location | null = null
      let end: Location | null = null
      
      if (rideStatus === 'accepted' || rideStatus === 'arriving') {
        // Route from driver to pickup
        start = driverLocation || null
        end = pickup || null
      } else if (rideStatus === 'in_progress') {
        // Route from pickup to destination
        start = pickup || null
        end = dropoff || null
      } else {
        // Default: pickup to destination
        start = pickup || null
        end = dropoff || null
      }
      
      if (!start || !end) {
        setRouteCoordinates([])
        return
      }
      
      try {
        // Use OpenRouteService API for real routing
        const response = await fetch(
          `https://api.openrouteservice.org/v2/directions/driving-car?api_key=5b3ce3597851110001cf6248e3a8c6b8a9e84b1d9b3e4d8e5b4d8e5b&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`
        )
        
        if (response.ok) {
          const data = await response.json()
          const coordinates = data.features[0]?.geometry?.coordinates || []
          // Convert [lng, lat] to [lat, lng] for Leaflet
          const routePoints: [number, number][] = coordinates.map((coord: number[]) => [coord[1], coord[0]])
          setRouteCoordinates(routePoints)
        } else {
          // Fallback to straight line if API fails
          setRouteCoordinates([[start.lat, start.lng], [end.lat, end.lng]])
        }
      } catch (error) {
        console.error('Error calculating route:', error)
        // Fallback to straight line
        setRouteCoordinates([[start.lat, start.lng], [end.lat, end.lng]])
      }
    }
    
    if (isClient) {
      calculateRoute()
    }
  }, [pickup, dropoff, driverLocation, rideStatus, isClient])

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
            color={rideStatus === 'accepted' || rideStatus === 'arriving' ? '#3b82f6' : '#facc15'}
            weight={5}
            opacity={0.9}
            dashArray={rideStatus === 'accepted' || rideStatus === 'arriving' ? '15, 5' : '10, 10'}
          />
        )}
      </MapContainer>
    </div>
  )
}
