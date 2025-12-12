// User Authentication Manager
class AuthManager {
    constructor() {
        this.USERS_KEY = 'beauty_app_users';
        this.CURRENT_USER_KEY = 'beauty_app_current_user';
    }

    // Get all users from localStorage
    getAllUsers() {
        const users = localStorage.getItem(this.USERS_KEY);
        return users ? JSON.parse(users) : [];
    }

    // Save users to localStorage
    saveUsers(users) {
        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    }

    // Register new user
    register(username, email, password) {
        const users = this.getAllUsers();

        // Check if user already exists
        if (users.some(u => u.email === email)) {
            return { success: false, message: 'Email already registered' };
        }

        if (users.some(u => u.username === username)) {
            return { success: false, message: 'Username already taken' };
        }

        // Create new user
        const newUser = {
            id: Date.now(),
            username,
            email,
            password, // In production, hash this!
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        this.saveUsers(users);

        return { success: true, message: 'Registration successful', user: newUser };
    }

    // Sign in user
    signIn(email, password) {
        const users = this.getAllUsers();
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            // Store current user (without password)
            const userSession = {
                id: user.id,
                username: user.username,
                email: user.email,
                loginTime: new Date().toISOString()
            };
            localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(userSession));
            return { success: true, message: 'Login successful', user: userSession };
        }

        return { success: false, message: 'Invalid email or password' };
    }

    // Get current logged-in user
    getCurrentUser() {
        const user = localStorage.getItem(this.CURRENT_USER_KEY);
        return user ? JSON.parse(user) : null;
    }

    // Check if user is logged in
    isLoggedIn() {
        return this.getCurrentUser() !== null;
    }

    // Sign out user
    signOut() {
        localStorage.removeItem(this.CURRENT_USER_KEY);
        return { success: true, message: 'Logged out successfully' };
    }

    // Update user profile
    updateProfile(userId, updates) {
        const users = this.getAllUsers();
        const userIndex = users.findIndex(u => u.id === userId);

        if (userIndex !== -1) {
            users[userIndex] = { ...users[userIndex], ...updates };
            this.saveUsers(users);

            // Update current session if it's the logged-in user
            const currentUser = this.getCurrentUser();
            if (currentUser && currentUser.id === userId) {
                const updatedSession = { ...currentUser, ...updates };
                localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(updatedSession));
            }

            return { success: true, message: 'Profile updated' };
        }

        return { success: false, message: 'User not found' };
    }
}

// Initialize auth manager
const authManager = new AuthManager();