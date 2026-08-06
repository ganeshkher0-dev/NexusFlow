const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http'); // 👈 1. HTTP Module
const { Server } = require('socket.io'); // 👈 2. Socket.io Module
require('dotenv').config();

const Telemetry = require('./models/Telemetry');
const { compileGraphToStream, pushToStream, setSocketIO } = require('./compiler/streamCompiler');

const app = express();
app.use(cors());
app.use(express.json());

// 👈 3. Server Create Karo
const server = http.createServer(app);

// 👈 4. Socket.io Attach Karo
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Pass WebSocket Instance to RxJS Stream Compiler
setSocketIO(io);

io.on('connection', (socket) => {
  console.log('🌐 Frontend Client Connected to Live WebSocket Stream:', socket.id);
  socket.on('disconnect', () => {
    console.log('🔌 Client Disconnected:', socket.id);
  });
});

app.get('/', (req, res) => {
  res.send('NexusFlow IoT Telemetry Engine Running 🚀');
});

app.post('/api/compile-graph', (req, res) => {
  try {
    const graph = req.body;
    const result = compileGraphToStream(graph);
    res.status(200).json({
      success: true,
      message: 'React Flow Graph compiled into active RxJS data streams!',
      result
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/telemetry', async (req, res) => {
  try {
    const { deviceId, sensorType, metrics } = req.body;
    const dataPoint = new Telemetry({
      metadata: { deviceId, sensorType },
      metrics
    });

    await dataPoint.save();

    pushToStream({
      metadata: { deviceId, sensorType },
      metrics
    });

    res.status(201).json({ success: true, message: 'Telemetry Data Recorded & Streamed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/telemetry', async (req, res) => {
  try {
    const data = await Telemetry.find().sort({ timestamp: -1 }).limit(100);
    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Time-Series DB Connected Successfully!');
    // 👈 5. MOST IMPORTANT: app.listen KI JAGAH server.listen HONA CHAHIYE!
    server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => console.error('❌ DB Connection Error:', err));