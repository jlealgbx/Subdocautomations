import { useEffect, useRef, useState, useCallback } from 'react';
import { WsMessage } from '../types';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<WsMessage[]>([]);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [activeRunId, setActiveRunId] = useState<number | null>(null);

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/execution`);

    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => {
      setIsConnected(false);
      setTimeout(connect, 3000);
    };

    ws.onmessage = (event) => {
      const msg: WsMessage = JSON.parse(event.data);
      setMessages((prev) => [...prev.slice(-500), msg]);

      switch (msg.type) {
        case 'status':
          setIsRunning(msg.running);
          setActiveRunId(msg.runId);
          break;
        case 'run:start':
          setIsRunning(true);
          setActiveRunId(msg.runId);
          setOutput('');
          break;
        case 'run:output':
          setOutput((prev) => prev + msg.data);
          break;
        case 'run:complete':
        case 'run:error':
        case 'run:cancelled':
          setIsRunning(false);
          setActiveRunId(null);
          break;
      }
    };

    wsRef.current = ws;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  const clearOutput = useCallback(() => {
    setOutput('');
    setMessages([]);
  }, []);

  return { isConnected, messages, output, isRunning, activeRunId, clearOutput };
}
