import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const start = searchParams.get('start')
    const end = searchParams.get('end')
    
    if (!start || !end) {
      return NextResponse.json(
        { error: 'Start and end coordinates are required' },
        { status: 400 }
      )
    }

    // Use environment variable for API key in production
    const apiKey = process.env.OPENROUTESERVICE_API_KEY || '5b3ce3597851110001cf6248e3a8c6b8a9e84b1d9b3e4d8e5b4d8e5b'
    
    const response = await fetch(
      `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start}&end=${end}`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`OpenRouteService API error: ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
    
  } catch (error) {
    console.error('Route calculation error:', error)
    return NextResponse.json(
      { error: 'Failed to calculate route' },
      { status: 500 }
    )
  }
}
