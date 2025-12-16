const path = require("path");
const fs = require("fs");

// Controller function to handle the '/review' route
exports.getReviewPage = (req, res) => {
  const productsPath = path.join(__dirname, "../data/products.json");
  const reviewsPath = path.join(__dirname, "../data/reviews.json");
  fs.readFile(productsPath, "utf8", (err, productsData) => {
    if (err) {
      console.log("Error loading products:", err);
      return res.status(500).render("error", { error: err });
    }
    let products = [];
    try {
      products = JSON.parse(productsData);
    } catch (e) {
      console.log("Error parsing products:", e);
      return res.status(500).render("error", { error: e });
    }
    fs.readFile(reviewsPath, "utf8", (err, reviewsData) => {
      if (err) {
        console.log("Error loading reviews:", err);
        return res.status(500).render("error", { error: err });
      }
      let reviews = [];
      try {
        reviews = JSON.parse(reviewsData);
      } catch (e) {
        console.log("Error parsing reviews:", e);
        return res.status(500).render("error", { error: e });
      }
      res.render("review-page", { products, reviews });
    });
  });
};

// Controller function to handle the '/' route for home page
exports.getHome = (req, res) => {
  const productsPath = path.join(__dirname, "../data/products.json");
  fs.readFile(productsPath, "utf8", (err, data) => {
    if (err) {
      console.log("Error loading products:", err);
      return res.status(500).render("error", { error: err });
    }
    let products = [];
    try {
      products = JSON.parse(data);
    } catch (e) {
      console.log("Error parsing products:", e);
      return res.status(500).render("error", { error: e });
    }
    console.log("Rendering home-page with products:", products.length);
    res.render("home-page", { products });
  });
};
