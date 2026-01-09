// Add this route to handle /api/check-auth
router.get('/api/check-auth', loginController.authStatus);
