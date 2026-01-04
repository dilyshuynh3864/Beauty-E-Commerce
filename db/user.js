const { mongoose } = require('./mongoose');

// Define a user schema that matches your JSON exactly
const userSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // Use string ID to match userId
  userId: { type: String, unique: true, required: true },
  firstname: String,
  lastname: String,
  username: { type: String, required: true },
  email: { type: String, unique: true },
  passwordHash: String,
  password: String,
  phone: String,
  gender: String,
  dob: String, // Keep as string to match JSON
  status: { type: String, default: 'active' },
  avatar: String,
  wishlist: [String],
  addresses: [String], // Simple string array to handle "123 Maple St, Chicago, IL"
  // Fix paymentMethods schema - it should be an array of objects, not strings
  paymentMethods: [{
    type: { type: String }, // Note: wrapped in object because 'type' is reserved
    cardType: String,
    cardHolder: String,
    cardNumber: String,
    expiry: String,
    expiryDate: String,
    cvv: String
  }],
  resetToken: String,
  resetExpiry: String,
  lastPasswordChange: String,
  lastLogin: String,
  role: { type: String, default: 'user' },
  isAdmin: { type: Boolean, default: false },
  // Handle additional fields from newer users like U2051
  id: String,
  fullname: String,
  dateOfBirth: {
    day: Number,
    month: Number,
    year: Number
  },
  createdAt: String,
  loginAttempts: Number,
  accountVerified: Boolean,
  isActive: Boolean,
  // Keep original field names for compatibility
  firstName: String,
  lastName: String
}, {
  strict: false // This allows extra fields not defined in schema
});

const User = mongoose.model('User', userSchema);
module.exports = User;