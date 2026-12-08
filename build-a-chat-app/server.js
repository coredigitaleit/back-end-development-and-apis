import http from 'http';
import fs from 'fs';
import { WebSocketServer } from 'ws';
import path from "path";

const PORT = 3001;

const indexHtmlPath = path.resolve("./public/index.html");

function broadcast(wss, payload) {
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

const server = http.createServer((req, res) => {
  fs.readFile(indexHtmlPath, (err, data) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Error loading index.html");
      return;
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

wss.on("connection", (socket, req) => {
  const username =
    new URL(req.url, "http://localhost").searchParams.get("username") ||
    "Anonymous";

  broadcast(wss, {
    type: "system",
    text: `${username} joined`,
  });

  socket.on("message", (rawData) => {
    try {
      const parsed = JSON.parse(rawData.toString());
      const msgUsername = parsed.username || username;
      const text = parsed.text ?? "";

      broadcast(wss, {
        type: "chat",
        username: msgUsername,
        text,
      });
    } catch {
    
    }
  });

  socket.on("close", () => {
    broadcast(wss, {
      type: "system",
      text: `${username} left`,
    });
  });
});

server.listen(PORT, () => {
  console.log("Chat server running at http://localhost:3001");
});