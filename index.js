// 1. Import the express library
const express = require("express");
// const data = require("./data/data.json");

// 2. Configuration - Create an instance of the express application
const app = express();

app.use(express.static("public"));

app.set("view engine", "ejs");

// 3. Routing - Define a root route
app.get("/", (req, res) => {
  res.render("home-page");
});

app.get("/product", (req, res) => {
  res.render("product-page"); // renders views/product-page.ejs
});

app.get("/discussion-forum", (req, res) => {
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
