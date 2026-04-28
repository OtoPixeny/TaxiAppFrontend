import { getProfile, signOut } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { BottomNav } from '@/components/bottom-nav'
import { 
  User, 
  Car, 
  CreditCard, 
  MapPin, 
  HelpCircle, 
  Settings, 
  LogOut,
  ChevronRight,
  Star
} from 'lucide-react'

export default async function ProfilePage() {
  const profile = await getProfile()
  
  if (!profile) {
    redirect('/auth/login')
  }

  const menuItems = [
    { icon: User, label: 'Personal Information', href: '/profile/edit' },
    { icon: MapPin, label: 'Saved Places', href: '/profile/places' },
    { icon: CreditCard, label: 'Payment Methods', href: '/profile/payment' },
    { icon: Star, label: 'Ratings', href: '/profile/ratings' },
    { icon: HelpCircle, label: 'Help', href: '/help' },
    { icon: Settings, label: 'Settings', href: '/settings' },
  ]

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-primary px-4 pt-12 pb-8 safe-top">
        <div className="flex items-center gap-4">
          <div className="mt-5 w-20 h-20 bg-card rounded-full flex items-center justify-center text-3xl font-bold text-primary">
            {profile.full_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-primary-foreground">
              {profile.full_name || 'User'}
            </h1>
            <p className="text-primary-foreground/80">{profile.phone}</p>
          </div>
        </div>
      </div>

      {/* Driver Mode Banner */}
      {profile.role === 'rider' && (
        <div className="p-4">
          <Link
            href="/driver/register"
            className="flex items-center gap-4 bg-card rounded-2xl p-4 shadow-sm"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Car className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Become a Driver</h3>
              <p className="text-sm text-muted-foreground">Earn additional income</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
        </div>
      )}

      {profile.role === 'driver' && (
        <div className="p-4">
          <Link
            href="/driver"
            className="flex items-center gap-4 bg-primary rounded-2xl p-4"
          >
            <div className="w-12 h-12 bg-primary-foreground/20 rounded-xl flex items-center justify-center">
              <Car className="w-6 h-6 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-primary-foreground">Driver Mode</h3>
              <p className="text-sm text-primary-foreground/80">Start accepting orders</p>
            </div>
            <ChevronRight className="w-5 h-5 text-primary-foreground" />
          </Link>
        </div>
      )}

      {/* Menu */}
      <div className="p-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-4 bg-card rounded-xl p-4"
          >
            <item.icon className="w-5 h-5 text-muted-foreground" />
            <span className="flex-1 text-foreground">{item.label}</span>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
        ))}

        {/* Logout */}
        <form action={signOut}>
          <button
            type="submit"
            className="w-full flex items-center gap-4 bg-card rounded-xl p-4 text-destructive"
          >
            <LogOut className="w-5 h-5" />
            <span className="flex-1 text-left">Logout</span>
          </button>
        </form>
      </div>

      <BottomNav />
    </div>
  )
}
