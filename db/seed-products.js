require("dotenv").config();
const mongoose = require("mongoose");
const productsArray = require("../data/products.json");
const { Product } = require("./product");

const MONGODB_URI = process.env.MONGODB_URI;

async function seedProducts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Delete all existing products
    const deleteResult = await Product.deleteMany({});
    console.log(`🗑️  Deleted ${deleteResult.deletedCount} existing products`);

    // Transform the JSON array into individual product documents
    const transformedProducts = productsArray.map((product) => ({
      productId: product.productId,
      name: product.name,
      category: product.category,
      subCategory: product.subCategory || "",
      description: product.description || "",
      ingredients: product.ingredients || [],
      skinTypes: product.skinTypes || [],
      usage: product.usage || "",
      imageUrls: product.imageUrls || [],
      price: product.price || 0,
      discountPrice: product.discountPrice || null,
      stockQuantity: product.stockQuantity || 0,
      averageRating: product.averageRating || 0,
      numberOfReviews: product.numberOfReviews || 0,
      flags: product.flags || [],
      variants: (product.variants || []).map((variant) => ({
        variantId: variant.variantId || "",
        name: variant.name || "",
        price: variant.price || 0,
        stockQuantity: variant.stockQuantity || 0,
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    // Insert the transformed products
    const insertResult = await Product.insertMany(transformedProducts);
    console.log(`✅ Inserted ${insertResult.length} products into MongoDB`);
    console.log("🎉 Product seeding completed successfully!");

    // Disconnect from MongoDB
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding products:", error.message);
    process.exit(1);
  }
}

seedProducts();
