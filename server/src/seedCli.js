import 'dotenv/config';
import mongoose from 'mongoose';
import { resetDemo } from './seed.js';
await mongoose.connect(process.env.MONGODB_URI);
await resetDemo();
console.log('Demo data loaded.');
await mongoose.disconnect();
