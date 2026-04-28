'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Ride } from '@/lib/types'

export async function getDriverProfile() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return null

    const { data: driver } = await supabase
      .from('drivers')
      .select('*, profile:profiles(*)')
      .eq('user_id', user.id)
      .single()

    return driver
  } catch (error) {
    console.log('Supabase not configured, using mock driver data')
    const { mockDriverProfile, mockDriverProfileData } = await import('@/lib/mock-data')
    // Return driver with profile data
    return {
      ...mockDriverProfile,
      profile: mockDriverProfileData
    }
  }
}

export async function updateDriverAvailability(isAvailable: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please log in' }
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
    return { error: 'Please log in' }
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
  try {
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
  } catch (error) {
    console.log('Supabase not configured, no pending rides available')
    // Return empty array when Supabase is not configured
    // In a real app, you might want to return mock rides here
    return []
  }
}

export async function getDriverActiveRide(): Promise<Ride | null> {
  try {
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
  } catch (error) {
    console.log('Supabase not configured, no active ride available')
    return null
  }
}

export async function acceptRide(rideId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please log in' }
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

  // Update ride status and assign driver
  const { error: rideError } = await supabase
    .from('rides')
    .update({ 
      driver_id: driver.id, 
      status: 'accepted',
      accepted_at: new Date().toISOString()
    })
    .eq('id', rideId)
    .eq('status', 'pending')

  if (rideError) {
    return { error: rideError.message }
  }

  // Update driver availability to false (they're now busy)
  const { error: driverError } = await supabase
    .from('drivers')
    .update({ is_available: false })
    .eq('id', driver.id)

  if (driverError) {
    console.error('Error updating driver availability:', driverError)
  }

  revalidatePath('/driver')
  return { success: true }
}

export async function updateRideStatus(rideId: string, status: Ride['status']) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Please log in' }
  }

  const updateData: Record<string, string> = { status }
  
  if (status === 'in_progress') {
    updateData.started_at = new Date().toISOString()
  } else if (status === 'completed') {
    updateData.completed_at = new Date().toISOString()
  }

  const { error: rideError } = await supabase
    .from('rides')
    .update(updateData)
    .eq('id', rideId)

  if (rideError) {
    return { error: rideError.message }
  }

  // If ride is completed or cancelled, set driver back to available
  if (status === 'completed' || status === 'cancelled') {
    // Get driver id from the ride
    const { data: ride } = await supabase
      .from('rides')
      .select('driver_id')
      .eq('id', rideId)
      .single()

    if (ride?.driver_id) {
      const { error: driverError } = await supabase
        .from('drivers')
        .update({ is_available: true })
        .eq('id', ride.driver_id)

      if (driverError) {
        console.error('Error updating driver availability:', driverError)
      }
    }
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
    return { error: 'Please log in' }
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
