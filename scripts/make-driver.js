const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://urnudodtwuduggewgxnd.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVybnVkb2R0d3VkdWdnZXdneG5kIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzMwMTQ5MCwiZXhwIjoyMDkyODc3NDkwfQ.CxVEJ_D_UYehQlcakeTJ6dW4x7RuEalyjLY4wbmSFdI'

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function makeUserDriver() {
  console.log('Making current user a driver...')
  
  // First get all users
  const { data: users, error: usersError } = await supabase
    .from('profiles')
    .select('*')
    .limit(1)
  
  if (usersError) {
    console.error('Error getting users:', usersError)
    return
  }
  
  if (!users || users.length === 0) {
    console.log('No users found')
    return
  }
  
  const user = users[0]
  console.log('Found user:', user.full_name, 'ID:', user.id)
  
  // Update user role to driver
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ role: 'driver' })
    .eq('id', user.id)
  
  if (updateError) {
    console.error('Error updating user role:', updateError)
    return
  }
  
  console.log('✅ User role updated to driver')
  
  // Create driver profile
  const { error: driverError } = await supabase
    .from('drivers')
    .upsert({
      user_id: user.id,
      car_model: 'Toyota Camry',
      car_color: 'White',
      car_plate: 'TD1234',
      license_number: 'TEST123',
      is_available: true,
      current_lat: 41.6150,
      current_lng: 41.6360,
      rating: 4.8,
      total_rides: 0
    })
  
  if (driverError) {
    console.error('Error creating driver profile:', driverError)
    return
  }
  
  console.log('✅ Driver profile created')
  console.log('You can now go to /driver to access the driver dashboard')
}

makeUserDriver().catch(console.error)
