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

console.log('🔍 Attempting to connect to MongoDB...');
console.log('MongoDB URI:', MONGODB_URI);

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
            req.session.user.cart = userCart;
            console.log(`🛒 Cart synced for user ${req.session.user.username}: ${userCart.items.length} items`);
          } else {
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

// Routes - MUST BE AFTER ALL MIDDLEWARE SETUP BUT BEFORE ERROR HANDLERS
const indexRouter = require("./routes/index");
app.use("/", indexRouter);

const postsRoutes = require('./routes/post');
app.use('/posts', postsRoutes);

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
