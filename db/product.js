require("dotenv").config();
const mongoose = require("mongoose");
const MONGODB_URI = process.env.MONGODB_URI;
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((error) => console.log(error.message));

const productSchema = new mongoose.Schema({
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

// Helper: fetch by app productId (e.g., "P1000") or Mongo ObjectId
async function getProductByAnyId(id) {
  if (!id) return null;
  // Try string productId first
  const byProductId = await Product.findOne({ productId: id });
  if (byProductId) return byProductId;
  // Fallback only if id looks like a valid ObjectId
  if (mongoose.Types.ObjectId.isValid(id)) {
    return await Product.findById(id);
  }
  return null;
}

module.exports = { Product, getProductByAnyId };
