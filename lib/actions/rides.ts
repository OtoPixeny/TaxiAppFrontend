'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Ride } from '@/lib/types'

export async function createRide(data: {
  pickup_address: string
  pickup_lat: number
  pickup_lng: number
  dropoff_address: string
  dropoff_lat: number
  dropoff_lng: number
  estimated_price: number
  distance_km: number
  duration_minutes: number
  payment_method: 'cash' | 'card'
}) {
  console.log('🚗 Creating ride with data:', data)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    console.log('❌ No user authenticated')
    return { error: 'Please authenticate' }
  }
  
  console.log('✅ User authenticated:', user.id)

  const { data: ride, error } = await supabase
    .from('rides')
    .insert({
      rider_id: user.id,
      status: 'pending',
      ...data,
    })
    .select(`
      *,
      rider:profiles(id, full_name, phone)
    `)
    .single()

  if (error) {
    console.log('❌ Database error:', error.message)
    return { error: error.message }
  }

  console.log('✅ Ride created in database:', ride.id)

  // Emit socket event to find drivers
  try {
    console.log('📡 Sending ride request to socket server...')
    const response = await fetch('http://localhost:3002/request-ride', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(ride),
    })
    
    if (response.ok) {
      console.log('✅ Ride request sent to socket server')
    } else {
      console.log('❌ Socket server responded with error:', response.status)
    }
  } catch (err) {
    console.log('❌ Socket notification failed:', err)
  }

  revalidatePath('/')
  return { ride }
}

export async function getRides(): Promise<Ride[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  const { data: rides } = await supabase
    .from('rides')
    .select(`
      *,
      driver:drivers(
        *,
        profile:profiles(*)
      )
    `)
    .eq('rider_id', user.id)
    .order('created_at', { ascending: false })

  return (rides || []) as Ride[]
}

export async function getActiveRide(): Promise<Ride | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data: ride } = await supabase
    .from('rides')
    .select(`
      *,
      driver:drivers(
        *,
        profile:profiles(*)
      )
    `)
    .eq('rider_id', user.id)
    .in('status', ['pending', 'accepted', 'arriving', 'in_progress'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return ride as Ride | null
}

export async function cancelRide(rideId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  const { error } = await supabase
    .from('rides')
    .update({ status: 'cancelled' })
    .eq('id', rideId)
    .eq('rider_id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/')
  return { success: true }
}

export async function rateRide(rideId: string, rating: number, comment?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  // Get ride to find driver
  const { data: ride } = await supabase
    .from('rides')
    .select('driver_id, driver:drivers(user_id)')
    .eq('id', rideId)
    .single()

  if (!ride?.driver) {
    return { error: 'Driver not found' }
  }

  const driverUserId = (ride.driver as { user_id: string }).user_id

  const { error } = await supabase
    .from('ride_ratings')
    .insert({
      ride_id: rideId,
      from_user_id: user.id,
      to_user_id: driverUserId,
      rating,
      comment,
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/history')
  return { success: true }
}
