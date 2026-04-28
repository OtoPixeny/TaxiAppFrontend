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

interface MapViewProps {
  pickup?: Location | null
  dropoff?: Location | null
  driverLocation?: Location | null
  userLocation?: Location | null
  onMapClick?: (location: Location) => void
  className?: string
}


export function MapView({ 
  pickup, 
  dropoff, 
  driverLocation,
  userLocation,
  onMapClick,
  className = ''
}: MapViewProps) {
  const [isClient, setIsClient] = useState(false)
  const [icons, setIcons] = useState<{
    pickup?: L.Icon
    dropoff?: L.Icon
    driver?: L.Icon
    user?: L.Icon
  }>({})

  // Default center (Tbilisi)
  const defaultCenter: [number, number] = [41.7151, 44.8271]
  
  const center: [number, number] = pickup 
    ? [pickup.lat, pickup.lng] 
    : userLocation 
    ? [userLocation.lat, userLocation.lng]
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
        <div className="text-muted-foreground">Loading map...</div>
      </div>
    )
  }

  const routePoints: [number, number][] = []
  if (pickup) routePoints.push([pickup.lat, pickup.lng])
  if (dropoff) routePoints.push([dropoff.lat, dropoff.lng])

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
      `}</style>
      <MapContainer
        center={center}
        zoom={14}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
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
          />
        )}
        
        {dropoff && icons.dropoff && (
          <Marker 
            position={[dropoff.lat, dropoff.lng]} 
            icon={icons.dropoff}
          />
        )}
        
        {driverLocation && icons.driver && (
          <Marker 
            position={[driverLocation.lat, driverLocation.lng]} 
            icon={icons.driver}
          />
        )}
        
        {routePoints.length === 2 && (
          <Polyline
            positions={routePoints}
            color="#facc15"
            weight={4}
            opacity={0.8}
            dashArray="10, 10"
          />
        )}
        
        {onMapClick && <MapEvents onMapClick={onMapClick} />}
      </MapContainer>
    </div>
  )
}

// Simple MapEvents component
function MapEvents({ onMapClick }: { onMapClick?: (location: Location) => void }) {
  useEffect(() => {
    if (!onMapClick) return

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('.leaflet-container')) {
        // Get the map instance
        const mapContainer = target.closest('.leaflet-container')
        if (mapContainer) {
          import('leaflet').then((L) => {
            // Try to get coordinates from click event
            const rect = mapContainer.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            
            // This is a simplified approach - in a real implementation,
            // you'd need to properly convert screen coordinates to lat/lng
            // For now, we'll use a rough approximation
            const lat = 41.7151 + (y - rect.height/2) * 0.001
            const lng = 44.8271 + (x - rect.width/2) * 0.001
            
            onMapClick({ lat, lng, address: `${lat.toFixed(6)}, ${lng.toFixed(6)}` })
          })
        }
      }
    }

    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [onMapClick])

  return null
}
