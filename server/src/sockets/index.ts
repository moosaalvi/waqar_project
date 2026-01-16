import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'

let io: Server | null = null

export const initSocket = (server: HttpServer) => {
  io = new Server(server, { cors: { origin: '*' } })
  io.on('connection', (socket: Socket) => {
    console.log('Socket connected:', socket.id)

    socket.on('identify', (userId: string) => {
      socket.data.userId = userId
      socket.join(userId)
    })

    socket.on('disconnect', () => {
      console.log('Socket disconnected:', socket.id)
    })
  })
}

export const emitToAll = (event: string, payload: any) => {
  if (!io) return
  io.emit(event, payload)
}
