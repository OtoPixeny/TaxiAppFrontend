'use client'

import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet'
import type { Location } from '@/lib/types'

interface MapWrapperProps {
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
  mapRef: any
}

// Helper function to extract house number from address
export function extractHouseNumber(address: string): string {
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

export function MapWrapper({
  center,
  pickup,
  dropoff,
  driverLocation,
  userLocation,
  routeCoordinates,
  icons,
  rideStatus,
  mapRef
}: MapWrapperProps) {
  return (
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
  )
}
