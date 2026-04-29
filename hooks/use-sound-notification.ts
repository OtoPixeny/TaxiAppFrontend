'use client'

import { useEffect, useRef, useState } from 'react'

export function useSoundNotification(soundUrl: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)

  useEffect(() => {
    // Create audio element
    audioRef.current = new Audio(soundUrl)
    audioRef.current.preload = 'auto'
    audioRef.current.volume = 0.5

    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [soundUrl])

  // Enable audio after first user interaction
  useEffect(() => {
    const enableAudio = () => {
      setHasInteracted(true)
      document.removeEventListener('click', enableAudio)
      document.removeEventListener('touchstart', enableAudio)
    }

    document.addEventListener('click', enableAudio)
    document.addEventListener('touchstart', enableAudio)

    return () => {
      document.removeEventListener('click', enableAudio)
      document.removeEventListener('touchstart', enableAudio)
    }
  }, [])

  const playSound = async () => {
    if (audioRef.current && hasInteracted) {
      try {
        // Reset audio to start if it was playing
        audioRef.current.currentTime = 0
        await audioRef.current.play()
      } catch (error) {
        console.warn('Failed to play sound:', error)
        // Try to create a simple beep as fallback
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        oscillator.frequency.value = 800
        oscillator.type = 'sine'
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.5)
      }
    }
  }

  const testSound = () => {
    setHasInteracted(true)
    playSound()
  }

  return { playSound, testSound }
}
