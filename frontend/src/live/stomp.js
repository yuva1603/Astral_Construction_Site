import { Client } from '@stomp/stompjs';
import { API_URL } from '../lib/api';

export const LIVE_URL = `${API_URL.replace(/^http/, 'ws').replace(/\/api$/, '')}/live`;

// topics: { '/topic/name': (data) => void }. Returns a function that closes the connection.
export const openLive = ({ topics, token, onStatus = () => {}, onReady = () => {} }) => {
  const client = new Client({
    brokerURL: LIVE_URL,
    connectHeaders: token ? { token } : {},
    reconnectDelay: 5000,
    connectionTimeout: 60000, // the free host can need a minute to wake up
    heartbeatIncoming: 20000,
    heartbeatOutgoing: 20000,
    onConnect: () => {
      Object.entries(topics).forEach(([topic, handler]) => client.subscribe(topic, (message) => handler(JSON.parse(message.body))));
      onStatus('live');
      onReady(); // load the current state after subscribing, so no change is missed
    },
    onWebSocketClose: () => onStatus('offline')
  });
  client.activate();
  return () => client.deactivate();
};
