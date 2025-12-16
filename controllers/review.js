const path = require("path");
const fs = require("fs");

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
