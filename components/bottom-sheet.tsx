'use client'

import { useEffect, useRef, useState } from 'react'

interface BottomSheetProps {
  children: React.ReactNode
  isOpen?: boolean
  snapPoints?: number[]
  defaultSnap?: number
  onClose?: () => void
}

export function BottomSheet({
  children,
  isOpen = true,
  snapPoints = [0.4, 0.7, 0.95],
  defaultSnap = 0,
}: BottomSheetProps) {
  const [currentSnap, setCurrentSnap] = useState(defaultSnap)
  const [isDragging, setIsDragging] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)
  const startY = useRef(0)
  const startHeight = useRef(0)

  const currentHeight = snapPoints[currentSnap] * 100

  useEffect(() => {
    setCurrentSnap(defaultSnap)
  }, [defaultSnap])

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true)
    startY.current = e.touches[0].clientY
    startHeight.current = currentHeight
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    
    const deltaY = startY.current - e.touches[0].clientY
    const deltaPercent = (deltaY / window.innerHeight) * 100
    const newHeight = Math.max(10, Math.min(95, startHeight.current + deltaPercent))
    
    if (sheetRef.current) {
      sheetRef.current.style.height = `${newHeight}vh`
    }
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    
    if (!sheetRef.current) return
    
    const currentHeightVh = parseFloat(sheetRef.current.style.height || `${currentHeight}`) 
    const currentHeightPercent = currentHeightVh / 100
    
    // Find closest snap point
    let closestSnap = 0
    let minDistance = Math.abs(snapPoints[0] - currentHeightPercent)
    
    snapPoints.forEach((snap, index) => {
      const distance = Math.abs(snap - currentHeightPercent)
      if (distance < minDistance) {
        minDistance = distance
        closestSnap = index
      }
    })
    
    setCurrentSnap(closestSnap)
    sheetRef.current.style.height = ''
  }

  if (!isOpen) return null

  return (
    <div
      ref={sheetRef}
      className="fixed bottom-0 left-0 right-0 bg-card rounded-t-3xl shadow-2xl transition-all duration-300 ease-out z-[1000]"
      style={{ height: `${currentHeight}vh` }}
    >
      {/* Drag Handle */}
      <div
        className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="w-12 h-1.5 bg-muted rounded-full" />
      </div>

      {/* Content */}
      <div className="overflow-y-auto h-[calc(100%-24px)] px-5 pb-[140px] no-scrollbar">
        {children}
      </div>
    </div>
  )
}
