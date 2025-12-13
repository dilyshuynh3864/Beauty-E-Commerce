const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static('public'));

// GET /test-cart?user=INDEX
app.get('/test-cart', (req, res) => {
  try {
    const users = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/users.json'), 'utf8'));
    const carts = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/carts.json'), 'utf8'));
    const products = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/products.json'), 'utf8'));

    const idx = Number.parseInt(req.query.user) || 0;
    const user = users[idx];
    if (!user || !user.userId) return res.status(404).send('User not found or missing userId');

    const cart = carts.find(c => c && c.userId === user.userId) || { cartId: `NO_CART_${user.userId}`, userId: user.userId, items: [] };

    // Quick lookup map: productId -> product
    const productById = new Map(Array.isArray(products) ? products.map(p => [p.productId || p.id, p]) : []);

    const cartItems = Array.isArray(cart.items) ? cart.items.map(it => {
      const pid = it.productId || it.id;
      const prod = pid ? productById.get(pid) : null;
      const quantity = it.quantity ?? it.qty ?? 1;
      const price = it.price ?? it.unitPrice ?? (prod?.price ?? 0);
      const imageUrls = it.imageUrls || (it.imageUrl ? [it.imageUrl] : (prod?.imageUrls || (prod?.imageUrl ? [prod.imageUrl] : ['/images/placeholder.png'])));

      return {
        productId: pid || `P-${Math.random().toString(36).slice(2,7)}`,
        name: it.name || prod?.name || 'Unknown Product',
        imageUrls,
        quantity,
        price
      };
    }) : [];

    let subtotal = 0;
    const DEFAULT_SHIPPING_COST = 5.99; // Giả định
    const finalCartItems = cartItems.map(item => {
    const itemSubtotal = item.price * item.quantity;
    subtotal += itemSubtotal;
    
    return {
        ...item,
        unitPrice: item.price.toFixed(2),
        totalPrice: itemSubtotal.toFixed(2)
    };
});

const totalAmount = subtotal + DEFAULT_SHIPPING_COST;

res.render('cart-page', {
    users: user,
    isAuthenticated: true,
    cartItems: finalCartItems, // Sử dụng finalCartItems đã làm giàu
    subtotal: subtotal.toFixed(2),
    shippingCost: DEFAULT_SHIPPING_COST.toFixed(2),
    totalAmount: totalAmount.toFixed(2)
});
  } catch (err) {
    console.error('Error loading /test-cart:', err);
    res.status(500).send('Error loading /test-cart: ' + err.message);
  }
});

// GET /test-cart-users
app.get('/test-cart-users', (req, res) => {
  const users = JSON.parse(fs.readFileSync(path.join(__dirname, 'public/data/users.json'), 'utf8'));
  res.send(`
    <h1>Users</h1>
    <ul>
      ${users.map((u, i) => `
        <li>[${i}] ${u?.username || '(no username)'} — ${u?.userId || 'N/A'}
          — <a href="/test-cart?user=${i}">View Cart</a>
        </li>
      `).join('')}
    </ul>
  `);
});

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`Cart test server running on http://localhost:${PORT}`);
  console.log(`- Open: http://localhost:${PORT}/test-cart?user=0`);
});

module.exports = app;

