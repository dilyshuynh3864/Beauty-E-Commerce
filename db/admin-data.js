// Seed data for admins
require('dotenv').config();
const admins = require('../data/admins.json');
const Admin = require('./admin');

// Delete all existing admins and insert new ones
Admin.deleteMany({})
    .then(() => {
        console.log('Current admins are removed!');
        return Admin.insertMany(admins);
    })
    .then(() => {
        console.log('New admins are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });
