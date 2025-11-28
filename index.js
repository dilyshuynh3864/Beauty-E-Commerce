// 1. Import the express library
const express = require("express");

// 2. Create an instance of the express application
const app = express();

app.use(express.static("public"));

app.set("view engine", "ejs");

// 3. Define a root route
app.get("/", (req, res) => {
  res.render("home-page");
});

app.get("/product", (req, res) => {
  res.render("product-page"); // renders views/product-page.ejs
});

app.get("/discussion", (req, res) => {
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

app.get("/blog", (req, res) => {
  res.render("blog-profiles"); // renders views/blog-profiles.ejs
});

app.get("/account", (req, res) => {
  res.render("account-page"); // renders views/account-page.ejs
});

// 4. Start the server and listen on port 3000
app.listen(3000, () => {
  console.log("Server is running on http://localhost:3000");
  //   console.log("Available routes:");
  //   console.log("- Home: http://localhost:3000/");
  //   console.log("- Product: http://localhost:3000/product");
  //   console.log("- Discussion: http://localhost:3000/discussion");
  //   console.log("- Cart: http://localhost:3000/cart");
});
