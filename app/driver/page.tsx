import { getDriverProfile, getDriverActiveRide, getPendingRides } from '@/lib/actions/driver'
import { getProfile } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { DriverDashboard } from '@/components/driver-dashboard'
import type { Ride, Driver } from '@/lib/types'

export default async function DriverPage() {
  const profile = await getProfile()
  
  if (!profile) {
    redirect('/auth/login')
  }

  let driverProfile: Driver | null = null
  let activeRide: Ride | null = null
  let pendingRides: Ride[] = []

  try {
    // Try to get real data first
    const [driver, ride, rides] = await Promise.all([
      getDriverProfile(),
      getDriverActiveRide(),
      getPendingRides()
    ])
    
    driverProfile = driver
    activeRide = ride
    pendingRides = rides
  } catch (error) {
    console.log('Supabase not configured, using mock data for driver page')
    // Fallback to mock data
    const { mockDriverProfile } = await import('@/lib/mock-data')
    driverProfile = mockDriverProfile
  }

  if (!driverProfile) {
    redirect('/driver/register')
  }

  return (
    <DriverDashboard
      driver={driverProfile}
      activeRide={activeRide}
      pendingRides={pendingRides}
    />
  )
}
