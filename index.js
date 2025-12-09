// 1. Import the express library
const express = require("express");
const fs = require("fs");
const path = require("path");

// Load products data
const productsData = JSON.parse(fs.readFileSync(path.join(__dirname, "public/data/products.json"), "utf8"));

// In-memory cart storage (in production, use sessions/database)
let cart = [
  { productId: "P1000", quantity: 1 },
  { productId: "P1001", quantity: 2 }
];

// 2. Configuration - Create an instance of the express application
const app = express();

app.use(express.static("public"));
app.use(express.json()); // For parsing JSON bodies

app.set("view engine", "ejs");

// 3. Routing - Define a root route
app.get("/", (req, res) => {
  res.render("home-page");
});

app.get("/product", (req, res) => {
  res.render("product-page"); // renders views/product-page.ejs
});

app.get("/forum", (req, res) => {
  res.render("discussion-forum-page"); // renders views/discussion-forum-page.ejs
});

app.get("/discussion-page", (req, res) => {
  res.render("discussion-page"); // renders views/discussion-page.ejs
});

app.get("/cart", (req, res) => {
  // Get cart items with product details
  const cartItems = cart.map(cartItem => {
    const product = productsData.find(p => p.productId === cartItem.productId);
    return {
      ...product,
      quantity: cartItem.quantity
    };
  }).filter(item => item.productId); // Filter out items where product wasn't found
  
  res.render("cart-page", { cartItems }); // renders views/cart-page.ejs
});

// API routes for cart operations
app.post("/api/cart/update", (req, res) => {
  const { productId, quantity } = req.body;
  const cartItemIndex = cart.findIndex(item => item.productId === productId);
  
  if (cartItemIndex !== -1) {
    if (quantity > 0) {
      cart[cartItemIndex].quantity = quantity;
    } else {
      cart.splice(cartItemIndex, 1);
    }
  }
  
  res.json({ success: true });
});

app.delete("/api/cart/item/:productId", (req, res) => {
  const { productId } = req.params;
  cart = cart.filter(item => item.productId !== productId);
  res.json({ success: true });
});

app.delete("/api/cart/selected", (req, res) => {
  const { productIds } = req.body;
  cart = cart.filter(item => !productIds.includes(item.productId));
  res.json({ success: true });
});

app.get("/login", (req, res) => {
  res.render("login-page"); // renders views/login-page.ejs
});

app.get("/blog-profiles", (req, res) => {
  res.render("blog-profiles"); // renders views/blog-profiles.ejs
});

app.get("/blog-page", (req, res) => {
  res.render("blog-page"); // renders views/blog-page.ejs
});

app.get("/blog-content", (req, res) => {
  res.render("blog-content"); // renders views/blog-content.ejs
});

app.get("/account", (req, res) => {
  res.render("account-page"); // renders views/account-page.ejs
});

app.get("/purchase", (req, res) => {
  res.render("purchase-page"); // renders views/purchase-page.ejs
});

// 4. Start the server and listen on port 3000
app.listen(3000, () => {
  console.log("Server is running on http://localhost:3000");
});
