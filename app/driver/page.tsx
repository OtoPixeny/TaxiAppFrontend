import { getDriverProfile, getDriverActiveRide, getPendingRides } from '@/lib/actions/driver'
import { getProfile } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { DriverDashboard } from '@/components/driver-dashboard'

export default async function DriverPage() {
  const profile = await getProfile()
  
  if (!profile) {
    redirect('/auth/login')
  }

  if (profile.role !== 'driver') {
    redirect('/driver/register')
  }

  const [driverProfile, activeRide, pendingRides] = await Promise.all([
    getDriverProfile(),
    getDriverActiveRide(),
    getPendingRides(),
  ])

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
