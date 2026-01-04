
// Seed data for carts
const cart = require('../data/carts.json');
const Cart = require('./cart');

// Delete the collection if it exists
Cart.collection
    .drop()
    .then(() => {
        console.log('Current carts are removed!');

        // Then insert data
        Cart.insertMany(cart)
            .then(() => {
                console.log('New carts are saved!');
                process.exit();
            })
            .catch((error) => console.log(error.message));
    })
    .catch(() => console.log('Collection does not exist!'));