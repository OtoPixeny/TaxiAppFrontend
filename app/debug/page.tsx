import { getProfile } from '@/lib/actions/auth'
import { getDriverProfile, getDriverActiveRide, getPendingRides } from '@/lib/actions/driver'
import { getActiveRide } from '@/lib/actions/rides'

export default async function DebugPage() {
  const profile = await getProfile()
  const driverProfile = await getDriverProfile()
  const activeRide = await getActiveRide()
  const driverActiveRide = await getDriverActiveRide()
  const pendingRides = await getPendingRides()

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Debug Info</h1>
      
      <div className="space-y-6">
        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-2">User Profile:</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(profile, null, 2)}
          </pre>
        </div>

        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-2">Driver Profile:</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(driverProfile, null, 2)}
          </pre>
        </div>

        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-2">Active Ride (User):</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(activeRide, null, 2)}
          </pre>
        </div>

        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-2">Active Ride (Driver):</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(driverActiveRide, null, 2)}
          </pre>
        </div>

        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="font-bold mb-2">Pending Rides:</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(pendingRides, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  )
}
