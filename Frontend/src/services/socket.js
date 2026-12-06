export function connectTrackingSocket(onMessage, onStatusChange) {
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const host = 'pulseroute-api-aju7' + '.onrender.com';
  const wsBase = isLocal ? 'ws://127.0.0.1:8000' : `wss://${host}`;
  const socket = new WebSocket(`${wsBase}/ws/tracking/`);

  socket.onopen = () => {
    if (onStatusChange) onStatusChange(true);
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (onMessage) onMessage(data);
    } catch (err) {
      console.error('WebSocket parse error:', err);
    }
  };

  socket.onclose = () => {
    if (onStatusChange) onStatusChange(false);
  };

  return socket;
}
