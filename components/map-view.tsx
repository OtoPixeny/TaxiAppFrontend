'use client'

import { useEffect, useState, useRef } from 'react'
import dynamic from 'next/dynamic'
import type { Location } from '@/lib/types'

// Import the SimpleMap component dynamically
const SimpleMap = dynamic(
  () => import('./simple-map').then((mod) => mod.SimpleMap),
  { ssr: false }
)

interface MapViewProps {
  pickup?: Location | null
  dropoff?: Location | null
  driverLocation?: Location | null
  userLocation?: Location | null
  onMapClick?: (location: Location) => void
  className?: string
  rideStatus?: 'pending' | 'drivers-viewing' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled'
  isDriverView?: boolean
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
  rideStatus,
  isDriverView = false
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

  console.log('🗺️ MapView: Props received', { driverLocation, rideStatus })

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
          iconUrl: rideStatus === 'arriving' ? 'https://i.imgur.com/vV3S2qv.png' : 'https://i.imgur.com/c9vL4ld.png',
          iconSize: rideStatus === 'arriving' ? [45, 45] : [30, 30],
          iconAnchor: rideStatus === 'arriving' ? [22, 22] : [15, 15],
          className: rideStatus === 'arriving' ? 'driver-arrived-icon' : 'driver-location-icon'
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
          
          const coordinates = data.routes?.[0]?.geometry?.coordinates || []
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
              const coordinates = data.routes?.[0]?.geometry?.coordinates || []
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
        
        .driver-arrived-icon {
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4)) !important;
          z-index: 1000 !important;
          animation: pulse-arrived 2s infinite !important;
        }
        
        @keyframes pulse-arrived {
          0% {
            transform: scale(1);
            filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4));
          }
          50% {
            transform: scale(1.1);
            filter: drop-shadow(0 6px 12px rgba(34, 197, 94, 0.6));
          }
          100% {
            transform: scale(1);
            filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4));
          }
        }
        
        .driver-location-icon {
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3)) !important;
          z-index: 999 !important;
        }
        
        .leaflet-tooltip-arrived {
          background-color: #22c55e !important;
          color: white !important;
          border: none !important;
          border-radius: 0.5rem !important;
          font-weight: bold !important;
          font-size: 1rem !important;
          padding: 0.5rem 0.75rem !important;
          box-shadow: 0 8px 16px rgba(34, 197, 94, 0.3) !important;
          animation: tooltip-pulse 2s infinite !important;
        }
        
        .leaflet-tooltip-arrived.leaflet-tooltip-top:before {
          border-top-color: #22c55e !important;
        }
        
        @keyframes tooltip-pulse {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-2px);
          }
        }
        
        .leaflet-tooltip-coming {
          background-color: #3b82f6 !important;
          color: white !important;
          border: none !important;
          border-radius: 0.5rem !important;
          font-weight: bold !important;
          font-size: 0.9rem !important;
          padding: 0.4rem 0.6rem !important;
          box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3) !important;
        }
        
        .leaflet-tooltip-coming.leaflet-tooltip-top:before {
          border-top-color: #3b82f6 !important;
        }
        
        .driver-arrival-pulse {
          animation: circle-pulse 2s infinite !important;
        }
        
        @keyframes circle-pulse {
          0% {
            opacity: 0.6;
            stroke-width: 2;
          }
          50% {
            opacity: 0.3;
            stroke-width: 4;
          }
          100% {
            opacity: 0.6;
            stroke-width: 2;
          }
        }
      `}</style>
      
      {SimpleMap && (
        <SimpleMap
          center={center}
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={driverLocation}
          userLocation={userLocation}
          routeCoordinates={routeCoordinates}
          icons={icons}
          rideStatus={rideStatus}
          isDriverView={isDriverView}
          mapRef={mapRef}
        />
      )}
      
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
    </div>)
}
