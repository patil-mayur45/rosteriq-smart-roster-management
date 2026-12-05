import mongoose from 'mongoose';

// String _id so seed data and API ids stay readable. `seq` keeps insertion order stable.
const mk = (name, def) => mongoose.model(name, new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  seq: { type: Number, default: () => Date.now() },
  ...def,
}, { minimize: false, versionKey: false }));

export const Pod = mk('Pod', { name: String });
export const Employee = mk('Employee', { name: String, podId: String, isPodLead: { type: Boolean, default: false }, preferredWeekOff: { type: Number, default: 0 }, active: { type: Boolean, default: true } });
export const Brand = mk('Brand', { name: String });
export const Process = mk('Process', {
  brandId: String, name: String,
  calendar: { type: String, enum: ['ALL_365', 'EXCEPT_HOLIDAYS', 'EXCEPT_SUN_HOLIDAYS'], default: 'EXCEPT_SUN_HOLIDAYS' },
  minStaff: { type: Number, default: 1 },
  dayOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },   // { "0": 1 } = Sunday needs 1
  dateOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },  // { "2026-12-24": 2 }
});
export const Assignment = mk('Assignment', { employeeId: String, processId: String });
export const Holiday = mk('Holiday', { date: String, name: String });
export const Leave = mk('Leave', { employeeId: String, date: String, type: { type: String, enum: ['L', 'C'] } });
export const Roster = mk('Roster', {
  month: { type: String, unique: true }, status: { type: Number, default: 0 }, // 0 Draft, 1 Pod lead review, 2 Published
  cells: { type: mongoose.Schema.Types.Mixed, default: {} },  // "empId|YYYY-MM-DD" -> { s: W|WO|L|C|H, manual }
  covers: { type: [mongoose.Schema.Types.Mixed], default: [] },
});
export const Audit = mk('Audit', { message: String, at: { type: Date, default: Date.now } });
export const Setting = mk('Setting', { key: String, maxConsecutive: { type: Number, default: 6 } });
