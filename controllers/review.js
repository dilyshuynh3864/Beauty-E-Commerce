const path = require('path');
const fs = require("fs");

// Controller function to handle the '/' route for home page
exports.getHome = (req, res) => {
    res.render("home-page");
};