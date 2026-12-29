import { DurableObject } from "cloudflare:workers";

export class Room extends DurableObject {
  async fetch(request) {
    if (request.method === "POST") {
      const msg = (await request.text()).slice(0, 100000);
      await this.ctx.storage.put("live", msg);
      for (const ws of this.ctx.getWebSockets()) {
        try { ws.send(msg); } catch {}
      }
      return new Response("ok");
    }
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("Expected WebSocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.send((await this.ctx.storage.get("live")) || "{}");
    return new Response(null, { status: 101, webSocket: client });
  }
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const room = url.searchParams.get("room") || "";
    if (url.pathname !== "/room" || room.length < 16 || room.length > 64)
      return new Response("Not found", { status: 404 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
  }
};
