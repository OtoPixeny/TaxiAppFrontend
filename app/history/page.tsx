'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, MapPin, Star, Calendar, Car, User } from 'lucide-react'

interface Ride {
  id: string
  date: string
  time: string
  pickup: string
  dropoff: string
  driver: string
  driverRating: number
  price: number
  status: 'completed' | 'cancelled' | 'pending'
  duration: string
  distance: string
}

export default function HistoryPage() {
  const router = useRouter()
  const [rides, setRides] = useState<Ride[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Generate mock ride history
    const generateMockRides = () => {
      const mockRides: Ride[] = []
      const pickupLocations = [
        'Batumi Boulevard', 'Batumi Airport', 'Gonio Beach', 'Batumi Center',
        'Batumi Port', 'Makhinjauri', 'Kvariati Beach', 'Sarpi Border'
      ]
      const dropoffLocations = [
        'Batumi Mall', 'Europa Hotel', 'Radisson Blu', 'Hilton Batumi',
        'Batumi Botanical Garden', 'Mtirala Park', 'Gonio Fortress', 'Batumi Station'
      ]
      const driverNames = [
        'Giorgi M.', 'David K.', 'Nino B.', 'Tornike G.', 'Maka L.',
        'Levan T.', 'Ana R.', 'Zurab P.', 'Mariam S.', 'Alex K.'
      ]

      // Generate rides for the last 2 years
      for (let i = 0; i < 50; i++) {
        const daysAgo = Math.floor(Math.random() * 730) // 0-730 days ago
        const rideDate = new Date()
        rideDate.setDate(rideDate.getDate() - daysAgo)
        
        const isCompleted = Math.random() > 0.1 // 90% completed rides
        
        mockRides.push({
          id: `ride-${i + 1}`,
          date: rideDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          time: `${Math.floor(Math.random() * 24).toString().padStart(2, '0')}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
          pickup: pickupLocations[Math.floor(Math.random() * pickupLocations.length)],
          dropoff: dropoffLocations[Math.floor(Math.random() * dropoffLocations.length)],
          driver: driverNames[Math.floor(Math.random() * driverNames.length)],
          driverRating: parseFloat((4.5 + Math.random() * 0.5).toFixed(1)),
          price: Math.floor(Math.random() * 50) + 10, // $10-60
          status: isCompleted ? 'completed' : Math.random() > 0.5 ? 'cancelled' : 'pending',
          duration: `${Math.floor(Math.random() * 30) + 5} min`,
          distance: `${(Math.random() * 20 + 2).toFixed(1)} km`
        })
      }

      // Sort by date (newest first)
      return mockRides.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    }

    setTimeout(() => {
      setRides(generateMockRides())
      setLoading(false)
    }, 1000)
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading ride history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border/20 px-4 py-4 safe-top sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <Link href="/profile" className="w-10 h-10 bg-white hover:bg-gray-50 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <h1 className="text-xl font-bold text-gray-900">Ride History</h1>
          
          <div className="w-10 h-10"></div>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-6">
        {/* Stats Summary */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-primary mb-1">
                {rides.filter(r => r.status === 'completed').length}
              </div>
              <div className="text-xs text-gray-600">Total Rides</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-500 mb-1">
                ${rides.filter(r => r.status === 'completed').reduce((sum, r) => sum + r.price, 0)}
              </div>
              <div className="text-xs text-gray-600">Total Spent</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-500 mb-1">
                {(rides.filter(r => r.status === 'completed').reduce((sum, r) => sum + r.driverRating, 0) / rides.filter(r => r.status === 'completed').length || 0).toFixed(1)}
              </div>
              <div className="text-xs text-gray-600">Avg Rating</div>
            </div>
          </div>
        </div>

        {/* Rides List */}
        <div className="space-y-4">
          {rides.map((ride) => (
            <div key={ride.id} className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4">
                {/* Ride Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">{ride.date}</span>
                    <span className="text-sm text-gray-500">{ride.time}</span>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    ride.status === 'completed' 
                      ? 'bg-green-100 text-green-700' 
                      : ride.status === 'cancelled'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {ride.status.charAt(0).toUpperCase() + ride.status.slice(1)}
                  </span>
                </div>

                {/* Route */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-1.5"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{ride.pickup}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{ride.dropoff}</p>
                    </div>
                  </div>
                </div>

                {/* Ride Details */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-xs text-gray-600">{ride.duration}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="text-xs text-gray-600">{ride.distance}</span>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-primary">${ride.price}</div>
                </div>

                {/* Driver Info (only for completed rides) */}
                {ride.status === 'completed' && (
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-gray-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{ride.driver}</p>
                        <div className="flex items-center space-x-1">
                          <Star className="w-3 h-3 text-yellow-500 fill-current" />
                          <span className="text-xs text-gray-600">{ride.driverRating}</span>
                        </div>
                      </div>
                    </div>
                    <button className="text-sm text-primary hover:underline font-medium">
                      Book Again
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {rides.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No rides yet</h3>
            <p className="text-gray-600 mb-6">Your ride history will appear here once you start taking rides</p>
            <Link
              href="/"
              className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium hover:bg-primary/90 transition-colors"
            >
              Book Your First Ride
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
