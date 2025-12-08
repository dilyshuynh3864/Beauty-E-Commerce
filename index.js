// 1. Import the express library
const express = require("express");
// const data = require("/data/data.json");

// 2. Configuration - Create an instance of the express application
const app = express();

const fs = require("fs");
const path = require("path");
app.use(express.static("public"));
// API endpoint for paginated products
app.get("/api/products", (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const limit = parseInt(req.query.limit) || 12;
  const productsPath = path.join(__dirname, "public/data/products.json");
  console.log(
    "[API] /api/products called. Path:",
    productsPath,
    "Offset:",
    offset,
    "Limit:",
    limit
  );
  fs.readFile(productsPath, "utf8", (err, data) => {
    if (err) {
      console.error("[API] Failed to load products.json", err);
      return res.status(500).json({ error: "Failed to load products" });
    }
    let products = [];
    try {
      products = JSON.parse(data);
      console.log(`[API] Loaded ${products.length} products from JSON.`);
    } catch (e) {
      console.error("[API] Invalid products data", e);
      return res.status(500).json({ error: "Invalid products data" });
    }
    const paginated = products.slice(offset, offset + limit);
    console.log(
      `[API] Returning ${paginated.length} products (offset ${offset}, limit ${limit})`
    );
    res.json({
      products: paginated,
      hasMore: offset + limit < products.length,
    });
  });
});

app.set("view engine", "ejs");

// 3. Routing - Define a root route
app.get("/", (req, res) => {
  res.render("home-page");
});

app.get("/review", (req, res) => {
  res.render("review-page"); // renders views/product-page.ejs
});

app.get("/forum", (req, res) => {
  res.render("discussion-forum-page"); // renders views/discussion-forum-page.ejs
});

app.get("/discussion-page", (req, res) => {
  res.render("discussion-page"); // renders views/discussion-page.ejs
});

app.get("/cart", (req, res) => {
  res.render("cart-page"); // renders views/cart-page.ejs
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
