// 1. Lib
const express = require("express");
const path = require("path");
const fs = require("fs");
const session = require("express-session");
const flash = require("connect-flash");
const { body } = require("express-validator");
// const cookieParser = require('cookie-parser');
require('dotenv').config()
const mongoose = require('mongoose');

const app = express();

// Middleware setup
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
// Serve data directory for AJAX fetches
app.use("/data", express.static("data"));
app.use(express.json());
// app.use(cookieParser());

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

// Middleware to sync cart data from carts.json to session
app.use((req, res, next) => {
  if (req.session.user) {
    const userId = req.session.user.userId || req.session.user.id;
    
    if (userId) {
      try {
        const cartsPath = './data/carts.json';
        if (fs.existsSync(cartsPath)) {
          const cartsData = JSON.parse(fs.readFileSync(cartsPath, 'utf8'));
          const userCart = cartsData.find(c => c.userId === userId);
          
          if (userCart) {
            // Update session cart with latest data from file
            req.session.user.cart = userCart;
            console.log(`🛒 Cart synced for user ${req.session.user.username}: ${userCart.items.length} items`);
          } else {
            // No cart found, initialize empty cart
            req.session.user.cart = { items: [] };
            console.log(`🛒 Empty cart initialized for user ${req.session.user.username}`);
          }
        }
      } catch (error) {
        console.error('Error syncing cart data:', error);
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

// Routes - MUST BE AFTER ALL MIDDLEWARE SETUP
const indexRouter = require("./routes/index");
app.use("/", indexRouter);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res.status(500).render("error", {
    error: "Internal Server Error",
    message: err.message,
  });
});

// 404 handler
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
