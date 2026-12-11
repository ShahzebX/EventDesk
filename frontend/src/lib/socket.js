import { io } from 'socket.io-client'
import { getAccessToken } from './storage.js'

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || '').replace(/\/$/, '')

let socketInstance = null
const joinedEventIds = new Set()

function ensureSocket() {
  if (socketInstance) return socketInstance

  socketInstance = io(SOCKET_URL || undefined, {
    autoConnect: true,
    auth: (cb) => {
      const token = getAccessToken()
      cb(token ? { token } : {})
    },
  })

  socketInstance.on('connect', () => {
    for (const eventId of joinedEventIds) {
      socketInstance.emit('event:join', eventId)
    }
  })

  return socketInstance
}

export function getSocket() {
  return ensureSocket()
}

export function reconnectSocketWithAuth() {
  const socket = ensureSocket()
  if (socket.connected) {
    socket.disconnect()
  }
  socket.connect()
}

export function joinEventRoom(eventId) {
  if (!eventId) return () => {}
  const socket = ensureSocket()
  joinedEventIds.add(eventId)
  if (socket.connected) {
    socket.emit('event:join', eventId)
  }

  return () => {
    leaveEventRoom(eventId)
  }
}

export function leaveEventRoom(eventId) {
  if (!eventId) return
  joinedEventIds.delete(eventId)
  if (socketInstance?.connected) {
    socketInstance.emit('event:leave', eventId)
  }
}

export function onTicketsUpdated(handler) {
  const socket = ensureSocket()
  socket.on('tickets:updated', handler)
  return () => {
    socket.off('tickets:updated', handler)
  }
}

export function onNotificationNew(handler) {
  const socket = ensureSocket()
  socket.on('notification:new', handler)
  return () => {
    socket.off('notification:new', handler)
  }
}
