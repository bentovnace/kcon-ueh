import type { Request, Response } from 'express';
import type { SseEventName } from '../types/kcon.js';

interface SseClient {
  id: string;
  res: Response;
}

export class SseBroker {
  private readonly clients = new Set<SseClient>();
  private seq = 0;
  private readonly heartbeatTimer: ReturnType<typeof setInterval>;

  constructor(heartbeatIntervalMs = 25_000) {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        try {
          client.res.write(': heartbeat\n\n');
        } catch {
          this.clients.delete(client);
        }
      }
    }, heartbeatIntervalMs);
    this.heartbeatTimer.unref();
  }

  get clientCount(): number {
    return this.clients.size;
  }

  addClient(req: Request, res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    this.seq += 1;
    const client: SseClient = {
      id: `sse-${this.seq}`,
      res,
    };
    this.clients.add(client);

    this.sendToClient(client, 'connected', {
      clientId: client.id,
      connectedAt: new Date().toISOString(),
    });

    req.on('close', () => {
      this.clients.delete(client);
    });
  }

  broadcast(event: SseEventName, data: unknown): void {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients) {
      try {
        client.res.write(payload);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  private sendToClient(client: SseClient, event: SseEventName, data: unknown): void {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    client.res.write(payload);
  }

  closeAll(): void {
    clearInterval(this.heartbeatTimer);
    for (const client of this.clients) {
      try {
        client.res.end();
      } catch {
        // Ignore already-closed sockets
      }
    }
    this.clients.clear();
  }
}
