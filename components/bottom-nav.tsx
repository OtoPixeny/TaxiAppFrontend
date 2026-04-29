'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Clock, User } from 'lucide-react'

const navItems = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/history', icon: Clock, label: 'History' },
  { href: '/profile', icon: User, label: 'Profile' },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav style={{display:'none'}} className="none bottom-0 left-0 right-0 bg-card border-t border-border safe-bottom z-[1002] h-auto min-h-[80px]">
      <div className="flex items-center justify-around py-auto min-h-[80px] h-full px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 px-6 py-auto rounded-xl transition-colors flex-1 h-full min-h-[60px] ${
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground' 
              }`}
            >
              <item.icon className="w-6 h-6" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
