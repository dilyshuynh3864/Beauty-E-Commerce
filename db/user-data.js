// Seed data for posts
const users = require('../data/users.json');
const User = require('./user');

// Delete the collection if it exists
User.collection
    .drop()
    .then(() => {
        console.log('Current users are removed!');

        // Then insert data
        User.insertMany(users)
            .then(() => {
                console.log('New users are saved!');
                process.exit();
            })
            .catch((error) => console.log(error.message));
    })
    .catch(() => console.log('Collection does not exist!'));