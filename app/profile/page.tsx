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
    { icon: User, label: 'Personal Information', href: '/profile/edit', color: 'text-blue-600' },
    { icon: MapPin, label: 'Saved Addresses', href: '/profile/places', color: 'text-green-600' },
    { icon: CreditCard, label: 'Payment Methods', href: '/profile/payment', color: 'text-purple-600' },
    { icon: Star, label: 'Ratings', href: '/profile/ratings', color: 'text-yellow-600' },
    { icon: HelpCircle, label: 'Help', href: '/help', color: 'text-indigo-600' },
    { icon: Settings, label: 'Settings', href: '/settings', color: 'text-gray-600' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 pb-24">
      {/* Header with gradient background */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-primary/80"></div>
        <div 
          className="absolute inset-0 opacity-30" 
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}
        ></div>
        
        <div className=" relative px-6 pt-16 pb-12 safe-top">
          <div className="text-center">
            {/* Profile Avatar with elegant shadow */}
            <div className="relative inline-block mb-4">
              <img src='https://i.imgur.com/EM5LKTx.jpeg' className="mt-10 w-24 h-24 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-4xl font-bold text-white shadow-2xl border-4 border-white/30">
                
              </img>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-full border-4 border-white shadow-lg"></div>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-white drop-shadow-sm">
                {profile.full_name || 'User'}
              </h1>
              <p className="text-white/80 text-sm">{profile.phone}</p>
              <div className="inline-flex items-center px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs text-white/90">
                {profile.role === 'driver' ? 'Driver' : 'Rider'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Driver Mode Banner - Enhanced Design */}
      {profile.role === 'rider' && (
        <div className="px-6 -mt-6">
          <Link
            href="/driver/register"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-purple-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="mt-10 relative flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Car className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-foreground text-lg">Become a Driver</h3>
                <p className="text-sm text-muted-foreground">Earn money on your schedule</p>
              </div>
              <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:translate-x-1 transition-transform duration-300" />
            </div>
          </Link>
        </div>
      )}

      {profile.role === 'driver' && (
        <div className="px-6 mt-4">
          <Link
            href="/driver"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-green-50 to-emerald-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Car className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-foreground text-lg">Driver Dashboard</h3>
                  <div className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                    Active
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Manage your rides and earnings</p>
              </div>
              <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:translate-x-1 transition-transform duration-300" />
            </div>
          </Link>
        </div>
      )}

      {/* Menu Items - Enhanced Design */}
      <div className="px-6 mt-8">
        <div className="bg-white/60 backdrop-blur-sm rounded-2xl shadow-sm border border-border/50 overflow-hidden">
          <div className="p-4 border-b border-border/30">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Account</h2>
          </div>
          
          <div className="divide-y divide-border/30">
            {menuItems.slice(0, 3).map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors duration-200"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-muted/50 group-hover:bg-muted transition-colors duration-200`}>
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <span className="flex-1 text-foreground font-medium">{item.label}</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white/60 backdrop-blur-sm rounded-2xl shadow-sm border border-border/50 overflow-hidden mt-4">
          <div className="p-4 border-b border-border/30">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Support</h2>
          </div>
          
          <div className="divide-y divide-border/30">
            {menuItems.slice(3).map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors duration-200"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-muted/50 group-hover:bg-muted transition-colors duration-200`}>
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <span className="flex-1 text-foreground font-medium">{item.label}</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            ))}
          </div>
        </div>

        {/* Logout Button - Enhanced Design */}
        <form action={signOut} className="mt-6">
          <button
            type="submit"
            className="group w-full flex items-center gap-4 bg-white/60 backdrop-blur-sm rounded-2xl p-4 border border-border/50 hover:bg-red-50/50 transition-all duration-200"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-red-100 group-hover:bg-red-200 transition-colors duration-200">
              <LogOut className="w-5 h-5 text-red-600" />
            </div>
            <span className="flex-1 text-left font-medium text-red-600">Logout</span>
            <ChevronRight className="w-5 h-5 text-red-600 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" />
          </button>
        </form>
      </div>

      <BottomNav />
    </div>
  )
}
