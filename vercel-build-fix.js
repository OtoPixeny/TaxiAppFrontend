const { execSync } = require('child_process')

console.log('🔧 Fixing Vercel build...')

// Clean and rebuild
try {
  if (process.platform === 'win32') {
    execSync('rmdir /s /q .next', { stdio: 'inherit' })
  } else {
    execSync('rm -rf .next', { stdio: 'inherit' })
  }
  execSync('npm run build', { stdio: 'inherit' })
  
  // Create the missing file if it doesn't exist
  const fs = require('fs')
  const path = require('path')
  
  const routesManifestPath = path.join(process.cwd(), '.next', 'routes-manifest-deterministic.json')
  if (!fs.existsSync(routesManifestPath)) {
    console.log('📝 Creating missing routes manifest...')
    const routesManifest = {
      version: 3,
      basePath: '',
      redirects: [],
      rewrites: [],
      routes: [
        { src: '/api/socket', dest: '/api/socket' }
      ]
    }
    fs.writeFileSync(routesManifestPath, JSON.stringify(routesManifest, null, 2))
  }
  
  console.log('✅ Build fix completed!')
} catch (error) {
  console.error('❌ Build fix failed:', error)
  process.exit(1)
}
