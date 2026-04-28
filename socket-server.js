const { Server } = require('socket.io')
const http = require('http')

// Create HTTP server
const server = http.createServer()

// Create Socket.IO server
const io = new Server(server, {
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
const findNearbyDrivers = (pickupLat, pickupLng, radiusKm = 5) => {
  const nearbyDrivers = []
  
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

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  // Driver goes online
  socket.on('driver-online', (driver) => {
    console.log('Driver went online:', driver.id)
    console.log('Driver location:', driver.current_lat, driver.current_lng)
    console.log('Driver available:', driver.is_available)
    activeDrivers.set(driver.id, { driver, socketId: socket.id })
    socket.driverId = driver.id
    console.log('Total active drivers:', activeDrivers.size)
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

  // Rider connects
  socket.on('rider-connect', (riderId) => {
    console.log('Rider connected:', riderId)
    activeRiders.set(riderId, socket.id)
    socket.riderId = riderId
  })

  // User requests a ride
  socket.on('request-ride', (ride) => {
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
  socket.on('accept-ride', (data) => {
    console.log('Ride accepted:', data.rideId, 'by driver:', data.driverId)
    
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
  socket.on('driver-offline', (driverId) => {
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

const PORT = 3002
server.listen(PORT, () => {
  console.log(`🚀 WebSocket server running on port ${PORT}`)
  console.log(`📍 Connect to: http://localhost:${PORT}`)
})
