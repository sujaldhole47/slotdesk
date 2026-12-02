import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import blockedDateRoutes from './routes/blockedDateRoutes.js';

dotenv.config();
connectDB();

const app = express();

app.use(express.json());

const allowedOrigins = [ 'http://localhost:5173', process.env.CLIENT_URL, ].filter(Boolean);

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      process.env.CLIENT_URL, // e.g., https://slotdesk.vercel.app
    ].filter(Boolean),
    credentials: true,
  })
);
app.use('/api/blocked-dates', blockedDateRoutes);

app.use(express.json({limit: '1mb'}));

app.get('/api/health', (req, res) => {
    res.status(200).json({status: 'ok', service: "SlotDesk API"});
});

app.use('/api/auth', authRoutes);

app.use('/api/services', serviceRoutes);
app.use('/api/appointments', appointmentRoutes);

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});