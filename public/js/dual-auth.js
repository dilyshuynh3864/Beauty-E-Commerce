class DualAuthManager {
    constructor() {
        this.localAuth = authManager; // Use existing AuthManager
    }

    // Register with both systems
    async register(userData) {
        try {
            // 1. Try local storage first
            const localResult = this.localAuth.register(
                userData.username,
                userData.email,
                userData.password
            );

            if (!localResult.success) {
                return localResult;
            }

            // 2. Then submit to server
            const response = await fetch('/create-account', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });

            const serverResult = await response.json();

            return {
                success: true,
                message: 'Account created successfully',
                local: localResult,
                server: serverResult
            };

        } catch (error) {
            console.error('Registration error:', error);
            return {
                success: false,
                message: 'Registration failed: ' + error.message
            };
        }
    }

    // Login with both systems
    async login(email, password) {
        try {
            // Check local storage first
            const localResult = this.localAuth.signIn(email, password);

            if (localResult.success) {
                // Also sync with server session
                const response = await fetch('/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });

                if (response.ok) {
                    return { success: true, message: 'Login successful' };
                }
            }

            return { success: false, message: 'Invalid credentials' };

        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: error.message };
        }
    }

    // Check if user is authenticated in either system
    isAuthenticated() {
        return this.localAuth.isLoggedIn();
    }

    // Get current user from local storage
    getCurrentUser() {
        return this.localAuth.getCurrentUser();
    }

    // Logout from both systems
    async logout() {
        this.localAuth.signOut();

        try {
            await fetch('/logout', { method: 'POST' });
        } catch (error) {
            console.error('Server logout error:', error);
        }
    }
}

// Initialize dual auth manager
const dualAuth = new DualAuthManager();