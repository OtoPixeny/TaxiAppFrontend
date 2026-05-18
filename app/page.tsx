'use client'

import { HomeClient } from '@/components/home-client'
import { getActiveRide } from '@/lib/actions/rides'
import { getProfile } from '@/lib/actions/auth'
import { getCurrentUser } from '@/lib/auth'
import { useEffect, useState } from 'react'

export default function HomePage() {
  const [activeRide, setActiveRide] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      const user = await getCurrentUser()
      
      const [ride, prof] = await Promise.all([
        getActiveRide(user?.id || ''),
        getProfile(user?.id || ''),
      ])
      
      setActiveRide(ride)
      setProfile(prof)
      setLoading(false)
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return <HomeClient activeRide={activeRide} profile={profile} />
}
