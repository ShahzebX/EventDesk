import { Server } from "socket.io";
import { verifyAccessToken } from "../auth/auth.utils.js";
import { env } from "../config/env.js";
import prisma from "../config/prisma.js";

let io;

const userRoom = (userId) => `user:${userId}`;
const eventRoom = (eventId) => `event:${eventId}`;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  // Handshake auth: runs once per connection, before "connection".
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(); // guest: may only watch event rooms

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new Error("Invalid or expired token"));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, isActive: true, deletedAt: true },
    });
    if (!user || !user.isActive || user.deletedAt) {
      return next(new Error("Account is unavailable"));
    }

    socket.data.userId = user.id;
    next();
  });

  io.on("connection", (socket) => {
    if (socket.data.userId) socket.join(userRoom(socket.data.userId));

    socket.on("event:join", (eventId) => {
      if (typeof eventId === "string") socket.join(eventRoom(eventId));
    });

    socket.on("event:leave", (eventId) => {
      if (typeof eventId === "string") socket.leave(eventRoom(eventId));
    });
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error("Socket.IO has not been initialized");
  return io;
}

// Safe no-ops when Socket.IO isn't initialized (e.g. scripts/tests).
export function emitToUser(userId, eventName, payload) {
  io?.to(userRoom(userId)).emit(eventName, payload);
}

export function emitToEvent(eventId, eventName, payload) {
  io?.to(eventRoom(eventId)).emit(eventName, payload);
}

export function emitTicketsUpdated(eventId, availableTickets) {
  emitToEvent(eventId, "tickets:updated", { eventId, availableTickets });
}
