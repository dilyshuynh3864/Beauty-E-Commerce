// Seed data for products
const productsArray = require("../data/products.json");
const { Product } = require("./product");

// Delete all existing products
Product.deleteMany({})
  .then(() => {
    console.log("Current products are removed!");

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
    return Product.insertMany(transformedProducts);
  })
  .then(() => {
    console.log("New products are saved!");
    process.exit();
  })
  .catch((error) => {
    console.log("Error:", error.message);
    process.exit(1);
  });
