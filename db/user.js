const { mongoose } = require('./mongoose');

// Define the user schema for individual user documents
const userSchema = new mongoose.Schema({
  userId: { type: String, unique: true, required: true },
  username: { type: String, required: true },
  firstName: String,
  lastName: String,
  email: { type: String, unique: true },
  password: String,
  phone: String,
  gender: String,
  dob: Date,
  status: { type: String, default: 'active' },
  avatar: String,
  addresses: [
    {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  ],
  paymentMethods: [
    {
      cardType: String,
      cardNumber: String,
      expiryDate: String,
      cardHolderName: String
    }
  ],
  role: { type: String, default: 'user' },
  isAdmin: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Create the User model directly from individual users
const User = mongoose.model('User', userSchema);
module.exports = User;