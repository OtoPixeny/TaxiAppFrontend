import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'
import { Server as NetServer } from 'http'

export const config = {
  api: {
    bodyParser: false,
  },
}

const SocketHandler = (req: NextApiRequest, res: NextApiResponse & { socket: any }) => {
  if (res.socket.server.io) {
    console.log('Socket is already running')
  } else {
    console.log('Socket is initializing')
    const httpServer: NetServer = res.socket.server as any
    const io = new ServerIO(httpServer, {
      path: '/api/socket',
      addTrailingSlash: false,
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    })

    // Store active drivers and their locations
    const activeDrivers = new Map()
    // Store active riders
    const activeRiders = new Map()
    // Store pending ride requests
    const pendingRides = new Map()

    // Helper function to calculate distance between two points
    const calculateDistance = (lat1, lng1, lat2, lng2) => {
      const R = 6371 // Earth's radius in kilometers
      const dLat = (lat2 - lat1) * Math.PI / 180
      const dLng = (lng2 - lng1) * Math.PI / 180
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng/2) * Math.sin(dLng/2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
      return R * c
    }

    // Helper function to find nearby drivers
    const findNearbyDrivers = (pickupLat, pickupLng, radiusKm = 50) => {
      const nearbyDrivers = []
      
      activeDrivers.forEach(({ driver, socketId }) => {
        if (driver.is_available && driver.current_lat && driver.current_lng) {
          const distance = calculateDistance(
            pickupLat, pickupLng,
            driver.current_lat, driver.current_lng
          )
          if (distance <= radiusKm) {
            nearbyDrivers.push({ driver, socketId })
          }
        }
      })
      
      return nearbyDrivers
    }

    io.on('connection', (socket) => {
      console.log('Client connected:', socket.id)

      // Driver goes online
      socket.on('driver-online', (driver) => {
        console.log('Driver went online:', driver.id)
        activeDrivers.set(driver.id, { driver, socketId: socket.id })
        socket.driverId = driver.id
        
        // Broadcast active drivers count to all clients
        io.emit('active-drivers-count', activeDrivers.size)
      })

      // Driver updates location
      socket.on('update-location', (data) => {
        const driverData = activeDrivers.get(data.driverId)
        if (driverData) {
          driverData.driver.current_lat = data.lat
          driverData.driver.current_lng = data.lng
          activeDrivers.set(data.driverId, driverData)
        }
      })

      // Driver sends location updates to rider
      socket.on('driver-location-update', (data) => {
        const riderSocket = activeRiders.get(data.riderId)
        if (riderSocket) {
          io.to(riderSocket).emit('driver-location', {
            rideId: data.rideId,
            location: data.location
          })
        }
      })

      // Rider connects
      socket.on('rider-connect', (riderId) => {
        console.log('Rider connected:', riderId)
        activeRiders.set(riderId, socket.id)
        socket.riderId = riderId
        
        // Send current active drivers count to the new rider
        socket.emit('active-drivers-count', activeDrivers.size)
      })

      // User requests a ride
      socket.on('request-ride', (ride) => {
        console.log('Ride requested:', ride.id)
        
        // Store the ride request
        pendingRides.set(ride.id, ride)
        
        // Find nearby drivers
        const nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng)
        
        if (nearbyDrivers.length === 0) {
          const riderSocket = activeRiders.get(ride.rider_id)
          if (riderSocket) {
            io.to(riderSocket).emit('no-drivers-available', { rideId: ride.id })
          }
          return
        }

        // Send ride request to nearby drivers
        nearbyDrivers.forEach(({ socketId }) => {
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
      socket.on('accept-ride', (data) => {
        const ride = pendingRides.get(data.rideId)
        if (!ride) return

        // Update ride status
        ride.status = 'accepted'
        ride.driver_id = data.driverId
        ride.accepted_at = new Date().toISOString()

        // Get driver info
        const driverData = activeDrivers.get(data.driverId)
        if (driverData) {
          ride.driver = driverData.driver
          driverData.driver.is_available = false
          activeDrivers.set(data.driverId, driverData)
        }

        // Remove from pending rides
        pendingRides.delete(data.rideId)

        // Notify rider
        const riderSocket = activeRiders.get(ride.rider_id)
        if (riderSocket) {
          io.to(riderSocket).emit('ride-accepted', ride)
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
      socket.on('reject-ride', (data) => {
        const ride = pendingRides.get(data.rideId)
        if (ride) {
          const nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng)
            .filter(d => d.driver.id !== data.driverId)
          
          if (nearbyDrivers.length > 0) {
            nearbyDrivers.forEach(({ socketId }) => {
              io.to(socketId).emit('ride-request', ride)
            })
          } else {
            const riderSocket = activeRiders.get(ride.rider_id)
            if (riderSocket) {
              io.to(riderSocket).emit('no-drivers-available', { rideId: data.rideId })
            }
            pendingRides.delete(data.rideId)
          }
        }
      })

      // Driver goes offline
      socket.on('driver-offline', (driverId) => {
        console.log('Driver went offline:', driverId)
        activeDrivers.delete(driverId)
        
        // Broadcast active drivers count to all clients
        io.emit('active-drivers-count', activeDrivers.size)
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
        
        if (socket.driverId) {
          activeDrivers.delete(socket.driverId)
          io.emit('active-drivers-count', activeDrivers.size)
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
