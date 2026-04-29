import { getRides } from '@/lib/actions/rides'
import { getProfile } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { BottomNav } from '@/components/bottom-nav'
import { Clock, MapPin, CheckCircle, XCircle } from 'lucide-react'

export default async function HistoryPage() {
  const profile = await getProfile()
  
  if (!profile) {
    redirect('/auth/login')
  }

  const rides = await getRides()

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-4 safe-top sticky top-0 z-10">
        <h1 className="text-xl font-bold text-foreground text-center">Ride History</h1>
      </header>

      <div className="p-4 space-y-4">
        {rides.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-foreground">History is empty</h2>
            <p className="text-muted-foreground mt-2">
              Your rides will appear here
            </p>
          </div>
        ) : (
          rides.map((ride) => (
            <div key={ride.id} className="bg-card rounded-2xl p-4 shadow-sm">
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {ride.status === 'completed' ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : ride.status === 'cancelled' ? (
                    <XCircle className="w-5 h-5 text-destructive" />
                  ) : (
                    <Clock className="w-5 h-5 text-primary" />
                  )}
                  <span className={`text-sm font-medium ${
                    ride.status === 'completed' ? 'text-green-500' :
                    ride.status === 'cancelled' ? 'text-destructive' :
                    'text-primary'
                  }`}>
                    {ride.status === 'completed' ? 'Completed' :
                     ride.status === 'cancelled' ? 'Cancelled' :
                     'In Progress'}
                  </span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {new Date(ride.created_at).toLocaleDateString('ka-GE')}
                </span>
              </div>

              {/* Route */}
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 mt-1.5" />
                  <div className="flex-1">
                    <div className="text-sm text-foreground line-clamp-1">{ride.pickup_address}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5" />
                  <div className="flex-1">
                    <div className="text-sm text-foreground line-clamp-1">{ride.dropoff_address}</div>
                  </div>
                </div>
              </div>

              {/* Price & Distance */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {ride.distance_km?.toFixed(1)} km
                  </div>
                  {ride.duration_minutes && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {ride.duration_minutes} min
                    </div>
                  )}
                </div>
                <div className="font-bold text-foreground">
                  {(ride.final_price || ride.estimated_price)?.toFixed(2)} ₾
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  )
}
