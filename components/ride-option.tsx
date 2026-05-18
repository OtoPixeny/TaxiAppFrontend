'use client'

import { Car, Zap, Users } from 'lucide-react'

interface RideOptionProps {
  id: string
  name: string
  description: string
  price: number
  duration: number
  selected: boolean
  onSelect: (id: string) => void
}

const icons: Record<string, React.ReactNode> = {
  economy: <Car className="w-8 h-8" />,
  comfort: <Zap className="w-8 h-8" />,
  xl: <Users className="w-8 h-8" />,
}

export function RideOption({
  id,
  name,
  description,
  price,
  duration,
  selected,
  onSelect,
}: RideOptionProps) {
  return (
    <button
      onClick={() => onSelect(id)}
      className={`w-full flex items-center gap-4 px-[10px] py-[5px] rounded-2xl transition-colors min-h-[90px] ${
        selected
          ? 'bg-primary/10 border border-primary'
          : 'bg-secondary border border-transparent hover:border-primary/20'
      }`}
    >
      <div className={`p-3 rounded-xl transition-colors ${selected ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
        {icons[id] || <Car className="w-8 h-8" />}
      </div>
      
      <div className="flex-1 text-left">
        <div className="font-semibold text-foreground">{name}</div>
        <div className="text-sm text-muted-foreground">{description}</div>
      </div>
      
      <div className="text-right">
        <div className="font-bold text-lg text-foreground">{price.toFixed(2)} ₾</div>
        <div className="text-xs text-muted-foreground">per ride</div>
      </div>
    </button>
  )
}
