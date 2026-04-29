import { HomeClient } from '@/components/home-client'
import { getActiveRide } from '@/lib/actions/rides'
import { getProfile } from '@/lib/actions/auth'

export default async function HomePage() {
  const [activeRide, profile] = await Promise.all([
    getActiveRide(),
    getProfile(),
  ])

  return <HomeClient activeRide={activeRide} profile={profile} />
}
