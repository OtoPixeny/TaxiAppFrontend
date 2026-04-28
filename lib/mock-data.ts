import type { Profile, Ride, Driver } from './types'

export const mockProfile: Profile | null = {
  id: 'mock-user-id',
  full_name: 'User',
  phone: '+995555123456',
  avatar_url: null,
  role: 'rider',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

export const mockDriverProfileData: Profile | null = {
  id: 'mock-driver-user-id',
  full_name: 'Driver',
  phone: '+995555654321',
  avatar_url: null,
  role: 'driver',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

export const mockDriverProfile: Driver | null = {
  id: 'mock-driver-id',
  user_id: 'mock-driver-user-id', // იგივე user_id როგორც mockDriverProfileData-ს
  car_model: 'Mercedes-Benz',
  car_color: 'Black',
  car_plate: 'AA12345',
  license_number: '123456789',
  is_available: true,
  current_lat: 41.6497, // ბათუმის ცენტრის მახლობლად
  current_lng: 41.6421, // ბათუმის ცენტრის მახლობლად
  rating: 4.8,
  total_rides: 156,
  created_at: new Date().toISOString(),
}

export const mockActiveRide: Ride | null = null

export function useMockData() {
  return {
    profile: mockProfile,
    driverProfile: mockDriverProfile,
    activeRide: mockActiveRide,
  }
}
