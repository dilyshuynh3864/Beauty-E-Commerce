
// Seed data for carts
const cart = require('../data/orders.json');
const Cart = require('./cart');

// Delete the collection if it exists
Order.collection
    .drop()
    .then(() => {
        console.log('Current orders are removed!');

        // Then insert data
        Order.insertMany(cart)
            .then(() => {
                console.log('New orders are saved!');
                process.exit();
            })
            .catch((error) => console.log(error.message));
    })
    .catch(() => console.log('Collection does not exist!'));