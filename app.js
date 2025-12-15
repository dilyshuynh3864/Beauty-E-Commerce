// 1. Lib
const express = require('express');
const path = require('path');
const fs = require("fs");
const session = require("express-session");
const flash = require("connect-flash");
const { body } = require("express-validator");
const methodOverride = require('method-override');
// const cookieParser = require('cookie-parser');
require('dotenv').config()

const app = express();

// View engine setup - FIRST
app.set("view engine", "ejs");

// Body parsing middleware - MUST BE BEFORE ROUTES
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // Critical for API routes

// Static files
app.use(express.static("public"));

// Session configuration - MUST BE BEFORE ROUTES
app.use(session({
    secret: 'your-secret-key-change-this-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Set to true in production with HTTPS
        maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    }
}));

// Flash middleware - MUST BE AFTER SESSION
app.use(flash());

// Global middleware to make session data available in templates
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.messages = {
        success: req.flash('success'),
        error: req.flash('error')
    };
    next();
});

// Make user session available to all views
app.use((req, res, next) => {
    res.locals.user = req.session && req.session.user ? req.session.user : null;
    next();
});

// Routes - MUST BE AFTER ALL MIDDLEWARE SETUP
const indexRouter = require('./routes/index');
app.use("/", indexRouter);

// Error handling middleware
// app.use((err, req, res, next) => {
//     console.error('Server Error:', err);
//     res.status(500).render('error', {
//         error: 'Internal Server Error',
//         message: err.message
//     });
// });

// 404 handler
// app.use((req, res) => {
//     res.status(404).render('404', {
//         error: 'Page Not Found',
//         url: req.originalUrl
//     });
// });

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});