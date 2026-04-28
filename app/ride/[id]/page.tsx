import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { RideTracker } from '@/components/ride-tracker'

interface RidePageProps {
  params: Promise<{ id: string }>
}

export default async function RidePage({ params }: RidePageProps) {
  const { id } = await params
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  const { data: ride } = await supabase
    .from('rides')
    .select(`
      *,
      driver:drivers(
        *,
        profile:profiles(*)
      )
    `)
    .eq('id', id)
    .eq('rider_id', user.id)
    .single()

  if (!ride) {
    redirect('/')
  }

  // If ride is completed or cancelled, redirect to history
  if (ride.status === 'completed' || ride.status === 'cancelled') {
    redirect('/history')
  }

  return <RideTracker ride={ride} />
}
