'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Car, Loader2, CheckCircle } from 'lucide-react'
import { registerAsDriver } from '@/lib/actions/driver'

export default function DriverRegisterPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const result = await registerAsDriver({
        car_model: formData.get('car_model') as string,
        car_color: formData.get('car_color') as string,
        car_plate: formData.get('car_plate') as string,
        license_number: formData.get('license_number') as string,
      })

      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
        setTimeout(() => router.push('/driver'), 2000)
      }
    })
  }

  if (success) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <div className="text-center space-y-4">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Registration Successful!</h1>
          <p className="text-muted-foreground">
            You can now start accepting rides
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="px-4 py-4 safe-top flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-lg font-semibold text-foreground">Register as Driver</h1>
      </header>

      <div className="p-6">
        {/* Info Banner */}
        <div className="bg-primary/10 rounded-2xl p-4 mb-6 flex items-start gap-4">
          <Car className="w-8 h-8 text-primary flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-foreground">Become a BatumiGo Driver</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Fill out the form below and start earning income
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Car Model</label>
            <input
              type="text"
              name="car_model"
              required
              className="w-full bg-secondary rounded-xl px-4 py-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. Toyota Prius"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Car Color</label>
            <input
              type="text"
              name="car_color"
              required
              className="w-full bg-secondary rounded-xl px-4 py-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. White"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">License Plate</label>
            <input
              type="text"
              name="car_plate"
              required
              className="w-full bg-secondary rounded-xl px-4 py-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. AA-123-BB"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Driver's License Number</label>
            <input
              type="text"
              name="license_number"
              required
              className="w-full bg-secondary rounded-xl px-4 py-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary"
              placeholder="License number"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Register'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
