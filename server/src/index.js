import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import routes from './routes.js';
import { ensureSeed } from './seed.js';

if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is missing. Copy .env.example to .env and fill it in.'); process.exit(1); }
const app = express();
const origins = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', routes);
app.use((err, req, res, next) => { if (!err.status) console.error(err); res.status(err.status || 500).json({ error: err.message }); });

await mongoose.connect(process.env.MONGODB_URI);
await ensureSeed(); // loads demo data on first start only
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`RosterIQ API listening on :${port}`));
