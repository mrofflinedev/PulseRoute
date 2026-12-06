export function connectTrackingSocket(onMessage, onStatusChange) {
  const wsBase = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000';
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
