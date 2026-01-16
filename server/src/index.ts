import http from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './models/db';
import apiRouter from './routes';
import { initSocket } from './sockets';

dotenv.config();
const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(process.env.UPLOAD_DIR || 'uploads'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api', apiRouter);

// Create HTTP server and attach socket.io
const server = http.createServer(app);
initSocket(server);

initDb().then(() => {
  console.log('Database initialized successfully');
  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize DB', err);
  process.exit(1);
});
