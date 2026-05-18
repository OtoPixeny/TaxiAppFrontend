'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { DriverDashboard } from '@/components/driver-dashboard'
import { getDriverByUserId, getPendingRides, getActiveDriverRide } from '@/lib/actions/driver-client'
import { getCurrentUser } from '@/lib/auth-client'
import type { Driver, Ride } from '@/lib/types'

export default function DriverPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [driver, setDriver] = useState<Driver | null>(null)
  const [activeRide, setActiveRide] = useState<Ride | null>(null)
  const [pendingRides, setPendingRides] = useState<Ride[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await getCurrentUser()
        if (!user) {
          router.push('/')
          return
        }

        // Check if user is registered as driver in localStorage
        if (typeof window !== 'undefined') {
          const driverStr = localStorage.getItem('driverProfile')
          if (!driverStr) {
            setError('თქვენ არ ხართ დარეგისტრირებული როგორც მძღოლი. გთხოვთ ჯერ დარეგისტრირდით პროფილის გვერდზე.')
            setLoading(false)
            return
          }
        }

        // Get driver profile
        const driverData = await getDriverByUserId(user.id)
        if (!driverData) {
          // Try to get from localStorage if server fails
          if (typeof window !== 'undefined') {
            const driverStr = localStorage.getItem('driverProfile')
            if (driverStr) {
              const mockDriver = JSON.parse(driverStr)
              setDriver(mockDriver)
            } else {
              setError('Driver profile not found. Please contact support.')
            }
          } else {
            setError('Driver profile not found. Please contact support.')
          }
          setLoading(false)
          return
        }

        setDriver(driverData)

        // Load rides data
        const [activeRideData, pendingRidesData] = await Promise.all([
          getActiveDriverRide(driverData.id),
          getPendingRides()
        ])

        setActiveRide(activeRideData)
        setPendingRides(pendingRidesData)

      } catch (error) {
        console.error('Error loading driver data:', error)
        setError('Failed to load driver data')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router])

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Driver dashboard loading...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">შეცდომა</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => router.push('/profile')}
            className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium hover:bg-primary/90 transition-colors mb-3"
          >
            პროფილის გვერდზე გადასვლა
          </button>
          <div className="text-sm text-gray-500">
            ან <Link href="/" className="text-primary hover:underline">მთავარ გვერდზე დაბრუნება</Link>
          </div>
        </div>
      </div>
    )
  }

  if (!driver) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🚗</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Driver Profile Required</h2>
          <p className="text-gray-600 mb-6">
            You need a driver profile to access the driver dashboard. Please contact support to set up your driver account.
          </p>
          <button
            onClick={() => router.push('/profile')}
            className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium hover:bg-primary/90 transition-colors"
          >
            Go to Profile
          </button>
        </div>
      </div>
    )
  }

  return (
    <DriverDashboard
      driver={driver}
      activeRide={activeRide}
      pendingRides={pendingRides}
    />
  )
}
