
 
const { mongoose } = require('./mongoose');

// Define the cart item schema
const cartItemSchema = new mongoose.Schema({
    product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 }
});

// Define the cart schema
const cartSchema = new mongoose.Schema({
    cartId: { type: String, required: true, unique: true },
    user_id: { type: String, required: true, unique: true },
    dateAdded: { type: Date, default: Date.now },
    items: [cartItemSchema],
});

// Create the cart model
const Cart = mongoose.model('Cart', cartSchema);

module.exports = Cart;

