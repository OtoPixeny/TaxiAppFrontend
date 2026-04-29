import { Server as NetServer } from 'http'
import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO, Socket } from 'socket.io'
import { Ride, Driver } from './types'

interface ExtendedSocket extends Socket {
  driverId?: string
  riderId?: string
}

export interface NextApiResponseWithSocket extends NextApiResponse {
  socket: any
}

export const config = {
  api: {
    bodyParser: false,
  },
}

const SocketHandler = (req: NextApiRequest, res: NextApiResponseWithSocket) => {
  if (res.socket.server.io) {
    console.log('Socket is already running')
  } else {
    console.log('Socket is initializing')
    const httpServer: NetServer = res.socket.server as any
    const io = new ServerIO(httpServer, {
      path: '/api/socket/io',
      addTrailingSlash: false,
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    })

    // Store active drivers and their locations
    const activeDrivers = new Map<string, { driver: Driver; socketId: string }>()
    // Store active riders
    const activeRiders = new Map<string, string>()
    // Store pending ride requests
    const pendingRides = new Map<string, Ride>()

    // Helper function to calculate distance between two points
    const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
      const R = 6371 // Earth's radius in kilometers
      const dLat = (lat2 - lat1) * Math.PI / 180
      const dLng = (lng2 - lng1) * Math.PI / 180
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng/2) * Math.sin(dLng/2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
      return R * c
    }

    // Helper function to find nearby drivers
    const findNearbyDrivers = (pickupLat: number, pickupLng: number, radiusKm: number = 50): Array<{ driver: Driver; socketId: string }> => {
      const nearbyDrivers: Array<{ driver: Driver; socketId: string }> = []
      
      console.log('Finding nearby drivers for pickup:', pickupLat, pickupLng)
      console.log('Active drivers:', activeDrivers.size)
      
      activeDrivers.forEach(({ driver, socketId }) => {
        console.log('Checking driver:', driver.id, 'Available:', driver.is_available, 'Location:', driver.current_lat, driver.current_lng)
        
        if (driver.is_available && driver.current_lat && driver.current_lng) {
          const distance = calculateDistance(
            pickupLat, pickupLng,
            driver.current_lat, driver.current_lng
          )
          console.log('Distance to driver:', distance, 'km')
          if (distance <= radiusKm) {
            nearbyDrivers.push({ driver, socketId })
            console.log('Driver is nearby!')
          }
        } else {
          console.log('Driver not available or no location')
        }
      })
      
      return nearbyDrivers
    }

    io.on('connection', (socket: ExtendedSocket) => {
      console.log('Client connected:', socket.id)

      // Driver goes online
      socket.on('driver-online', (driver: Driver) => {
        console.log('Driver went online:', driver.id)
        console.log('Driver location:', driver.current_lat, driver.current_lng)
        console.log('Driver available:', driver.is_available)
        activeDrivers.set(driver.id, { driver, socketId: socket.id })
        socket.driverId = driver.id
        console.log('Total active drivers:', activeDrivers.size)
      })

      // Driver updates location
      socket.on('update-location', (data: { driverId: string; lat: number; lng: number }) => {
        const driverData = activeDrivers.get(data.driverId)
        if (driverData) {
          driverData.driver.current_lat = data.lat
          driverData.driver.current_lng = data.lng
          activeDrivers.set(data.driverId, driverData)
        }
      })

      // Rider connects
      socket.on('rider-connect', (riderId: string) => {
        console.log('Rider connected:', riderId)
        activeRiders.set(riderId, socket.id)
        socket.riderId = riderId
      })

      // User requests a ride
      socket.on('request-ride', (ride: Ride) => {
        console.log('Ride requested:', ride.id)
        console.log('Active drivers count:', activeDrivers.size)
        console.log('Active riders count:', activeRiders.size)
        console.log('Rider ID:', ride.rider_id)
        
        // Store the ride request
        pendingRides.set(ride.id, ride)
        
        // Find nearby drivers
        const nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng)
        console.log('Nearby drivers found:', nearbyDrivers.length)
        
        if (nearbyDrivers.length === 0) {
          console.log('No nearby drivers available')
          // No drivers available
          const riderSocket = activeRiders.get(ride.rider_id)
          if (riderSocket) {
            io.to(riderSocket).emit('no-drivers-available', { rideId: ride.id })
            console.log('Sent no-drivers-available to rider')
          } else {
            console.log('Rider socket not found for ID:', ride.rider_id)
          }
          return
        }

        console.log('Sending ride request to drivers:', nearbyDrivers.map(d => d.driver.id))
        // Send ride request to nearby drivers
        nearbyDrivers.forEach(({ socketId, driver }) => {
          console.log('Sending to driver socket:', socketId, 'Driver ID:', driver.id)
          io.to(socketId).emit('ride-request', ride)
        })

        // Set timeout for ride request (30 seconds)
        setTimeout(() => {
          if (pendingRides.has(ride.id)) {
            const riderSocket = activeRiders.get(ride.rider_id)
            if (riderSocket) {
              io.to(riderSocket).emit('ride-timeout', { rideId: ride.id })
            }
            pendingRides.delete(ride.id)
          }
        }, 30000)
      })

      // Driver accepts ride
      socket.on('accept-ride', async (data: { rideId: string; driverId: string }) => {
        console.log('Ride accepted:', data.rideId, 'by driver:', data.driverId)
        
        const ride = pendingRides.get(data.rideId)
        if (!ride) {
          console.log('Ride not found in pending rides:', data.rideId)
          return
        }

        console.log('Found ride:', ride)
        console.log('Rider ID:', ride.rider_id)

        // Update ride status
        ride.status = 'accepted'
        ride.driver_id = data.driverId
        ride.accepted_at = new Date().toISOString()

        // Get driver info
        const driverData = activeDrivers.get(data.driverId)
        if (driverData) {
          ride.driver = driverData.driver
          // Update driver availability to false (they're now busy)
          driverData.driver.is_available = false
          activeDrivers.set(data.driverId, driverData)
        }

        // Remove from pending rides
        pendingRides.delete(data.rideId)

        // TODO: Persist to database - for now just handle in-memory
        // In production, you'd want to update the database here

        // Notify rider
        const riderSocket = activeRiders.get(ride.rider_id)
        console.log('Active riders:', Array.from(activeRiders.keys()))
        console.log('Rider socket ID:', riderSocket)
        
        if (riderSocket) {
          console.log('Sending ride-accepted to rider socket:', riderSocket)
          io.to(riderSocket).emit('ride-accepted', ride)
        } else {
          console.log('Rider socket not found for rider ID:', ride.rider_id)
        }

        // Notify all other drivers that this ride is no longer available
        const nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng)
        nearbyDrivers.forEach(({ socketId, driver }) => {
          if (driver.id !== data.driverId) {
            io.to(socketId).emit('ride-taken', { rideId: data.rideId })
          }
        })
      })

      // Driver rejects ride
      socket.on('reject-ride', (data: { rideId: string; driverId: string }) => {
        console.log('Ride rejected:', data.rideId, 'by driver:', data.driverId)
        
        // Find other nearby drivers and send request to them
        const ride = pendingRides.get(data.rideId)
        if (ride) {
          const nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng)
            .filter(d => d.driver.id !== data.driverId)
          
          if (nearbyDrivers.length > 0) {
            nearbyDrivers.forEach(({ socketId }) => {
              io.to(socketId).emit('ride-request', ride)
            })
          } else {
            // No more drivers available
            const riderSocket = activeRiders.get(ride.rider_id)
            if (riderSocket) {
              io.to(riderSocket).emit('no-drivers-available', { rideId: data.rideId })
            }
            pendingRides.delete(data.rideId)
          }
        }
      })

      // Driver goes offline
      socket.on('driver-offline', (driverId: string) => {
        console.log('Driver went offline:', driverId)
        activeDrivers.delete(driverId)
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
        
        if (socket.driverId) {
          activeDrivers.delete(socket.driverId)
        }
        
        if (socket.riderId) {
          activeRiders.delete(socket.riderId)
        }
      })
    })

    res.socket.server.io = io
  }
  res.end()
}

export default SocketHandler
