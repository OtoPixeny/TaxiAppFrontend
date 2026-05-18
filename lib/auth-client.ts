import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

export async function getCurrentUser() {
  // Check mock user from localStorage first to prevent network timeout delays
  if (typeof window !== 'undefined') {
    const mockUserStr = localStorage.getItem('mockUser')
    if (mockUserStr) {
      try {
        const mockUser = JSON.parse(mockUserStr)
        if (mockUser) return mockUser
      } catch (e) {}
    }
  }

  // First try to get real user from Supabase
  try {
    const supabase = createClient()
    
    const {
      data: { user },
    } = await supabase.auth.getUser()
    
    if (user) return user
  } catch (error) {
    console.log('Supabase auth failed, trying mock user')
  }
  
  return null
}

export async function getProfile(userId: string) {
  // Try mock profile from localStorage first
  if (typeof window !== 'undefined') {
    const mockUserStr = localStorage.getItem('mockUser')
    if (mockUserStr) {
      try {
        const mockUser = JSON.parse(mockUserStr)
        if (mockUser && mockUser.id === userId) {
          return {
            id: mockUser.id,
            full_name: mockUser.full_name || 'user',
            phone: mockUser.phone || '',
            email: mockUser.email || '',
            avatar_url: null,
            created_at: new Date().toISOString()
          }
        }
      } catch (e) {}
    }
  }

  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  } catch (error) {
    console.log('Supabase profile fetch failed, trying mock profile')
  }
  
  return null
}

export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single()

    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error('Error updating profile:', error)
    return { success: false, error: 'Failed to update profile' }
  }
}

export async function logout() {
  // Clear Supabase session
  try {
    const supabase = createClient()
    await supabase.auth.signOut()
  } catch (error) {
    console.log('Supabase logout failed')
  }
  
  // Clear mock user from localStorage
  if (typeof window !== 'undefined') {
    localStorage.removeItem('mockUser')
  }
}
