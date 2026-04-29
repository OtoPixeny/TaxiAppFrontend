import { HomeClient } from '@/components/home-client'

export default async function HomePage() {
  // Simple version without database calls for Vercel deployment
  const activeRide = null
  const profile = null

  return <HomeClient activeRide={activeRide} profile={profile} />
}
