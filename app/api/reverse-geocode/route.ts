import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')

    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Missing lat or lng parameters' },
        { status: 400 }
      )
    }

    // Use OpenStreetMap Nominatim API with proper user agent
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'BatumiGo-Taxi-App/1.0'
        }
      }
    )

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Extract meaningful parts for Georgian addresses
    const road = data.address?.road || ''
    const houseNumber = data.address?.house_number || ''
    const city = data.address?.city || data.address?.town || data.address?.village || ''
    
    let address = ''
    if (road && houseNumber) {
      address = `${road} ${houseNumber}, ${city}`
    } else if (road) {
      address = `${road}, ${city}`
    } else {
      address = data.display_name || 'მიმდინარე მდებარეობა'
    }

    return NextResponse.json({ 
      address: address,
      displayName: data.display_name,
      raw: data
    })

  } catch (error) {
    console.error('Reverse geocoding error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch address',
        address: 'მიმდინარე მდებარეობა'
      },
      { status: 500 }
    )
  }
}
