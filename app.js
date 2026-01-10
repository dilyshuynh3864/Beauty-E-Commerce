// 1. Lib
const express = require("express");
const path = require("path");
const fs = require("fs");
const session = require("express-session");
const flash = require("connect-flash");
const { body } = require("express-validator");
require('dotenv').config()
const mongoose = require('mongoose');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI;

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB successfully');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
    console.error('Make sure MongoDB is running and the connection string is correct');
  });

const app = express();

// Middleware setup
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
// Serve data directory for AJAX fetches
app.use("/data", express.static("data"));
app.use(express.json());

// Session configuration - MUST BE BEFORE ROUTES
app.use(
  session({
    secret: "your-secret-key-change-this-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);

// Flash middleware - MUST BE AFTER SESSION
app.use(flash());

// Middleware to sync cart data from database to session
app.use(async (req, res, next) => {
  if (req.session.user) {
    const userId = req.session.user.userId || req.session.user.id;

    if (userId) {
      try {
        const Cart = require('./db/cart');
        const { Product } = require('./db/product');
        const userCart = await Cart.findOne({ user_id: userId });

        if (userCart && userCart.items && userCart.items.length > 0) {
          // Validate that cart items reference existing products. Remove any
          // items that point to products that no longer exist.
          try {
            const items = userCart.items || [];
            const productIdStrings = items.map(i => i.product_id).filter(Boolean);

            // Separate possible ObjectId strings from productId-style strings
            const mongoose = require('mongoose');
            const objectIds = productIdStrings
              .filter(id => mongoose.Types.ObjectId.isValid(id))
              .map(id => mongoose.Types.ObjectId(id));

            const productQuery = [];
            if (productIdStrings.length > 0) productQuery.push({ productId: { $in: productIdStrings } });
            if (objectIds.length > 0) productQuery.push({ _id: { $in: objectIds } });

            let existingProducts = [];
            if (productQuery.length > 0) {
              existingProducts = await Product.find({ $or: productQuery });
            }

            const existingProductIdSet = new Set();
            existingProducts.forEach(p => {
              if (p.productId) existingProductIdSet.add(String(p.productId));
              if (p._id) existingProductIdSet.add(String(p._id));
            });

            const cleanedItems = items.filter(i => existingProductIdSet.has(String(i.product_id)));

            if (cleanedItems.length !== items.length) {
              userCart.items = cleanedItems;
              await userCart.save();
            }

            req.session.user.cart = userCart;
            try {
              const totalQty = (userCart.items || []).reduce((s, it) => s + (it.quantity || 0), 0);
              console.log(`Session cart synced for user ${userId}: items=${userCart.items.length}, totalQuantity=${totalQty}`);
            } catch (logErr) {
              console.log('Session cart synced (failed to compute totals)');
            }
          } catch (innerErr) {
            console.error('Error validating cart items against products:', innerErr);
            req.session.user.cart = userCart;
          }
        } else {
          req.session.user.cart = { items: [] };
        }
      } catch (error) {
        console.error('Error syncing cart data from database:', error);
        req.session.user.cart = { items: [] };
      }
    }
  }
  next();
});

// Global middleware to make session data available in templates
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.messages = {
    success: req.flash("success"),
    error: req.flash("error"),
  };
  next();
});

// Routes - MUST BE AFTER ALL MIDDLEWARE SETUP BUT BEFORE ERROR HANDLERS
const indexRouter = require("./routes/index");
const forumRoutes = require('./routes/forum');
app.use("/", indexRouter);
app.use('/forum', forumRoutes);

// Error handling middleware - MUST BE AFTER ALL ROUTES
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res.status(500).render("error", {
    error: "Internal Server Error",
    message: err.message,
  });
});

// 404 handler - MUST BE LAST
app.use((req, res) => {
  res.status(404).render("404", {
    error: "Page Not Found",
    url: req.originalUrl,
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
