// backend/compiler/streamCompiler.js
const { Subject } = require('rxjs');
const { filter, map } = require('rxjs/operators');

const telemetryStream$ = new Subject();
let activeRules = [];
let ioInstance = null; // Socket.io reference

// Set Socket.io Instance from server.js
function setSocketIO(io) {
  ioInstance = io;
}

function compileGraphToStream(graph) {
  const { nodes } = graph;
  console.log('⚡ Compiling Dynamic JSON Graph into RxJS Observables...');

  activeRules.forEach(sub => sub.unsubscribe());
  activeRules = [];

  const filterNodes = nodes.filter(node => 
    node.data?.label?.includes('Filter') || node.data?.metric
  );

  filterNodes.forEach(filterNode => {
    const targetMetric = filterNode.data?.metric || 'temperature';
    const thresholdLimit = filterNode.data?.threshold ?? 80;

    const ruleSubscription = telemetryStream$.pipe(
      filter(data => {
        const val = data.metrics?.[targetMetric] ?? 0;
        return val > thresholdLimit;
      }),
      map(data => ({
        alert: `🚨 ALERT: ${data.metadata?.deviceId || 'Unknown'} -> ${targetMetric.toUpperCase()} (${data.metrics?.[targetMetric]}) exceeded threshold limit (${thresholdLimit})`,
        metrics: data.metrics,
        deviceId: data.metadata?.deviceId,
        timestamp: new Date().toLocaleTimeString()
      }))
    ).subscribe({
      next: (alertData) => {
        console.log('🔥 [RxJS Rule Triggered]:', alertData.alert);
        
        // Live Socket.io Event Broadcast
        if (ioInstance) {
          ioInstance.emit('execution_log', alertData);
        }
      },
      error: (err) => console.error('RxJS Pipeline Error:', err)
    });

    activeRules.push(ruleSubscription);
  });

  return { success: true, activeRuleCount: filterNodes.length };
}

function pushToStream(telemetryData) {
  telemetryStream$.next(telemetryData);
}

// Ensure setSocketIO is exported correctly!
module.exports = {
  compileGraphToStream,
  pushToStream,
  setSocketIO
};