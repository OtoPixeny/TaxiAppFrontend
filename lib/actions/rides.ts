// Mock client-side implementations for static export
export async function createRide(data: any) {
  console.log('Mock createRide called with:', data)
  return {
    ride: {
      id: 'mock-ride-' + Date.now(),
      ...data,
      status: 'pending',
      created_at: new Date().toISOString()
    }
  }
}

export async function getActiveRide(userId: string) {
  console.log('Mock getActiveRide called for:', userId)
  return null
}

export async function cancelRide(rideId: string) {
  console.log('Mock cancelRide called for:', rideId)
  return { success: true }
}
