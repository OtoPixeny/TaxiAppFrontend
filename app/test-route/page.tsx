'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, MapPin, Navigation, Clock, Car, CheckCircle, AlertCircle } from 'lucide-react'

interface TestRoute {
  id: string
  name: string
  description: string
  distance: string
  estimatedTime: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  status: 'available' | 'testing' | 'maintenance'
  pickupPoints: string[]
  dropoffPoints: string[]
}

export default function TestRoutePage() {
  const router = useRouter()
  const [routes, setRoutes] = useState<TestRoute[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Generate mock test routes
    const generateMockRoutes = () => {
      const mockRoutes: TestRoute[] = [
        {
          id: 'route-1',
          name: 'Batumi City Center Tour',
          description: 'Perfect route for testing the core functionality in Batumi city center',
          distance: '12.5 km',
          estimatedTime: '25 min',
          difficulty: 'Easy',
          status: 'available',
          pickupPoints: ['Batumi Boulevard', 'Europa Hotel', 'Drama Theater'],
          dropoffPoints: ['Batumi Mall', 'Radisson Blu', 'Batumi Port']
        },
        {
          id: 'route-2',
          name: 'Airport Transfer Route',
          description: 'Test route for airport transfers and long-distance rides',
          distance: '8.3 km',
          estimatedTime: '18 min',
          difficulty: 'Easy',
          status: 'available',
          pickupPoints: ['Batumi Airport', 'Airport Terminal 2'],
          dropoffPoints: ['Batumi Center', 'Hilton Batumi', 'Batumi Station']
        },
        {
          id: 'route-3',
          name: 'Coastal Highway Test',
          description: 'Scenic coastal route for testing GPS accuracy and navigation',
          distance: '25.7 km',
          estimatedTime: '45 min',
          difficulty: 'Medium',
          status: 'testing',
          pickupPoints: ['Batumi Boulevard', 'Gonio Beach', 'Kvariati Beach'],
          dropoffPoints: ['Sarpi Border', 'Makhinjauri', 'Batumi Botanical Garden']
        },
        {
          id: 'route-4',
          name: 'Mountain Challenge Route',
          description: 'Advanced testing route with elevation changes and difficult terrain',
          distance: '42.1 km',
          estimatedTime: '75 min',
          difficulty: 'Hard',
          status: 'maintenance',
          pickupPoints: ['Batumi Center', 'Mtirala Park Entrance'],
          dropoffPoints: ['Mtirala Summit', 'Waterfall Point', 'Batumi Center']
        },
        {
          id: 'route-5',
          name: 'Night Navigation Test',
          description: 'Special route for testing night-time navigation and safety features',
          distance: '15.8 km',
          estimatedTime: '30 min',
          difficulty: 'Medium',
          status: 'available',
          pickupPoints: ['Europa Hotel', 'Casino Area', 'Batumi Port'],
          dropoffPoints: ['Radisson Blu', 'Hilton Batumi', '24/7 Pharmacy']
        }
      ]

      return mockRoutes
    }

    setTimeout(() => {
      setRoutes(generateMockRoutes())
      setLoading(false)
    }, 800)
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-700'
      case 'testing':
        return 'bg-yellow-100 text-yellow-700'
      case 'maintenance':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy':
        return 'bg-blue-100 text-blue-700'
      case 'Medium':
        return 'bg-orange-100 text-orange-700'
      case 'Hard':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading test routes...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border/20 px-4 py-4 safe-top sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <Link href="/" className="w-10 h-10 bg-white hover:bg-gray-50 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <h1 className="text-xl font-bold text-gray-900">Test Routes</h1>
          
          <div className="w-10 h-10"></div>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-6">
        {/* Info Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-900 mb-1">Test Routes for Development</h3>
              <p className="text-sm text-blue-700">
                These routes are designed for testing and development purposes. They simulate real-world scenarios to ensure the app works correctly.
              </p>
            </div>
          </div>
        </div>

        {/* Routes List */}
        <div className="space-y-4">
          {routes.map((route) => (
            <div key={route.id} className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4">
                {/* Route Header */}
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold text-gray-900">{route.name}</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(route.status)}`}>
                      {route.status}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(route.difficulty)}`}>
                      {route.difficulty}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-sm text-gray-600 mb-4">{route.description}</p>

                {/* Route Details */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-primary mb-1">
                      <MapPin className="w-4 h-4" />
                      <span className="text-lg font-bold">{route.distance}</span>
                    </div>
                    <div className="text-xs text-gray-600">Distance</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-primary mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-lg font-bold">{route.estimatedTime}</span>
                    </div>
                    <div className="text-xs text-gray-600">Est. Time</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-primary mb-1">
                      <Navigation className="w-4 h-4" />
                      <span className="text-lg font-bold">{route.pickupPoints.length}</span>
                    </div>
                    <div className="text-xs text-gray-600">Pickups</div>
                  </div>
                </div>

                {/* Pickup/Dropoff Points */}
                <div className="space-y-3 mb-4">
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Pickup Points:</p>
                    <div className="space-y-1">
                      {route.pickupPoints.map((point, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm text-gray-700">{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Dropoff Points:</p>
                    <div className="space-y-1">
                      {route.dropoffPoints.map((point, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          <span className="text-sm text-gray-700">{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  <button
                    className={`flex-1 py-3 rounded-xl font-medium transition-colors ${
                      route.status === 'available'
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                    disabled={route.status !== 'available'}
                  >
                    {route.status === 'available' ? 'Start Test Ride' : 'Unavailable'}
                  </button>
                  <button className="px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors">
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 mb-4">
            <Car className="w-4 h-4" />
            <span>5 test routes available for testing</span>
          </div>
          <Link
            href="/test-ride"
            className="inline-flex items-center space-x-2 text-primary hover:underline font-medium"
          >
            <span>Go to Test Ride Simulator</span>
            <ArrowLeft className="w-4 h-4 rotate-180" />
          </Link>
        </div>
      </div>
    </div>
  )
}
