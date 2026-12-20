import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { authOptional } from './middleware/auth.js';
import auth from './routes/auth.js';
import users from './routes/users.js';
import properties from './routes/properties.js';
import leads from './routes/leads.js';
import dashboard from './routes/dashboard.js';
import settings from './routes/settings.js';
import proposals from './routes/proposals.js';
import agreements from './routes/agreements.js';
import documents from './routes/documents.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || 'uploads')));
app.use(authOptional);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/users', users);
app.use('/api/properties', properties);
app.use('/api/leads', leads);
app.use('/api/dashboard', dashboard);
app.use('/api/settings', settings);
app.use('/api/proposals', proposals);
app.use('/api/agreements', agreements);
app.use('/api/documents', documents);

// Serve the built React app in production
const clientDist = path.resolve('../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.name === 'MulterError') return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 10 MB)' : err.message });
  if (!err.status) console.error(err);
  const status = err.name === 'ValidationError' || err.name === 'CastError' ? 400 : err.status || 500;
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/propertyhub')
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((e) => {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  });
