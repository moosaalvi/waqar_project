import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

export const connectSocket = (userId: string) => {
  if (socket) return socket
  const SERVER = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000')
  socket = io(SERVER, { transports: ['websocket'] })
  socket.on('connect', () => {
    socket?.emit('identify', userId)
  })
  return socket
}

export const getSocket = () => socket

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
