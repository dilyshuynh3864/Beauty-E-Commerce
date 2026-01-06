const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  id: {
    type: String,
    index: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  firstname: String,
  lastname: String,
  fullname: String,
  email: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  password: String,
  passwordHash: String,
  phone: String,
  gender: String,
  dob: String,
  dateOfBirth: {
    day: Number,
    month: Number,
    year: Number
  },
  avatar: String,
  status: {
    type: String,
    default: 'active',
    enum: ['active', 'banned', 'suspended', 'inactive'],
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  wishlist: [String],
  addresses: [String],
  paymentMethods: [Object],
  resetToken: String,
  resetExpiry: Number,
  resetCode: String,
  resetCodeExpiry: Number,
  tempResetToken: String,
  tempTokenExpiry: Number,
  lastPasswordChange: Date,
  lastLogin: Date,
  loginCount: {
    type: Number,
    default: 0
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  accountVerified: {
    type: Boolean,
    default: true
  },
  statusUpdatedBy: String,
  statusUpdatedAt: Date,
  statusReason: String
}, {
  timestamps: true,
  collection: 'users'
});

module.exports = mongoose.model('User', userSchema);