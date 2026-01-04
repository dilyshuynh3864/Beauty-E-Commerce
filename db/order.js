
const { mongoose } = require('./mongoose');

// Schema cho từng item trong order
const orderItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },   
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  subtotal: { type: Number, required: true }
});

// Schema cho shipping
const shippingSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  deliveryMethod: { type: String, required: true } 
});

// Schema cho payment
const paymentSchema = new mongoose.Schema({
  method: { type: String, required: true }, 
  status: { type: String, required: true }  
});

// Schema chính cho order
const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true }, 
  userId: { type: String, required: true },                
  orderDate: { type: Date, required: true },
  totalPrice: { type: Number, required: true },
  status: { type: String, required: true },               
  items: [orderItemSchema],
  shipping: shippingSchema,
  payment: paymentSchema
});

// Model
const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
