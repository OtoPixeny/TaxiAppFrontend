'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Ride } from '@/lib/types'
import { mockActiveRide } from '@/lib/mock-data'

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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please log in' }
  }

  const { data: ride, error } = await supabase
    .from('rides')
    .insert({
      rider_id: user.id,
      status: 'pending',
      ...data,
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/')
  return { ride }
}

export async function getRides(): Promise<Ride[]> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return []

    const { data: rides, error } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(
          *,
          profile:profiles!user_id(*)
        )
      `)
      .eq('rider_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching rides:', error)
      return []
    }

    return (rides || []) as Ride[]
  } catch (error) {
    console.error('Unexpected error in getRides:', error)
    return []
  }
}

export async function getActiveRide(): Promise<Ride | null> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return mockActiveRide

    const { data: ride } = await supabase
      .from('rides')
      .select(`
        *,
        driver:drivers(
          *,
          profile:profiles!user_id(*)
        )
      `)
      .eq('rider_id', user.id)
      .in('status', ['pending', 'accepted', 'arriving', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    return ride as Ride | null
  } catch (error) {
    console.log('Supabase not configured, using mock active ride')
    return mockActiveRide
  }
}

export async function cancelRide(rideId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please log in' }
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
    return { error: 'Please log in' }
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

  const driverUserId = (ride.driver as any).user_id as string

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
