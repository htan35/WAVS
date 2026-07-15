const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'WAVS Audio Downloader',
  script: path.join(__dirname, 'server.js')
});

// Listen for the "uninstall" event, which indicates the
// service is blocked/removed.
svc.on('uninstall', function() {
  console.log('WAVS Audio Downloader service uninstalled successfully.');
});

// Uninstall the service
svc.uninstall();
