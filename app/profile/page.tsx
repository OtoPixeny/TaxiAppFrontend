'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  ArrowLeft, 
  Edit2, 
  Save, 
  X, 
  Settings, 
  CreditCard, 
  Shield, 
  HelpCircle, 
  Star,
  Clock,
  LogOut,
  ChevronRight,
  Camera,
  Car,
  UserCheck
} from 'lucide-react'
import { getProfile, updateProfile, getCurrentUser, logout } from '@/lib/auth-client'
import type { Profile } from '@/lib/types'

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState({
    full_name: '',
    phone: ''
  })
  const [saveLoading, setSaveLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isDriver, setIsDriver] = useState(false)
  const [driverLoading, setDriverLoading] = useState(false)
  const [stats, setStats] = useState({
    rides: 0,
    rating: 0,
    years: 0
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (!currentUser) {
          router.push('/')
          return
        }
        
        setUser(currentUser)
        
        const profileData = await getProfile(currentUser.id)
        setProfile(profileData)
        
        if (profileData) {
          setFormData({
            full_name: profileData.full_name || '',
            phone: profileData.phone || ''
          })
        }
      } catch (error) {
        console.error('Error loading profile:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router])

  const handleSave = async () => {
    setSaveLoading(true)
    setMessage('')
    
    try {
      const result = await updateProfile(user.id, {
        full_name: formData.full_name,
        phone: formData.phone
      })
      
      if (result.success) {
        setMessage('Profile updated successfully!')
        setProfile(result.data)
      } else {
        setMessage('Error: ' + result.error)
      }
    } catch (error) {
      setMessage('Error: Failed to update profile')
    }
    
    setSaveLoading(false)
  }

  const handleEdit = () => {
    setEditing(true)
    setFormData({
      full_name: profile?.full_name || '',
      phone: profile?.phone || ''
    })
  }

  const handleCancel = () => {
    setEditing(false)
    setMessage('')
  }

  const handleRegisterAsDriver = async () => {
    setDriverLoading(true)
    setMessage('')
    
    try {
      // Simulate driver registration
      const mockDriver = {
        id: 'driver-' + user.id,
        user_id: user.id,
        full_name: profile?.full_name || 'Driver',
        phone: profile?.phone || '',
        email: user.email,
        car_make: 'Toyota',
        car_model: 'Camry',
        car_year: 2020,
        car_color: 'White',
        car_plate: 'AA12345',
        rating: 5.0,
        is_online: false,
        created_at: new Date().toISOString()
      }
      
      // Save driver data to localStorage
      localStorage.setItem('driverProfile', JSON.stringify(mockDriver))
      setIsDriver(true)
      setMessage('Successfully registered as a driver!')
    } catch (error) {
      setMessage('Error: Registration failed')
    }
    
    setDriverLoading(false)
  }

  useEffect(() => {
    // Check if user is already registered as driver
    const driverStr = localStorage.getItem('driverProfile')
    if (driverStr) {
      setIsDriver(true)
    }

    // Calculate stats
    const calculateStats = () => {
      // Get user registration date
      const userStr = localStorage.getItem('mockUser')
      const registrationDate = userStr ? new Date(JSON.parse(userStr).id.split('-')[1]) : new Date()
      const currentDate = new Date()
      const yearsDiff = currentDate.getFullYear() - registrationDate.getFullYear()
      
      // Generate realistic stats based on years
      const ridesPerYear = 150 + Math.floor(Math.random() * 200) // 150-350 rides per year
      const totalRides = yearsDiff * ridesPerYear + Math.floor(Math.random() * 100)
      
      // Generate rating (4.5-5.0 for experienced drivers)
      const baseRating = 4.5
      const ratingBonus = Math.min(0.5, yearsDiff * 0.1) // More experience = better rating
      const rating = Math.min(5.0, baseRating + ratingBonus + (Math.random() * 0.1))
      
      setStats({
        rides: totalRides,
        rating: parseFloat(rating.toFixed(1)),
        years: Math.max(1, yearsDiff)
      })
    }

    calculateStats()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border/20 px-4 py-4 safe-top sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <Link href="/" className="w-10 h-10 bg-white hover:bg-gray-50 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <h1 className="text-xl font-bold text-gray-900">Profile</h1>
          
          <button
            onClick={() => setEditing(!editing)}
            className="w-10 h-10 bg-white hover:bg-gray-50 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm"
          >
            {editing ? <X className="w-5 h-5" /> : <Edit2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-6">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="text-center">
            {/* Profile Picture */}
            <div className="relative inline-block mb-4">
              <div className="w-28 h-28 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center mx-auto shadow-lg">
                <User className="w-14 h-14 text-white" />
              </div>
              {editing && (
                <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-md">
                  <Camera className="w-4 h-4 text-white" />
                </button>
              )}
            </div>
            
            {editing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-center font-medium"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-center font-medium"
                />
              </div>
            ) : (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">
                  {profile?.full_name || 'User'}
                </h2>
                <p className="text-gray-600">
                  {profile?.phone || 'Phone number not specified'}
                </p>
              </div>
            )}
          </div>
        </div>
        
        {/* Message */}
        {message && (
          <div className={`mb-4 p-4 rounded-xl text-center ${
            message.includes('successfully') 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message}
          </div>
        )}

        {/* Action Buttons */}
        {editing && (
          <div className="flex space-x-3 mb-6">
            <button
              onClick={handleSave}
              disabled={saveLoading}
              className="flex-1 bg-primary text-primary-foreground py-4 rounded-xl font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg"
            >
              {saveLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Driver Section */}
        {isDriver ? (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
            <div className="divide-y divide-gray-100">
              <Link
                href="/driver"
                className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Car className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-left">
                    <span className="font-medium text-gray-900">Driver Panel</span>
                    <p className="text-sm text-gray-500">Manage your rides</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
            <button
              onClick={handleRegisterAsDriver}
              disabled={driverLoading}
              className="w-full p-6 hover:bg-gray-50 transition-colors flex items-center justify-center space-x-3 disabled:opacity-50"
            >
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-green-600" />
              </div>
              <div className="text-left">
                <span className="font-medium text-gray-900">Register as Driver</span>
                <p className="text-sm text-gray-500">Become a BatumiGo driver</p>
              </div>
              {driverLoading ? (
                <div className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <ChevronRight className="w-5 h-5 text-gray-400" />
              )}
            </button>
          </div>
        )}

        {/* Menu Items */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
          <div className="divide-y divide-gray-100">
            <Link
              href="/history"
              className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <span className="font-medium text-gray-900">Ride History</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </Link>

            <button className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors w-full">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-green-600" />
                </div>
                <span className="font-medium text-gray-900">Payment Methods</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>

            <button className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors w-full">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <Star className="w-5 h-5 text-purple-600" />
                </div>
                <span className="font-medium text-gray-900">Ratings & Reviews</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>

            <button className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors w-full">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <Shield className="w-5 h-5 text-orange-600" />
                </div>
                <span className="font-medium text-gray-900">Safety</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>

            <button className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors w-full">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <HelpCircle className="w-5 h-5 text-gray-600" />
                </div>
                <span className="font-medium text-gray-900">Help</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>

            <button className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors w-full">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <Settings className="w-5 h-5 text-gray-600" />
                </div>
                <span className="font-medium text-gray-900">Settings</span>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Sign Out */}
        <button
          onClick={async () => {
            await logout()
            window.location.href = '/'
          }}
          className="w-full bg-red-50 text-red-600 py-4 rounded-xl font-medium hover:bg-red-100 transition-colors flex items-center justify-center space-x-2"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
