const path = require('path');
const fs = require("fs");

// Load carts data from JSON file
const cartsData = JSON.parse(fs.readFileSync(path.join("./data/carts.json"), "utf8"));
const productsData = JSON.parse(fs.readFileSync(path.join("./data/products.json"), "utf8"));

// Load users data
let usersData = [];
try {
    const usersPath = './data/users.json';
    if (fs.existsSync(usersPath)) {
        usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
        console.log(`✅ Loaded ${usersData.length} users in cart.js`);
    }
} catch (error) {
    console.error('❌ Error loading users.json in cart.js:', error);
    usersData = [];
}

// Helper function to save carts data
function saveCartsData() {
    try {
        const cartsPath = './data/carts.json';
        fs.writeFileSync(cartsPath, JSON.stringify(cartsData, null, 2));
        console.log('✅ Carts data saved successfully');
    } catch (error) {
        console.error('❌ Error saving carts data:', error);
    }
}

// Controller function to handle the '/cart' route
const findOrCreateUserCart = (userId) => {
    let userCart = cartsData.find(c => c.userId === userId);

    if (!userCart) {
        userCart = { userId, items: [] };
        cartsData.push(userCart);
    }
    return userCart;
};

exports.getCart = (req, res) => {
    const user = req.session.user;
    if (!user) {
        return res.render("cart-page", { cartItems: [], isAuthenticated: false });
    }

    const userCart = cartsData.find(c => c.userId === user.id) || { items: [] };

    let subtotal = 0;
    const shippingCost = 5.99;

    const cartItems = (userCart.items || []).map(cartItem => {
        const product = productsData.find(p => p.productId === cartItem.productId);

        if (product) {
            const price = product.price || 0;
            const itemSubtotal = price * cartItem.quantity;
            subtotal += itemSubtotal;

            return {
                ...product,
                quantity: cartItem.quantity,
                unitPrice: price.toFixed(2),
                totalPrice: itemSubtotal.toFixed(2),
            };
        }
        return null;
    }).filter(item => item);

    const totalAmount = subtotal + shippingCost;

    res.render("cart-page", {
        cartItems: cartItems,
        isAuthenticated: true,
        users: user,
        subtotal: subtotal.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
        totalAmount: totalAmount.toFixed(2)
    });
};

// API routes for cart operations /api/cart/update
exports.cartUpdate = (req, res) => {
    const user = req.session.user;
    if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

    const { productId, quantity } = req.body;

    let userCart = cartsData.find(c => c.userId === user.id);

    if (!userCart) {
        userCart = { userId: user.id, items: [] };
        cartsData.push(userCart);
    }

    const cartItems = userCart.items;
    const cartItemIndex = cartItems.findIndex(item => item.productId === productId);

    if (cartItemIndex !== -1) {
        if (quantity > 0) {
            cartItems[cartItemIndex].quantity = quantity;
        } else {
            cartItems.splice(cartItemIndex, 1); // Xóa nếu quantity = 0
        }
    } else if (quantity > 0) {
        cartItems.push({ productId, quantity });
    }

    saveCartsData();

    res.json({ success: true, totalItems: cartItems.length });
};

// API route to remove a single item from cart /api/cart/item/:productId
exports.deleteCartItem = (req, res) => {
    const user = req.session.user;
    if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

    const { productId } = req.params;

    const userCart = findOrCreateUserCart(user.id);

    const initialLength = userCart.items.length;
    userCart.items = userCart.items.filter(item => item.productId !== productId);

    if (userCart.items.length < initialLength) {
        saveCartsData();
        return res.json({ success: true, message: "Item removed" });
    }

    res.status(404).json({ success: false, error: "Item not found in cart." });
};

// API route to remove selected items from cart /api/cart/selected
exports.deleteSelectedCartItems = (req, res) => {
    const user = req.session.user;
    if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

    const { productIds } = req.body;

    if (!Array.isArray(productIds)) {
        return res.status(400).json({ success: false, error: "productIds must be an array." });
    }

    const userCart = findOrCreateUserCart(user.id);
    const initialLength = userCart.items.length;

    userCart.items = userCart.items.filter(item => !productIds.includes(item.productId));

    if (userCart.items.length < initialLength) {
        saveCartsData();
        return res.json({ success: true, message: "Selected items removed." });
    }

    res.status(404).json({ success: false, error: "No items were removed." });
};

// API route to add item to cart /api/cart/add
exports.addToCart = (req, res) => {
    const user = req.session.user;
    if (!user) return res.status(401).json({ success: false, error: "Unauthorized. Please login first." });

    const { productId } = req.body;

    if (!productId) {
        return res.status(400).json({ success: false, error: "Product ID is required." });
    }

    // Find the product to verify it exists
    const product = productsData.find(p => p.productId === productId);
    if (!product) {
        return res.status(404).json({ success: false, error: "Product not found." });
    }

    let userCart = cartsData.find(c => c.userId === user.id);

    if (!userCart) {
        // Create new cart for user
        const newCartId = `C${8000 + cartsData.length}`;
        userCart = {
            cartId: newCartId,
            userId: user.id,
            dateAdded: new Date().toISOString().replace('T', ' ').substring(0, 19),
            items: []
        };
        cartsData.push(userCart);
    }

    const cartItems = userCart.items;
    const cartItemIndex = cartItems.findIndex(item => item.productId === productId);

    if (cartItemIndex !== -1) {
        // Product already in cart, increase quantity
        cartItems[cartItemIndex].quantity += 1;
    } else {
        // Add new item to cart
        cartItems.push({
            productId: productId,
            quantity: 1,
            price: product.price
        });
    }

    saveCartsData();

    res.json({
        success: true,
        message: "Product added to cart successfully!",
        totalItems: cartItems.length,
        cartItemCount: cartItems.reduce((sum, item) => sum + item.quantity, 0)
    });
};

// Controller function to handle the '/purchase' route 
exports.getPurchase = (req, res) => {
    const isAuthenticated = req.session && req.session.user;
    const currentUser = isAuthenticated ? req.session.user : null;

    let totalAmount = 0;
    let subtotal = 0;
    let shippingCost = 5.99;
    let userPaymentMethods = [];
    let fullUserData = null;
    let purchaseItems = [];

    // Check if this is a direct "Buy Now" purchase
    const { productId, quantity, buyNow } = req.query;

    if (isAuthenticated && currentUser) {
        fullUserData = usersData.find(u =>
            u.userId === currentUser.id ||
            u.id === currentUser.id ||
            u.username === currentUser.username ||
            u.email === currentUser.email
        );

        console.log('🔍 Found full user data:', fullUserData ? fullUserData.username : 'not found');

        if (fullUserData) {
            console.log('🔍 Full user object:', JSON.stringify({
                userId: fullUserData.userId,
                username: fullUserData.username,
                hasPaymentMethods: !!fullUserData.paymentMethods,
                paymentMethodsCount: fullUserData.paymentMethods ? fullUserData.paymentMethods.length : 0
            }));

            if (fullUserData.paymentMethods && Array.isArray(fullUserData.paymentMethods)) {
                userPaymentMethods = fullUserData.paymentMethods;
                console.log('✅ Loaded payment methods:', userPaymentMethods.length);
            } else {
                console.log('⚠️ No paymentMethods array found on user object');
            }

            // Handle "Buy Now" - show only the selected product
            if (buyNow === 'true' && productId) {
                const product = productsData.find(p => p.productId === productId);
                if (product) {
                    const itemQuantity = parseInt(quantity) || 1;
                    purchaseItems = [{
                        ...product,
                        quantity: itemQuantity,
                        unitPrice: product.price.toFixed(2),
                        totalPrice: (product.price * itemQuantity).toFixed(2)
                    }];
                    subtotal = product.price * itemQuantity;
                }
            } else {
                // Regular checkout - show all cart items
                const userId = fullUserData.userId || fullUserData.id;
                const userCart = findOrCreateUserCart(userId);

                purchaseItems = userCart.items.map(item => {
                    const product = productsData.find(p => p.productId === item.productId);
                    if (product) {
                        return {
                            ...product,
                            quantity: item.quantity,
                            unitPrice: product.price.toFixed(2),
                            totalPrice: (product.price * item.quantity).toFixed(2)
                        };
                    }
                    return null;
                }).filter(item => item !== null);

                subtotal = userCart.items.reduce((sum, item) => {
                    const product = productsData.find(p => p.productId === item.productId);
                    return sum + (item.quantity * (product ? product.price : 0));
                }, 0);
            }

            totalAmount = subtotal + shippingCost;
        }
    }

    console.log('User payment methods:', userPaymentMethods.length);
    console.log('Purchase items:', purchaseItems.length);

    res.render("purchase-page", {
        isAuthenticated: isAuthenticated,
        users: fullUserData || currentUser,
        totalAmount: totalAmount || 0,
        subtotal: subtotal,
        shippingCost: shippingCost,
        userPaymentData: userPaymentMethods,
        safeBaseTotal: subtotal,
        defaultShippingPrice: shippingCost,
        purchaseItems: purchaseItems,
        isBuyNow: buyNow === 'true'
    });
};