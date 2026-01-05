const Cart = require('../db/cart');
const { Product, getProductByAnyId } = require('../db/product');

// Controller function to handle the '/cart' route

exports.getCart = async (req, res) => {
    try {
        const user = req.session.user;
        if (!user) {
            return res.render("cart-page", { cartItems: [], isAuthenticated: false });
        }

        // Use same user ID logic as middleware
        const userId = user.userId || user.id;
        console.log('🛒 getCart: Loading cart for user:', user.username, 'with ID:', userId);

        // Load user's cart from database
        const userCart = await Cart.findOne({ user_id: userId });
        
        console.log('🛒 getCart: userCart found:', !!userCart);
        console.log('🛒 getCart: userCart._id:', userCart?._id);
        console.log('🛒 getCart: userCart.user_id:', userCart?.user_id);
        console.log('🛒 getCart: userCart.items:', userCart?.items);
        console.log('🛒 getCart: items length:', userCart?.items?.length || 0);

        if (!userCart || !userCart.items || userCart.items.length === 0) {
            console.log('🛒 getCart: Cart is empty, rendering empty cart page');
            return res.render("cart-page", { 
                cartItems: [], 
                isAuthenticated: true, 
                users: user,
                subtotal: '0.00',
                shippingCost: '5.99',
                totalAmount: '5.99'
            });
        }

        let subtotal = 0;
        const shippingCost = 5.99;

        // Get all products for lookup
        const products = await Product.find({});

        const cartItems = (userCart.items || []).map(cartItem => {
            const product = products.find(p =>
                p.productId === cartItem.product_id || (p._id && p._id.toString() === cartItem.product_id)
            );

            if (product) {
                const price = product.price || 0;
                const itemSubtotal = price * cartItem.quantity;
                subtotal += itemSubtotal;

                return {
                    ...product.toJSON(),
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
    } catch (error) {
        console.error("Error loading cart:", error);
        res.status(500).render("error", { message: "Failed to load cart" });
    }
};

// API routes for cart operations /api/cart/update
exports.cartUpdate = async (req, res) => {
    try {
        const user = req.session.user;
        if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { productId, quantity } = req.body;

        // Use same user ID logic as middleware
        const userId = user.userId || user.id;

        // Find or create user's cart
        let userCart = await Cart.findOne({ user_id: userId });

        if (!userCart) {
            userCart = new Cart({
                cartId: `C${Date.now()}`, // Generate a unique cart ID
                user_id: userId,
                items: []
            });
        }

        const cartItems = userCart.items;
        const cartItemIndex = cartItems.findIndex(item => item.product_id === productId);

        if (cartItemIndex !== -1) {
            if (quantity > 0) {
                cartItems[cartItemIndex].quantity = quantity;
            } else {
                cartItems.splice(cartItemIndex, 1); // Remove if quantity = 0
            }
        } else if (quantity > 0) {
            cartItems.push({ product_id: productId, quantity });
        }

        await userCart.save();
        res.json({ success: true, totalItems: cartItems.length });
    } catch (error) {
        console.error("Error updating cart:", error);
        res.status(500).json({ success: false, error: "Failed to update cart" });
    }
};

// API route to remove a single item from cart /api/cart/item/:productId
exports.deleteCartItem = async (req, res) => {
    try {
        const user = req.session.user;
        if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { productId } = req.params;

        // Use same user ID logic as middleware
        const userId = user.userId || user.id;
        const userCart = await Cart.findOne({ user_id: userId });

        if (!userCart) {
            return res.status(404).json({ success: false, error: "Cart not found" });
        }

        const initialLength = userCart.items.length;
        userCart.items = userCart.items.filter(item => item.product_id !== productId);

        if (userCart.items.length < initialLength) {
            await userCart.save();
            return res.json({ success: true, message: "Item removed" });
        }

        res.status(404).json({ success: false, error: "Item not found in cart." });
    } catch (error) {
        console.error("Error deleting cart item:", error);
        res.status(500).json({ success: false, error: "Failed to delete item" });
    }
};

// API route to remove selected items from cart /api/cart/selected
exports.deleteSelectedCartItems = async (req, res) => {
    try {
        const user = req.session.user;
        if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { productIds } = req.body;

        if (!Array.isArray(productIds)) {
            return res.status(400).json({ success: false, error: "productIds must be an array." });
        }

        // Use same user ID logic as middleware
        const userId = user.userId || user.id;
        const userCart = await Cart.findOne({ user_id: userId });

        if (!userCart) {
            return res.status(404).json({ success: false, error: "Cart not found" });
        }

        const initialLength = userCart.items.length;
        userCart.items = userCart.items.filter(item => !productIds.includes(item.product_id));

        if (userCart.items.length < initialLength) {
            await userCart.save();
            return res.json({ success: true, message: "Selected items removed." });
        }

        res.status(404).json({ success: false, error: "No items were removed." });
    } catch (error) {
        console.error("Error deleting selected cart items:", error);
        res.status(500).json({ success: false, error: "Failed to delete items" });
    }
};

// API route to add item to cart /api/cart/add
exports.addToCart = async (req, res) => {
    try {
        const user = req.session.user;
        if (!user) return res.status(401).json({ success: false, error: "Unauthorized. Please login first." });

        const { productId } = req.body;

        if (!productId) {
            return res.status(400).json({ success: false, error: "Product ID is required." });
        }

        // Find the product to verify it exists using centralized helper
        console.log('🛒 addToCart: incoming productId =', productId);
        const product = await getProductByAnyId(productId);
        console.log('🛒 addToCart: product found =', !!product);
        if (!product) {
            return res.status(404).json({ success: false, error: "Product not found." });
        }

        // Find or create user's cart
        const userId = user.userId || user.id;
        let userCart = await Cart.findOne({ user_id: userId });

        if (!userCart) {
            userCart = new Cart({
                cartId: `C${Date.now()}`, // Generate unique cart ID
                user_id: userId,
                items: []
            });
        }

        const cartItems = userCart.items;
        const cartItemIndex = cartItems.findIndex(item => item.product_id === productId);

        if (cartItemIndex !== -1) {
            // Product already in cart, increase quantity
            cartItems[cartItemIndex].quantity += 1;
        } else {
            // Add new item to cart
            cartItems.push({
                product_id: productId,
                quantity: 1,
                price: product.price
            });
        }

        await userCart.save();

        res.json({
            success: true,
            message: "Product added to cart successfully!",
            totalItems: cartItems.length,
            cartItemCount: cartItems.reduce((sum, item) => sum + item.quantity, 0)
        });
    } catch (error) {
        console.error("Error adding to cart:", error);
        res.status(500).json({ success: false, error: "Failed to add item to cart" });
    }
};

// Controller function to handle the '/purchase' route
exports.getPurchase = async (req, res) => {
    try {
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
            // Load user data from database
            const User = require('../db/user');
            const userId = currentUser.userId || currentUser.id;
            fullUserData = await User.findOne({
                $or: [
                    { userId: userId },
                    { _id: userId },
                    { username: currentUser.username },
                    { email: currentUser.email }
                ]
            });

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
                    const product = await getProductByAnyId(productId);
                    if (product) {
                        const itemQuantity = parseInt(quantity) || 1;
                        purchaseItems = [{
                            ...product.toJSON(),
                            quantity: itemQuantity,
                            unitPrice: product.price.toFixed(2),
                            totalPrice: (product.price * itemQuantity).toFixed(2)
                        }];
                        subtotal = product.price * itemQuantity;
                    }
                } else {
                    // Regular checkout - show all cart items
                    const userId = currentUser.userId || currentUser.id;
                    const userCart = await Cart.findOne({ user_id: userId });

                    if (userCart && userCart.items.length > 0) {
                        // Get all products for lookup
                        const products = await Product.find({});

                        purchaseItems = userCart.items.map(item => {
                            const product = products.find(p =>
                                p.productId === item.product_id || (p._id && p._id.toString() === item.product_id)
                            );
                            if (product) {
                                return {
                                    ...product.toJSON(),
                                    quantity: item.quantity,
                                    unitPrice: product.price.toFixed(2),
                                    totalPrice: (product.price * item.quantity).toFixed(2)
                                };
                            }
                            return null;
                        }).filter(item => item !== null);

                        subtotal = userCart.items.reduce((sum, item) => {
                            const product = products.find(p =>
                                p.productId === item.product_id || (p._id && p._id.toString() === item.product_id)
                            );
                            return sum + (item.quantity * (product ? product.price : 0));
                        }, 0);
                    }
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
    } catch (error) {
        console.error("Error loading purchase page:", error);
        res.status(500).render("error", { message: "Failed to load purchase page" });
    }
};
