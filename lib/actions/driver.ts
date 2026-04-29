'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Ride } from '@/lib/types'

export async function getDriverProfile() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data: driver } = await supabase
    .from('drivers')
    .select('*, profile:profiles(*)')
    .eq('user_id', user.id)
    .single()

  return driver
}

export async function updateDriverAvailability(isAvailable: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  const { error } = await supabase
    .from('drivers')
    .update({ is_available: isAvailable })
    .eq('user_id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/driver')
  return { success: true }
}

export async function updateDriverLocation(lat: number, lng: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  const { error } = await supabase
    .from('drivers')
    .update({ current_lat: lat, current_lng: lng })
    .eq('user_id', user.id)

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export async function getPendingRides(): Promise<Ride[]> {
  const supabase = await createClient()
  
  const { data: rides } = await supabase
    .from('rides')
    .select(`
      *,
      rider:profiles!rider_id(*)
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(10)

  return (rides || []) as Ride[]
}

export async function getDriverActiveRide(): Promise<Ride | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  // First get driver id
  const { data: driver } = await supabase
    .from('drivers')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!driver) return null

  const { data: ride } = await supabase
    .from('rides')
    .select(`
      *,
      rider:profiles!rider_id(*)
    `)
    .eq('driver_id', driver.id)
    .in('status', ['accepted', 'arriving', 'in_progress'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return ride as Ride | null
}

export async function acceptRide(rideId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  // Get driver id
  const { data: driver } = await supabase
    .from('drivers')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!driver) {
    return { error: 'Driver profile not found' }
  }

  const { error } = await supabase
    .from('rides')
    .update({ 
      driver_id: driver.id, 
      status: 'accepted',
      accepted_at: new Date().toISOString()
    })
    .eq('id', rideId)
    .eq('status', 'pending')

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/driver')
  return { success: true }
}

export async function updateRideStatus(rideId: string, status: Ride['status']) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  const updateData: Record<string, string> = { status }
  
  if (status === 'in_progress') {
    updateData.started_at = new Date().toISOString()
  } else if (status === 'completed') {
    updateData.completed_at = new Date().toISOString()
  }

  const { error, data } = await supabase
    .from('rides')
    .update(updateData)
    .eq('id', rideId)
    .select('rider_id')
    .single()

  if (error) {
    return { error: error.message }
  }

  // Notify rider via socket
  try {
    const response = await fetch('http://localhost:3002/notify-status-update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        rideId,
        status,
        riderId: data.rider_id
      })
    })
  } catch (err) {
    console.log('Socket notification failed:', err)
  }

  revalidatePath('/driver')
  return { success: true }
}

export async function getDriverRideHistory(): Promise<Ride[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return []

  // Get driver id
  const { data: driver } = await supabase
    .from('drivers')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!driver) return []

  const { data: rides } = await supabase
    .from('rides')
    .select(`
      *,
      rider:profiles!rider_id(*)
    `)
    .eq('driver_id', driver.id)
    .in('status', ['completed', 'cancelled'])
    .order('created_at', { ascending: false })
    .limit(50)

  return (rides || []) as Ride[]
}

export async function registerAsDriver(data: {
  car_model: string
  car_color: string
  car_plate: string
  license_number: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please authenticate' }
  }

  // Update profile role
  await supabase
    .from('profiles')
    .update({ role: 'driver' })
    .eq('id', user.id)

  // Create driver record
  const { error } = await supabase
    .from('drivers')
    .insert({
      user_id: user.id,
      ...data,
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/driver')
  return { success: true }
}
