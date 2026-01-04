// Seed data for users
const usersArray = require('../data/users.json');
const User = require('./user');

// Delete all existing users
User.deleteMany({})
    .then(() => {
        console.log('Current users are removed!');

        // Transform the JSON array into individual user documents
        const transformedUsers = usersArray.map(user => ({
            userId: user.userId,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            password: user.password,
            phone: user.phone,
            gender: user.gender,
            dob: user.dob ? new Date(user.dob) : null,
            status: user.status || 'active',
            avatar: user.avatar || null,
            addresses: user.addresses || [],
            paymentMethods: user.paymentMethods || [],
            role: user.role || 'user',
            isAdmin: user.isAdmin || false,
            createdAt: new Date(),
            updatedAt: new Date()
        }));

        // Insert the transformed users
        return User.insertMany(transformedUsers);
    })
    .then(() => {
        console.log('New users are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });