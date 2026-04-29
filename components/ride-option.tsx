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
      className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all min-h-[80px] ${
        selected
          ? 'bg-primary/10 border-2 border-primary'
          : 'bg-secondary border-2 border-transparent'
      }`}
    >
      <div className={`p-3 rounded-xl ${selected ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
        {icons[id] || <Car className="w-8 h-8" />}
      </div>
      
      <div className="flex-1 text-left">
        <div className="font-semibold text-foreground">{name}</div>
        <div className="text-sm text-muted-foreground">{description}</div>
        <div className="text-xs text-muted-foreground mt-1">{duration} წუთი</div>
      </div>
      
      <div className="text-right">
        <div className="font-bold text-lg text-foreground">{price.toFixed(2)} ₾</div>
      </div>
    </button>
  )
}
