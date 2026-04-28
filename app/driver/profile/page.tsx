'use client'

import { useState, useEffect } from 'react'
import { User, Car, Phone, MapPin, Star, Clock, DollarSign, ToggleLeft, ToggleRight, Navigation } from 'lucide-react'
import { driverManager, type DriverWithStatus } from '@/lib/driver-manager'

export default function DriverProfilePage() {
  const [driver, setDriver] = useState<DriverWithStatus | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [earnings, setEarnings] = useState({
    today: 0,
    week: 0,
    month: 0
  })

  useEffect(() => {
    // Simulation - Load driver data
    const mockDriver: DriverWithStatus = {
      id: 'driver_current',
      user_id: 'user_current',
      car_model: 'Toyota Camry',
      car_color: 'White',
      car_plate: 'TD12345',
      license_number: 'DL123456',
      is_available: true,
      current_lat: 41.7151,
      current_lng: 44.8271,
      rating: 4.8,
      total_rides: 342,
      created_at: new Date().toISOString(),
      isOnline: false,
      name: 'Giorgi Meladze',
      car: 'Toyota Camry - White',
      phone: '+995555123456',
      status: 'offline',
      lastSeen: new Date()
    }

    setDriver(mockDriver)
    setIsOnline(mockDriver.isOnline)
    
    // Earnings simulation
    setEarnings({
      today: 125.50,
      week: 850.00,
      month: 3200.00
    })

    setIsLoading(false)
  }, [])

  const handleToggleStatus = async () => {
    if (!driver) return

    const newStatus = !isOnline ? 'online' : 'offline'
    
    try {
      // API call
      const response = await fetch(`/api/drivers/${driver.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          is_available: !isOnline
        })
      })

      if (response.ok) {
        driverManager.updateDriverStatus(driver.id, newStatus)
        setIsOnline(!isOnline)
        setDriver(prev => prev ? { ...prev, status: newStatus, isOnline: !isOnline } : null)
      }
    } catch (error) {
      console.error('Error updating driver status:', error)
      alert('Error changing status')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Driver information not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Driver Profile</h1>
            <button
              onClick={handleToggleStatus}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                isOnline 
                  ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {isOnline ? (
                <>
                  <ToggleRight className="w-5 h-5" />
                  Online
                </>
              ) : (
                <>
                  <ToggleLeft className="w-5 h-5" />
                  Offline
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Driver Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-10 h-10 text-blue-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">{driver.name}</h2>
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  {driver.rating}
                </span>
                <span>{driver.total_rides} rides</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  driver.status === 'online' ? 'bg-green-100 text-green-700' :
                  driver.status === 'busy' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {driver.status === 'online' ? 'Online' :
                   driver.status === 'busy' ? 'Busy' :
                   'Offline'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p className="font-medium">{driver.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Car className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Car</p>
                <p className="font-medium">{driver.car}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Location</p>
                <p className="font-medium">
                  {driver.current_lat && driver.current_lng ? 
                    '41.7151, 44.8271 (Tbilisi)' : 
                    'Unavailable'
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Navigation className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">License Plate</p>
                <p className="font-medium">{driver.car_plate}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Earnings */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-green-600" />
            Earnings
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Today</p>
              <p className="text-2xl font-bold text-gray-900">₾{earnings.today.toFixed(2)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">This Week</p>
              <p className="text-2xl font-bold text-gray-900">₾{earnings.week.toFixed(2)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">This Month</p>
              <p className="text-2xl font-bold text-gray-900">₾{earnings.month.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Statistics
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{driver.total_rides}</p>
              <p className="text-sm text-gray-600">Total Rides</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{driver.rating}</p>
              <p className="text-sm text-gray-600">Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">4.2</p>
              <p className="text-sm text-gray-600">Avg Distance (km)</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">12</p>
              <p className="text-sm text-gray-600">Avg Time (min)</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <MapPin className="w-5 h-5" />
              Update Location
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
              <Clock className="w-5 h-5" />
              Ride History
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
