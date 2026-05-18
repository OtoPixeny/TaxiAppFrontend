// Mock client-side implementations for static export
export async function getProfile(userId: string) {
  console.log('Mock getProfile called for:', userId)
  return null
}
