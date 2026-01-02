const { mongoose } = require('./mongoose');

const userSchema = new mongoose.Schema({
    userId: Number,
    firstName: String,
    lastName: String,
    email: { type: String, unique: true },
    password: String,
    phone: Number,
    gender: String,
    dob: Date,
    status: { type: String, default: 'active' },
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
    role: { type: String, default: 'user' }
});

// Define the user data schema
const userDataSchema = new mongoose.Schema({
  users: {
    type: [userSchema],
    required: true,
  }
});

// Create the post data model
const User = mongoose.model('user', userDataSchema);
module.exports = User;