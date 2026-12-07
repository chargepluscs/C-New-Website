// cPanel "Setup Node.js App" startup file (Phusion Passenger).
// The Next.js standalone bundle lives in ./app — CloudLinux's Node.js Selector reserves the
// app-root "node_modules" name for its own virtualenv symlink, so the bundle's own
// node_modules must sit one level down.
process.env.NODE_ENV = process.env.NODE_ENV || 'production'
process.env.HOSTNAME = process.env.HOSTNAME || '127.0.0.1'
require('./app/server.js')
