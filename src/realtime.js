import * as signalR from '@microsoft/signalr';
import { BASE, auth } from './api.js';

// Backend er SignalR hub e connect: handlers = { notification, message, jobMessage, wallet }
export function connect(handlers) {
  const conn = new signalR.HubConnectionBuilder()
    .withUrl(`${BASE}/hubs/notify`, { accessTokenFactory: () => auth.token || '' })
    .withAutomaticReconnect()
    .build();
  Object.entries(handlers).forEach(([event, fn]) => conn.on(event, fn));
  conn.start().catch(() => { /* backend bondho thakle chup, polling fallback ache */ });
  return () => { conn.stop(); };
}
