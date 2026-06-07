import express from 'express'
import cors from 'cors'
import http from 'http'
import { Server as SocketIOServer } from 'socket.io'
import routes from './routes'
import { simulationEngine } from './services/SimulationEngineService'

const app = express()
const server = http.createServer(app)

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
})

simulationEngine.setSocketIO(io)

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api', routes)

io.on('connection', (socket) => {
  console.log(`[Socket.IO] 客户端连接: ${socket.id}`)

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] 客户端断开: ${socket.id}`)
  })

  socket.on('simulation:subscribe', (simulationId: string) => {
    console.log(`[Socket.IO] 订阅模拟任务: ${simulationId}`)
    socket.join(`sim:${simulationId}`)
  })

  socket.on('simulation:unsubscribe', (simulationId: string) => {
    console.log(`[Socket.IO] 取消订阅模拟任务: ${simulationId}`)
    socket.leave(`sim:${simulationId}`)
  })
})

const PORT = process.env.PORT || 3002

server.listen(PORT, () => {
  console.log('=========================================')
  console.log('  河流泥沙输移模拟平台后端服务')
  console.log('=========================================')
  console.log(`HTTP服务: http://localhost:${PORT}`)
  console.log(`Socket.IO: ws://localhost:${PORT}`)
  console.log(`API前缀: http://localhost:${PORT}/api`)
  console.log('=========================================')
})

export { app, server, io }
