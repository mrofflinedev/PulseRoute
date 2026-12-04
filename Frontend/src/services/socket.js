export function connectTrackingSocket(onMessage, onStatusChange) {
  let socket;
  let shouldReconnect = true;

  const connect = () => {
    socket = new WebSocket('ws://127.0.0.1:8000/ws/tracking/');

    socket.onopen = () => {
      if (onStatusChange) onStatusChange(true);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (onMessage) onMessage(data);
      } catch (err) {
        console.error('Invalid WebSocket payload:', err);
      }
    };

    socket.onclose = () => {
      if (onStatusChange) onStatusChange(false);
      if (shouldReconnect) {
        setTimeout(connect, 3000);
      }
    };
  };

  connect();

  return {
    send: (payload) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(payload);
      }
    },
    get readyState() {
      return socket ? socket.readyState : WebSocket.CLOSED;
    },
    close: () => {
      shouldReconnect = false;
      if (socket) socket.close();
    },
  };
}
