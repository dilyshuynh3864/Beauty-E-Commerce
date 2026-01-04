require("dotenv").config();
const mongoose = require('mongoose');
const MONGODB_URI = process.env.MONGODB_URI;
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((error) => console.log(error.message));

const productSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // Use string ID to match cart product_id
  productId: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  subCategory: { type: String },
  description: { type: String },
  ingredients: [String],
  skinTypes: [String],
  usage: { type: String },
  imageUrls: [String],
  price: { type: Number, required: true },
  discountPrice: { type: Number, default: null },
  stockQuantity: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  numberOfReviews: { type: Number, default: 0 },
  flags: [String],
  variants: [
    {
      variantId: String,
      name: String,
      price: Number,
      stockQuantity: Number,
    },
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Product = mongoose.model("Product", productSchema);
module.exports = { Product };

