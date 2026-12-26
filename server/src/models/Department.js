const mongoose = require('mongoose');

/**
 * Department Model — organizational units tracked in the system
 */
const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, trim: true },
    headUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

departmentSchema.index({ headUserId: 1 });

module.exports = mongoose.model('Department', departmentSchema);
