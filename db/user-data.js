// Seed data for users
const usersArray = require('../data/users.json');
const User = require('./user');

// Delete all existing users
User.deleteMany({})
    .then(() => {
        console.log('Current users are removed!');
        // Transform users to add _id field matching userId
        const transformedUsers = usersArray.map(user => ({
            _id: user.userId, // Use userId as the _id
            ...user
        }));
        return User.insertMany(transformedUsers);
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