const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  metadata: {
    deviceId: { type: String, required: true },
    sensorType: { type: String, required: true }
  },
  metrics: {
    temperature: Number,
    vibration: Number,
    pressure: Number
  }
}, {
  timeseries: {
    timeField: 'timestamp',
    metaField: 'metadata',
    granularity: 'seconds'
  }
});

module.exports = mongoose.model('Telemetry', telemetrySchema);