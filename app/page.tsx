import { HomeClient } from '@/components/home-client'
import { getActiveRide } from '@/lib/actions/rides'
import { getProfile } from '@/lib/actions/auth'
import { mockProfile, mockActiveRide } from '@/lib/mock-data'

export default async function HomePage() {
  let activeRide = mockActiveRide
  let profile = mockProfile

  try {
    const [realActiveRide, realProfile] = await Promise.all([
      getActiveRide(),
      getProfile(),
    ])
    activeRide = realActiveRide
    profile = realProfile
  } catch (error) {
    console.log('Supabase not configured, using mock data')
  }

  return <HomeClient activeRide={activeRide} profile={profile} />
}
