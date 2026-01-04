const { mongoose } = require('./mongoose');

const adminSchema = new mongoose.Schema({
    id: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    username: { type: String, unique: true, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    category: { type: String, required: true },
    icon: { type: String },
    description: { type: String },
    image: { type: String },
    isAdmin: { type: Boolean, default: true }
});

const Admin = mongoose.model('Admin', adminSchema);
module.exports = Admin;
