// Mock client-side implementations for static export
export async function getDriverByUserId(userId: string) {
  console.log('Mock getDriverByUserId called for:', userId)
  return null
}

export async function getPendingRides() {
  console.log('Mock getPendingRides called')
  return []
}

export async function getActiveDriverRide(driverId: string) {
  console.log('Mock getActiveDriverRide called for:', driverId)
  return null
}
