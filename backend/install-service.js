const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'WAVS Audio Downloader',
  description: 'Backend server for the WAVS audio downloader extension.',
  script: path.join(__dirname, 'server.js'),
  env: [
    {
      name: "NODE_ENV",
      value: "production"
    }
  ]
});

// Listen for the "install" event, which indicates the
// process is available as a service.
svc.on('install', function() {
  console.log('WAVS Audio Downloader service installed successfully!');
  svc.start();
  console.log('Service started!');
});

// Listen for the "alreadyinstalled" event
svc.on('alreadyinstalled', function() {
  console.log('WAVS Audio Downloader service is already installed.');
  svc.start();
});

svc.install();
