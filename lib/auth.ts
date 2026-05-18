// Mock for static export - client-side only
export async function getCurrentUser() {
  if (typeof window !== 'undefined') {
    const mockUserStr = localStorage.getItem('mockUser')
    if (mockUserStr) {
      try {
        return JSON.parse(mockUserStr)
      } catch (e) {}
    }
  }
  return null
}
