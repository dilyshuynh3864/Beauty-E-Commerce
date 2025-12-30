// To enable the .env
require('dotenv').config();

const mongoose = require('mongoose');

// Replace the placeholders with your MongoDB Atlas connection string details
// Change <sid> to your real student id, e.g., 2024b_final_v1234567
// const mongoUrl = "mongodb+srv://<username>:<password>@<host>/2024b_final_<sid>?retryWrites=true&w=majority&appName=Cluster0";
const MONGODB_URI = process.env.MONGODB_URI;

// Connect to MongoDB Atlas
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch((err) =>
    console.error('Error connecting to MongoDB Atlas', err)
  );

module.exports = { mongoose };