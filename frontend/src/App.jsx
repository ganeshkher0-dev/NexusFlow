import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import axios from 'axios';
import { io } from 'socket.io-client';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

let id = 0;
const getId = () => `node_${id++}`;

const initialNodes = [
  {
    id: 'node_1',
    data: { label: '🌡️ Temp Sensor', threshold: 80, metric: 'temperature' },
    position: { x: 50, y: 100 },
    style: { background: '#22c55e', color: '#fff', padding: '10px', borderRadius: '8px', fontWeight: 'bold' }
  },
  {
    id: 'node_2',
    data: { label: '⚙️ Filter Node ( > 80)', threshold: 80, metric: 'temperature' },
    position: { x: 300, y: 100 },
    style: { background: '#eab308', color: '#000', padding: '10px', borderRadius: '8px', fontWeight: 'bold' }
  }
];

const initialEdges = [
  { id: 'e1-2', source: 'node_1', target: 'node_2', animated: true }
];

export default function App() {
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [status, setStatus] = useState('');
  
  // Real-time Logs & Chart Data States
  const [logs, setLogs] = useState([]);
  const [chartData, setChartData] = useState([]);

  // WebSocket Connection
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('execution_log', (data) => {
      // Append Log
      setLogs((prev) => [data, ...prev.slice(0, 49)]);

      // Append Chart Data
      setChartData((prev) => [
        ...prev.slice(-19),
        { time: data.timestamp, temp: data.metrics?.temperature || 0 }
      ]);
    });

    return () => socket.disconnect();
  }, []);

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);
  const onConnect = useCallback((params) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)), []);

  const onNodeClick = (_, node) => setSelectedNode(node);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      const label = event.dataTransfer.getData('nodeLabel');
      const bg = event.dataTransfer.getData('nodeBg');

      if (!type || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newNode = {
        id: getId(),
        type: 'default',
        position,
        data: { label, threshold: 80, metric: 'temperature' },
        style: { background: bg, color: bg === '#eab308' ? '#000' : '#fff', padding: '10px', borderRadius: '8px', fontWeight: 'bold' }
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance],
  );

  const onDragStart = (event, nodeType, label, bg) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('nodeLabel', label);
    event.dataTransfer.setData('nodeBg', bg);
    event.dataTransfer.effectAllowed = 'move';
  };

  const updateNodeData = (field, value) => {
    if (!selectedNode) return;
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNode.id) {
          const updatedData = { ...node.data, [field]: value };
          if (field === 'threshold') {
            updatedData.label = `${node.data.label.split('(')[0].trim()} ( > ${value})`;
          }
          return { ...node, data: updatedData };
        }
        return node;
      })
    );
    setSelectedNode((prev) => ({ ...prev, data: { ...prev.data, [field]: value } }));
  };

  const deployGraph = async () => {
    try {
      const response = await axios.post('http://localhost:5000/api/compile-graph', { nodes, edges });
      if (response.data.success) {
        setStatus('⚡ Dynamic Node Graph deployed & RxJS compiler re-indexed!');
      }
    } catch (error) {
      setStatus('❌ Deployment Failed');
    }
    setTimeout(() => setStatus(''), 4000);
  };

  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#090d16' }}>
      {/* Header */}
      <div style={{ padding: '10px 20px', background: '#0f172a', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>⚡ NexusFlow: IoT Rules Engine & Live Dashboard</h2>
        <button 
          onClick={deployGraph}
          style={{ padding: '8px 16px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Deploy Rules Engine
        </button>
      </div>

      {status && (
        <div style={{ padding: '6px', background: '#10b981', color: 'white', textAlign: 'center', fontSize: '13px', fontWeight: 'bold' }}>
          {status}
        </div>
      )}

      {/* Main Workspace */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* Left Sidebar Node Library */}
        <div style={{ width: '180px', background: '#1e293b', padding: '12px', color: '#fff', borderRight: '1px solid #334155' }}>
          <h3 style={{ fontSize: '11px', marginBottom: '12px', textTransform: 'uppercase', color: '#94a3b8' }}>
            Node Palette
          </h3>
          <div style={{ background: '#22c55e', padding: '8px', borderRadius: '6px', marginBottom: '8px', cursor: 'grab', fontWeight: 'bold', fontSize: '12px' }} onDragStart={(e) => onDragStart(e, 'input', '📡 Vibration Sensor', '#22c55e')} draggable>
            📡 Vibration Sensor
          </div>
          <div style={{ background: '#22c55e', padding: '8px', borderRadius: '6px', marginBottom: '8px', cursor: 'grab', fontWeight: 'bold', fontSize: '12px' }} onDragStart={(e) => onDragStart(e, 'input', '💨 Pressure Sensor', '#22c55e')} draggable>
            💨 Pressure Sensor
          </div>
          <div style={{ background: '#eab308', color: '#000', padding: '8px', borderRadius: '6px', marginBottom: '8px', cursor: 'grab', fontWeight: 'bold', fontSize: '12px' }} onDragStart={(e) => onDragStart(e, 'default', '⚙️ Filter Node', '#eab308')} draggable>
            ⚙️ Filter Node
          </div>
          <div style={{ background: '#ef4444', padding: '8px', borderRadius: '6px', marginBottom: '8px', cursor: 'grab', fontWeight: 'bold', fontSize: '12px' }} onDragStart={(e) => onDragStart(e, 'output', '🚨 Trigger SMS Alert', '#ef4444')} draggable>
            🚨 Trigger SMS Alert
          </div>
        </div>

        {/* Canvas Area */}
        <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column' }} ref={reactFlowWrapper}>
          <div style={{ flex: 2, position: 'relative' }}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onInit={setReactFlowInstance}
              onDrop={onDrop}
              onDragOver={onDragOver}
              fitView
            >
              <Background color="#334155" gap={16} />
              <Controls />
            </ReactFlow>
          </div>

          {/* Bottom Execution Log & Recharts Overlay Panel */}
          <div style={{ height: '200px', background: '#020617', borderTop: '1px solid #1e293b', display: 'flex', color: '#fff' }}>
            {/* Terminal Console */}
            <div style={{ flex: 1, padding: '10px', borderRight: '1px solid #1e293b', overflowY: 'auto', fontFamily: 'monospace', fontSize: '12px' }}>
              <div style={{ color: '#38bdf8', fontWeight: 'bold', marginBottom: '5px' }}>🖥️ Live WebSocket Execution Stream Logs:</div>
              {logs.length === 0 ? (
                <div style={{ color: '#64748b' }}>Waiting for rule execution triggers...</div>
              ) : (
                logs.map((log, index) => (
                  <div key={index} style={{ color: '#f87171', marginBottom: '3px' }}>
                    [{log.timestamp}] {log.alert}
                  </div>
                ))
              )}
            </div>

            {/* Recharts Real-Time Stream Chart */}
            <div style={{ flex: 1, padding: '10px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ color: '#38bdf8', fontWeight: 'bold', fontSize: '12px', marginBottom: '5px' }}>📈 Live Telemetry Stream</div>
              <div style={{ flex: 1, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155' }} />
                    <Line type="monotone" dataKey="temp" stroke="#ef4444" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right Settings Sidebar */}
        {selectedNode && (
          <div style={{ width: '220px', background: '#0f172a', padding: '12px', color: '#fff', borderLeft: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '13px', margin: 0 }}>⚙️ Node Config</h3>
              <button onClick={() => setSelectedNode(null)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ fontSize: '11px', color: '#94a3b8' }}>Target Metric</label>
              <select value={selectedNode.data.metric || 'temperature'} onChange={(e) => updateNodeData('metric', e.target.value)} style={{ width: '100%', padding: '5px', marginTop: '4px', borderRadius: '4px', background: '#1e293b', color: '#fff', border: '1px solid #334155' }}>
                <option value="temperature">Temperature</option>
                <option value="vibration">Vibration</option>
                <option value="pressure">Pressure</option>
              </select>
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ fontSize: '11px', color: '#94a3b8' }}>Threshold (&gt;)</label>
              <input type="number" value={selectedNode.data.threshold || 80} onChange={(e) => updateNodeData('threshold', Number(e.target.value))} style={{ width: '100%', padding: '5px', marginTop: '4px', borderRadius: '4px', background: '#1e293b', color: '#fff', border: '1px solid #334155' }} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}