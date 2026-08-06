// backend/simulator.js
const http = require('http');

// Dynamic Sensor Data Generator
function generateSensorData() {
  const isSpike = Math.random() > 0.8; // 20% chance of sudden high temperature spike
  const temp = isSpike ? Math.floor(Math.random() * 20) + 85 : Math.floor(Math.random() * 30) + 30;

  return JSON.stringify({
    deviceId: "Turbine-Sensor-X",
    sensorType: "Temperature",
    metrics: {
      temperature: temp,
      vibration: parseFloat((Math.random() * 5).toFixed(2)),
      pressure: Math.floor(Math.random() * 50) + 50
    }
  });
}

function sendTelemetry() {
  const data = generateSensorData();

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/telemetry',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  const req = http.request(options, (res) => {
    console.log(`📡 Telemetry Sent | Status: ${res.statusCode} | Data: ${data}`);
  });

  req.on('error', (error) => {
    console.error('❌ Error sending telemetry:', error.message);
  });

  req.write(data);
  req.end();
}

// Every 2 Seconds Data Send Karega Automatically!
console.log('🚀 IoT Sensor Simulator Started... Sending live telemetry streams every 2s.');
setInterval(sendTelemetry, 2000);