import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import taskRoutes from './routes/task.routes';
import authRoutes from './routes/auth.routes';
import errorHandler from './middleware/error.middleware';
import { apiLimiter } from './middleware/rateLimiter.middleware';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.config';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    credentials: true,
  },
});

// WebSocket Connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const options: cors.CorsOptions = {
    origin: '*',
    allowedHeaders: [
        'Origin',
        'Content-Type',
        'Accept',
        'Cache-Control',
        'Authorization'
    ],
    methods: 'GET,HEAD,OPTIONS,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
    credentials: true,
};

// Middleware
app.use(cors(options));
app.use('/api/', apiLimiter);
app.use(helmet());
app.use(bodyParser.json());
app.use(cookieParser());
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec)); // Now can refer this url http://localhost:5000/api/docs for api doc
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use(errorHandler);

export default app;
