// Seed data for users
const usersArray = require('../data/users.json');
const User = require('./user');

// Delete all existing users
User.deleteMany({})
    .then(() => {
        console.log('Current users are removed!');
        return User.insertMany(usersArray);
    })
    .then(() => {
        console.log('New users are saved!');
        console.log(`✅ Successfully saved ${usersArray.length} users to database`);
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        console.error('Full error:', error);
        process.exit(1);
    });