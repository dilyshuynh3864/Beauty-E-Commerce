// Simple script to test if routes are registered
const express = require('express');
const app = express();

// Import routes
const indexRouter = require('./routes/index');

// Check what routes are registered
function printRoutes(router, basePath = '') {
    router.stack.forEach(layer => {
        if (layer.route) {
            const methods = Object.keys(layer.route.methods).join(', ').toUpperCase();
            console.log(`${methods} ${basePath}${layer.route.path}`);
        } else if (layer.name === 'router') {
            printRoutes(layer.handle, basePath + layer.regexp.source.replace('\\/?(?=\\/|$)', ''));
        }
    });
}

app.use('/', indexRouter);
console.log('\n📋 Registered Routes:\n');
printRoutes(app._router);
