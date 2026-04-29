const { spawn } = require('child_process')
const path = require('path')

// Start Next.js with Socket.IO integrated
const nextProcess = spawn('next', ['start'], {
  stdio: 'inherit',
  cwd: __dirname
})

nextProcess.on('close', (code) => {
  console.log(`Next.js process exited with code ${code}`)
  process.exit(code)
})

// Handle process termination
process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully...')
  nextProcess.kill('SIGINT')
})

process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully...')
  nextProcess.kill('SIGTERM')
})
