// Test route for purchase page with logged-in user
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static('public'));

// ----------------------------------------------------
// Route 1: Logged-in User Test
// ----------------------------------------------------
app.get('/test-purchase', (req, res) => {
    try {
        const usersData = JSON.parse(fs.readFileSync(path.join(__dirname, 'public/data/users.json'), 'utf8'));
        const userIndex = parseInt(req.query.user) || 0;
        
        let testUser;
        if (userIndex >= 0 && userIndex < usersData.length) {
            testUser = usersData[userIndex];
        } else {
            testUser = usersData.find(user => 
                user.userId && user.username && user.addresses && user.addresses.length > 0
            ) || usersData[0];
        }

        // Dữ liệu TEST (Bao gồm users và isAuthenticated)
        const testData = {
            users: testUser, // Users data
            cart: {
                cartId: 'TEST_CART_001',
                items: [ /* ... items data ... */ ],
                subtotal: 118.55 // 🛑 Dữ liệu Subtotal quan trọng cho JS!
            },
            shippingOptions: [ /* ... shipping options ... */ ],
            selectedShipping: 'standard',
            discountTotal: 0,
            tax: 11.86,
            totalAmount: 136.40,
            isAuthenticated: true
        };

        console.log('Test user loaded:', { userId: testUser.userId, username: testUser.username });

        // 🛑 FIX: Truyền toàn bộ đối tượng testData để template có đủ thông tin
        res.render('purchase-page', testData);
        
    } catch (error) {
        console.error('Error loading test data:', error);
        res.status(500).send('Error loading test data: ' + error.message);
    }
});

// ----------------------------------------------------
// Route 2: Guest User Test
// ----------------------------------------------------
app.get('/test-purchase-guest', (req, res) => {
    const testData = {
        users: null, // 🛑 user is NULL
        cart: {
            cartId: 'GUEST_CART_001',
            items: [ /* ... items data ... */ ],
            subtotal: 18.66 // 🛑 Dữ liệu Subtotal
        },
        shippingOptions: [ /* ... (cần thêm vào nếu template sử dụng) ... */ ],
        totalAmount: 25.64,
        isAuthenticated: false // 🛑 isAuthenticated is FALSE
    };

    // 🛑 FIX: Truyền toàn bộ đối tượng testData.
    res.render('purchase-page', testData);
});

// ----------------------------------------------------
// Route 3: User Browser (Không đổi)
// ----------------------------------------------------
app.get('/test-users', (req, res) => {
    try {
        // ... (HTML generation code) ...
        const usersData = JSON.parse(fs.readFileSync(path.join(__dirname, 'public/data/users.json'), 'utf8'));
        // ... (HTML generation code) ...
        res.send(html);
    } catch (error) {
        res.status(500).send('Error loading users: ' + error.message);
    }
});


// Start test server
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Test server running on http://localhost:${PORT}`);
    console.log('Test routes:');
    console.log(`- User browser: http://localhost:${PORT}/test-users`);
    console.log(`- Logged-in user: http://localhost:${PORT}/test-purchase`);
    console.log(`- Guest user: http://localhost:${PORT}/test-purchase-guest`);
    console.log(`- Specific user: http://localhost:${PORT}/test-purchase?user=INDEX`);
});

module.exports = app;