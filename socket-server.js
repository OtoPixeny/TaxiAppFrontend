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
const findNearbyDrivers = (pickupLat, pickupLng, radiusKm = 500, rideClass = null) => {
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
      console.log('Distance to driver:', distance, 'km', 'Class:', driver.car_class, 'Requested Class:', rideClass)
      
      // Filter by availability and distance. car_class is optional — if driver has no class set, include them.
      if (distance <= radiusKm && (!rideClass || !driver.car_class || driver.car_class === rideClass)) {
        nearbyDrivers.push({ driver, socketId })
        console.log('Driver is nearby and matches!')
      }
    } else {
      console.log('Driver not available or no location')
    }
  })
  
  return nearbyDrivers
}

// Get ALL online available drivers (fallback when no class match)
const getAllOnlineDrivers = () => {
  const drivers = []
  activeDrivers.forEach(({ driver, socketId }) => {
    if (driver.is_available) {
      drivers.push({ driver, socketId })
    }
  })
  return drivers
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
    
    // Broadcast active drivers count to all clients
    io.emit('active-drivers-count', activeDrivers.size)
  })

  // Driver updates location
  socket.on('driver-location-update', (data) => {
    console.log('📍 Driver location update:', data)
    
    // Update driver's location in active drivers
    const dId = data.driverId || socket.driverId
    if (dId) {
      const driverData = activeDrivers.get(dId)
      if (driverData) {
        driverData.driver.current_lat = data.lat
        driverData.driver.current_lng = data.lng
        activeDrivers.set(dId, driverData)
      }
    }
    
    // Send location to rider if ride is active
    if (data.riderId && data.rideId) {
      const riderSocket = activeRiders.get(data.riderId)
      if (riderSocket) {
        console.log('📍 Sending driver location to rider:', riderSocket)
        io.to(riderSocket).emit('driver-location', {
          rideId: data.rideId,
          location: { lat: data.lat, lng: data.lng }
        })
      }
    }
  })

  // Rider connects
  socket.on('rider-connect', (riderId) => {
    console.log('🏃 Rider connected:', riderId, 'Socket ID:', socket.id)
    console.log('🏃 Previous active riders:', Array.from(activeRiders.keys()))
    
    // Remove old socket if exists
    if (activeRiders.has(riderId)) {
      console.log('🔄 Updating existing rider socket')
    }
    
    activeRiders.set(riderId, socket.id)
    socket.riderId = riderId
    console.log('🏃 Updated active riders:', Array.from(activeRiders.keys()))
    
    // Send current active drivers count to the new rider
    socket.emit('active-drivers-count', activeDrivers.size)
  })

  // User requests a ride
  socket.on('request-ride', (ride) => {
    console.log('Ride requested:', ride.id)
    console.log('Active drivers count:', activeDrivers.size)
    console.log('Active riders count:', activeRiders.size)
    console.log('Rider ID:', ride.rider_id)
    
    // Store the ride request
    pendingRides.set(ride.id, ride)
    
    // Find nearby drivers with matching class
    let nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng, 500, ride.ride_class)
    console.log('Nearby drivers found (class-filtered):', nearbyDrivers.length)
    
    // FALLBACK: If no class-matched drivers, send to ALL online drivers
    if (nearbyDrivers.length === 0) {
      console.log('No class-matched drivers, trying ALL online drivers...')
      nearbyDrivers = getAllOnlineDrivers()
      console.log('All online drivers:', nearbyDrivers.length)
    }
    
    if (nearbyDrivers.length === 0) {
      console.log('No online drivers available at all')
      // No drivers available - send no-drivers message
      const riderSocket = activeRiders.get(ride.rider_id)
      if (riderSocket) {
        io.to(riderSocket).emit('no-drivers-available', { rideId: ride.id })
        console.log('Sent no-drivers-available to rider')
      } else {
        // Also try broadcasting to the requesting socket directly
        socket.emit('no-drivers-available', { rideId: ride.id })
        console.log('Rider socket not found for ID:', ride.rider_id, '- sent to requesting socket')
      }
      return
    }

    console.log('Sending ride request to drivers:', nearbyDrivers.map(d => d.driver.id))
    // Send ride request to nearby drivers
    nearbyDrivers.forEach(({ socketId, driver }) => {
      console.log('Sending to driver socket:', socketId, 'Driver ID:', driver.id)
      io.to(socketId).emit('ride-request', ride)
    })

    // Notify rider that drivers are receiving their request
    const riderSocket = activeRiders.get(ride.rider_id)
    if (riderSocket) {
      console.log('Notifying rider that drivers are viewing their request')
      io.to(riderSocket).emit('drivers-viewing', { rideId: ride.id, driverCount: nearbyDrivers.length })
    }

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
    console.log('🚗 Getting driver data for driverId:', data.driverId)
    console.log('🚗 Active drivers:', Array.from(activeDrivers.keys()))
    const driverData = activeDrivers.get(data.driverId)
    console.log('🚗 Driver data found:', driverData ? 'YES' : 'NO')
    if (driverData) {
      console.log('🚗 Driver info:', driverData.driver)
      ride.driver = driverData.driver
    } else {
      console.log('❌ No driver data found for driver:', data.driverId)
    }

    // Remove from pending rides
    pendingRides.delete(data.rideId)

    // Notify rider
    console.log('🏃 Looking for rider socket for rider_id:', ride.rider_id)
    console.log('🏃 Active riders:', Array.from(activeRiders.keys()))
    const riderSocket = activeRiders.get(ride.rider_id)
    if (riderSocket) {
      console.log('🏃 Sending ride-accepted to rider socket:', riderSocket)
      io.to(riderSocket).emit('ride-accepted', ride)
      console.log('✅ ride-accepted sent to rider')
    } else {
      console.log('❌ Rider socket not found for rider_id:', ride.rider_id)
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
    
    // Broadcast active drivers count to all clients
    io.emit('active-drivers-count', activeDrivers.size)
  })

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('❌ Disconnected from socket server')
    console.log('Client disconnected:', socket.id)
    
    if (socket.driverId) {
      activeDrivers.delete(socket.driverId)
      // Broadcast active drivers count to all clients
      io.emit('active-drivers-count', activeDrivers.size)
    }
    
    if (socket.riderId) {
      activeRiders.delete(socket.riderId)
    }
  })
})

// Handle HTTP requests
server.on('request', (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    res.writeHead(200)
    res.end()
    return
  }

  if (req.method === 'POST' && req.url === '/request-ride') {
    let body = ''
    req.on('data', chunk => {
      body += chunk.toString()
    })
    
    req.on('end', () => {
      try {
        const ride = JSON.parse(body)
        console.log('🚗 Received ride request via HTTP:', ride)
        
        // Store the ride request
        pendingRides.set(ride.id, ride)
        
        // Find nearby drivers with matching class
        let nearbyDrivers = findNearbyDrivers(ride.pickup_lat, ride.pickup_lng, 500, ride.ride_class)
        console.log('🚗 Nearby drivers found (class-filtered):', nearbyDrivers.length)
        
        // FALLBACK: If no class-matched drivers, send to ALL online drivers
        if (nearbyDrivers.length === 0) {
          console.log('🚗 No class-matched drivers, trying ALL online drivers...')
          nearbyDrivers = getAllOnlineDrivers()
          console.log('🚗 All online drivers:', nearbyDrivers.length)
        }
        
        if (nearbyDrivers.length === 0) {
          console.log('❌ No online drivers available at all')
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ success: false, error: 'No drivers available' }))
          return
        }

        console.log('🚗 Sending ride request to drivers:', nearbyDrivers.map(d => d.driver.id))
        // Send ride request to nearby drivers
        nearbyDrivers.forEach(({ socketId, driver }) => {
          console.log('🚗 Sending to driver socket:', socketId, 'Driver ID:', driver.id)
          io.to(socketId).emit('ride-request', ride)
        })

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true, driversNotified: nearbyDrivers.length }))
        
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
      } catch (error) {
        console.error('❌ Error processing ride request:', error)
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid request' }))
      }
    })
  } else if (req.method === 'POST' && req.url === '/notify-status-update') {
    let body = ''
    req.on('data', chunk => {
      body += chunk.toString()
    })
    req.on('end', () => {
      try {
        const { rideId, status, riderId } = JSON.parse(body)
        console.log('🔄 Status update notification received:', { rideId, status, riderId })
        console.log('🔄 Active riders:', Array.from(activeRiders.keys()))
        
        const riderSocket = activeRiders.get(riderId)
        console.log('🔄 Looking for rider socket for riderId:', riderId, 'Found:', riderSocket)
        
        if (riderSocket) {
          console.log('🔄 Sending status update to rider socket:', riderSocket)
          
          // Find the ride in pending rides or create a basic ride object
          let rideData = pendingRides.get(rideId)
          if (!rideData) {
            // Create basic ride data for status update
            rideData = { id: rideId, status, rider_id: riderId }
            console.log('🔄 Created new ride data for status update')
          } else {
            rideData.status = status
            console.log('🔄 Updated existing ride data status to:', status)
          }
          
          console.log('🔄 Emitting ride-status-update with data:', { status, rideId, riderId })
          io.to(riderSocket).emit('ride-status-update', { status, ride: rideData })
          console.log('✅ Status update sent with ride data:', { status, rideId })
        } else {
          console.log('❌ No rider socket found for riderId:', riderId)
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: true }))
      } catch (err) {
        console.log('❌ Error parsing status update:', err)
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid request' }))
      }
    })
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Endpoint not found' }))
  }
})

const PORT = 3002
server.listen(PORT, () => {
  console.log(`🚀 WebSocket server running on port ${PORT}`)
  console.log(`📍 Connect to: http://localhost:${PORT}`)
})