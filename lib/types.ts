export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  avatar_url: string | null
  role: 'rider' | 'driver' | 'admin'
  created_at: string
  updated_at: string
}

export interface Driver {
  id: string
  user_id: string
  full_name?: string
  phone?: string
  email?: string
  car_make?: string
  car_model: string
  car_color: string
  car_plate: string
  license_number: string
  car_class: 'economy' | 'comfort' | 'xl'
  is_available: boolean
  current_lat: number | null
  current_lng: number | null
  rating: number
  total_rides: number
  created_at: string
  profile?: Profile
}

export interface Ride {
  id: string
  rider_id: string
  driver_id: string | null
  status: 'pending' | 'drivers-viewing' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled'
  ride_class: 'economy' | 'comfort' | 'xl'
  pickup_address: string
  pickup_lat: number
  pickup_lng: number
  dropoff_address: string
  dropoff_lat: number
  dropoff_lng: number
  estimated_price: number | null
  final_price: number | null
  distance_km: number | null
  duration_minutes: number | null
  payment_method: 'cash' | 'card'
  created_at: string
  accepted_at: string | null
  started_at: string | null
  completed_at: string | null
  driver?: Driver
  rider?: Profile
}

export interface RideRating {
  id: string
  ride_id: string
  from_user_id: string
  to_user_id: string
  rating: number
  comment: string | null
  created_at: string
}

export interface SavedPlace {
  id: string
  user_id: string
  name: string
  address: string
  lat: number
  lng: number
  icon: string
  created_at: string
}

export interface Location {
  lat: number
  lng: number
  address?: string
}

export interface RideOption {
  id: string
  name: string
  description: string
  price: number
  duration: number
  icon: string
}
