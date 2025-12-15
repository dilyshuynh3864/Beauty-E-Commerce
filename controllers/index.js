const path = require('path');
const fs = require("fs");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Load data
let postsData = [];
let usersData = [];
const cartsData = JSON.parse(fs.readFileSync(path.join("./data/carts.json"), "utf8"));

try {
    // Load posts data
    const postsPath = './data/posts.json';
    postsData = JSON.parse(fs.readFileSync(postsPath, 'utf8'));
    console.log(`✅ Loaded ${postsData.length} posts from posts.json`);
} catch (error) {
    console.error('❌ Error loading posts.json:', error);
    postsData = [];
}

// Load users data
try {
    const usersPath = './data/users.json';
    if (fs.existsSync(usersPath)) {
        usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
        console.log(`✅ Loaded ${usersData.length} users from users.json`);
    } else {
        console.log('📝 No users.json found, creating empty users array');
        usersData = [];
    }
} catch (error) {
    console.error('❌ Error loading users.json:', error);
    usersData = [];
}

// Helper function to save users data
function saveUsersData() {
    try {
        const usersPath = './data/users.json';
        fs.writeFileSync(usersPath, JSON.stringify(usersData, null, 2));
        console.log('✅ Users data saved successfully');
    } catch (error) {
        console.error('❌ Error saving users data:', error);
    }
}

// Helper function to save posts data
function savePostsData() {
    try {
        const postsPath = './data/posts.json';
        fs.writeFileSync(postsPath, JSON.stringify(postsData, null, 2));
        console.log('✅ Posts data saved successfully');
        return true;
    } catch (error) {
        console.error('❌ Error saving posts data:', error);
        return false;
    }
}

// Validation middleware for login
const loginValidation = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email or username is required')
        .isLength({ min: 3 })
        .withMessage('Must be at least 3 characters long'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
];

// Validation middleware for registration
const registrationValidation = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 20 })
        .withMessage('Username must be between 3-20 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores')
        .custom(async (username) => {
            // Check against the loaded users data
            const existingUser = usersData.find(u =>
                u.username && u.username.toLowerCase() === username.toLowerCase()
            );
            if (existingUser) {
                throw new Error(`Username "${username}" is already taken. Please choose a different username.`);
            }
            return true;
        }),
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address')
        .custom(async (email) => {
            // Check against the loaded users data
            const existingUser = usersData.find(u =>
                u.email && u.email.toLowerCase() === email.toLowerCase()
            );
            if (existingUser) {
                throw new Error(`Email "${email}" is already registered. Please use a different email or try logging in.`);
            }
            return true;
        }),
    body('phone')
        .matches(/^[0-9]{10,15}$/)
        .withMessage('Phone number must be 10-15 digits'),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Passwords do not match');
            }
            return true;
        }),
    body('gender')
        .isIn(['male', 'female'])
        .withMessage('Please select a valid gender'),
    body('day')
        .isInt({ min: 1, max: 31 })
        .withMessage('Please select a valid day'),
    body('month')
        .isInt({ min: 1, max: 12 })
        .withMessage('Please select a valid month'),
    body('year')
        .isInt({ min: 1950, max: 2010 })
        .withMessage('Please select a valid birth year')
];

// Add this new function for real-time username checking
exports.checkUsernameAvailability = (req, res) => {
    try {
        const { username } = req.query;

        if (!username) {
            return res.json({ available: false, message: 'Username is required' });
        }

        if (username.length < 3 || username.length > 20) {
            return res.json({
                available: false,
                message: 'Username must be between 3-20 characters'
            });
        }

        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            return res.json({
                available: false,
                message: 'Username can only contain letters, numbers, and underscores'
            });
        }

        // Check if username exists in the users data
        const existingUser = usersData.find(u =>
            u.username && u.username.toLowerCase() === username.toLowerCase()
        );

        if (existingUser) {
            return res.json({
                available: false,
                message: `Username "${username}" is already taken. Please choose a different username.`
            });
        }

        res.json({
            available: true,
            message: `Username "${username}" is available!`
        });

    } catch (error) {
        console.error('Username check error:', error);
        res.status(500).json({ error: 'Server error checking username availability' });
    }
};

// Controller function to handle POST '/login' route with authentication
exports.authenticateLogin = async (req, res) => {
    try {
        // Validate form inputs
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errorMessages = errors.array().map(err => err.msg);
            return res.render('login-page', {
                error: errorMessages.join(', '),
                success: null,
                email: req.body.email || ''
            });
        }

        const { email, password, rememberMe } = req.body;

        console.log(`🔐 Login attempt for: ${email}`);

        // Find user by email or username
        const user = usersData.find(u =>
            u.email.toLowerCase() === email.toLowerCase() ||
            (u.username && u.username.toLowerCase() === email.toLowerCase())
        );

        if (!user) {
            console.log(`❌ User not found: ${email}`);
            return res.render('login-page', {
                error: 'Invalid email/username or password',
                success: null,
                email: email
            });
        }

        console.log(`🔍 Found user: ${user.username || user.email}`);
        console.log(`🔍 User has password field: ${!!user.password}`);
        console.log(`🔍 User has passwordHash field: ${!!user.passwordHash}`);

        // Check if user account status (only if status field exists)
        if (user.status && user.status !== 'active') {
            return res.render('login-page', {
                error: `Your account is ${user.status}. Please contact support.`,
                success: null,
                email: email
            });
        }

        // Get the stored password hash (check both fields for backwards compatibility)
        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.render('login-page', {
                error: 'Account error. Please contact support.',
                success: null,
                email: email
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, storedHash);

        console.log(`🔐 Password validation result: ${isPasswordValid}`);

        if (!isPasswordValid) {
            console.log(`❌ Failed login attempt for: ${email} - incorrect password`);
            return res.render('login-page', {
                error: 'Invalid email/username or password',
                success: null,
                email: email
            });
        }

        // Load user's cart from carts.json
        let userCart = [];
        try {
            const cartsPath = './data/carts.json';
            if (fs.existsSync(cartsPath)) {
                const cartsData = JSON.parse(fs.readFileSync(cartsPath, 'utf-8'));
                const cartEntry = cartsData.find(cart => cart.userId === user.userId);
                userCart = cartEntry ? cartEntry.items : [];
                console.log(`🛒 Loaded ${userCart.length} items in cart for user: ${user.username}`);
            }
        } catch (cartError) {
            console.error('❌ Error loading cart data:', cartError);
        }

        // Load user's orders from orders.json
        let userOrders = [];
        try {
            const ordersPath = './data/orders.json';
            if (fs.existsSync(ordersPath)) {
                const ordersData = JSON.parse(fs.readFileSync(ordersPath, 'utf-8'));
                userOrders = ordersData.filter(order => order.userId === user.userId);
                console.log(`📦 Loaded ${userOrders.length} orders for user: ${user.username}`);
            }
        } catch (orderError) {
            console.error('❌ Error loading orders data:', orderError);
        }

        // Update last login time
        user.lastLogin = new Date().toISOString();
        saveUsersData();

        // Create session with user data, cart, and orders
        const sessionData = {
            id: user.userId || user.id,
            userId: user.userId || user.id,
            username: user.username,
            email: user.email,
            fullname: user.fullname,
            firstname: user.firstname,
            lastname: user.lastname,
            phone: user.phone,
            avatar: user.avatar || '/images/user-icon.png',
            loginTime: new Date().toISOString(),
            rememberMe: rememberMe === 'on',
            cart: userCart,
            orders: userOrders
        };

        req.session.user = sessionData;

        // Extend session expiry if "Remember Me" is checked
        if (rememberMe === 'on') {
            req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
            console.log(`✅ Remember Me enabled for ${user.username} - Session extended to 30 days`);
        } else {
            req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days (default)
        }

        console.log(`✅ Successful login: ${user.username} (${user.email}) - Cart: ${userCart.length} items, Orders: ${userOrders.length}`);

        // Redirect to account page after successful login
        // Or use stored redirect path if it exists
        const redirectTo = req.session.redirectTo || '/account';
        delete req.session.redirectTo;

        res.redirect(redirectTo);

    } catch (error) {
        console.error('❌ Login authentication error:', error);
        res.render('login-page', {
            error: 'An error occurred during login. Please try again.',
            success: null,
            email: req.body.email || ''
        });
    }
};

// Controller function to handle GET '/login' route 
exports.login = (req, res) => {
    // If user is already logged in, redirect to account page
    if (req.session && req.session.user) {
        return res.redirect('/account');
    }

    res.render("login-page", {
        error: null,
        success: null,
        user: null
    });
};

// Add the missing requireAuth middleware export
exports.requireAuth = (req, res, next) => {
    if (req.session && req.session.user) {
        // Refresh session
        req.session.touch();
        next();
    } else {
        req.session.redirectTo = req.originalUrl;
        res.redirect('/login');
    }
};

// Controller function to handle logout
exports.logout = (req, res) => {
    const username = req.session.user ? req.session.user.username : 'Unknown';

    req.session.destroy((err) => {
        if (err) {
            console.error('❌ Logout error:', err);
            return res.redirect('/account');
        }

        console.log(`👋 User logged out: ${username}`);
        res.redirect('/login');
    });
};

// Controller function to handle GET '/create-account' route 
exports.createAccount = (req, res) => {
    // If user is already logged in, redirect to account page
    if (req.session && req.session.user) {
        return res.redirect('/account');
    }

    res.render("create-account", {
        error: null,
        success: null,
        user: null
    });
};

// Controller function to handle POST '/create-account' route with registration
exports.processRegistration = async (req, res) => {
    try {
        // Validate form inputs
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errorMessages = errors.array().map(err => err.msg);
            return res.render('create-account', {
                error: errorMessages.join(', '),
                success: null,
                formData: req.body // Keep form data to repopulate
            });
        }

        const { username, fullname, email, phone, password, gender, day, month, year } = req.body;

        // Hash password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Generate unique user ID
        const maxUserId = usersData.length > 0
            ? Math.max(...usersData.map(u => {
                const id = u.userId || u.id;
                return typeof id === 'string' ? parseInt(id.replace(/\D/g, '')) : id;
            }))
            : 2000;
        const newUserId = `U${maxUserId + 1}`;

        // Create user object
        const newUser = {
            userId: newUserId,
            id: newUserId,
            username: username.trim(),
            fullname: fullname.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            password: hashedPassword, // Store as 'password' field
            gender,
            dob: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            dateOfBirth: {
                day: parseInt(day),
                month: parseInt(month),
                year: parseInt(year)
            },
            avatar: '/images/user-icon.png',
            createdAt: new Date().toISOString(),
            lastLogin: null,
            isActive: true,
            status: 'active',
            loginAttempts: 0,
            accountVerified: true
        };

        // Add to users array and save
        usersData.push(newUser);
        saveUsersData();

        console.log(`✅ New user registered: ${newUser.username} (${newUser.email})`);

        // Render login page with success message
        res.render('login-page', {
            success: 'Account created successfully! Please log in with your credentials.',
            error: null,
            email: newUser.email
        });

    } catch (error) {
        console.error('❌ Registration error:', error);
        res.render('create-account', {
            error: 'An error occurred during registration. Please try again.',
            success: null,
            formData: req.body
        });
    }
};

// Controller function to handle the '/account' route 
exports.getAccount = (req, res) => {
    // Check if user is authenticated
    if (!req.session || !req.session.user) {
        req.session.redirectTo = '/account';
        return res.redirect('/login');
    }

    // Find full user data by userId (not id)
    const user = usersData.find(u => u.userId === req.session.user.userId);

    if (!user) {
        // User not found in database, destroy session
        req.session.destroy();
        return res.redirect('/login');
    }

    // Format date of birth for display
    const dobFormatted = user.dob ? new Date(user.dob).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }) : 'Not provided';

    // Parse dob for form fields
    let dobDay = '', dobMonth = '', dobYear = '';
    if (user.dob) {
        const dobDate = new Date(user.dob);
        dobDay = dobDate.getDate();
        dobMonth = dobDate.toLocaleDateString('en-US', { month: 'long' });
        dobYear = dobDate.getFullYear();
    }

    console.log(`📄 Rendering account page for user: ${user.username}`);

    res.render("account-page", {
        user: user,
        sessionUser: req.session.user,
        dobFormatted: dobFormatted,
        dobDay: dobDay,
        dobMonth: dobMonth,
        dobYear: dobYear
    });
};

// Helper function to check authentication (middleware)
exports.requireAuth = (req, res, next) => {
    if (req.session && req.session.user) {
        // Refresh session
        req.session.touch();
        next();
    } else {
        req.session.redirectTo = req.originalUrl;
        res.redirect('/login');
    }
};

// Function to get current user data
exports.getCurrentUser = (req) => {
    if (req.session && req.session.user) {
        return usersData.find(u => u.id === req.session.user.id);
    }
    return null;
};


// Category mapping based on beauty topics
const categoryMapping = {
    'foundation': { name: 'Makeup', slug: 'makeup', icon: '💄', color: '#dc3545' },
    'exfoliate': { name: 'Skincare', slug: 'skincare', icon: '🧴', color: '#28a745' },
    'lotion': { name: 'Body Care', slug: 'bodycare', icon: '🧴', color: '#17a2b8' },
    'shampoo': { name: 'Hair Care', slug: 'haircare', icon: '💇‍♀️', color: '#007bff' },
    'mascara': { name: 'Makeup', slug: 'makeup', icon: '💄', color: '#dc3545' },
    'sunscreen': { name: 'Skincare', slug: 'skincare', icon: '🧴', color: '#28a745' },
    'hair': { name: 'Hair Care', slug: 'haircare', icon: '💇‍♀️', color: '#007bff' },
    'primer': { name: 'Makeup', slug: 'makeup', icon: '💄', color: '#dc3545' },
    'scrub': { name: 'Body Care', slug: 'bodycare', icon: '🧴', color: '#17a2b8' },
    'spray': { name: 'Makeup', slug: 'makeup', icon: '💄', color: '#dc3545' }
};

// Helper function to determine category from title
function getCategoryFromTitle(title) {
    const lowerTitle = title.toLowerCase();

    if (lowerTitle.includes('foundation') || lowerTitle.includes('mascara') || lowerTitle.includes('primer') || lowerTitle.includes('spray')) {
        return categoryMapping['foundation'];
    } else if (lowerTitle.includes('exfoliate') || lowerTitle.includes('sunscreen')) {
        return categoryMapping['exfoliate'];
    } else if (lowerTitle.includes('hair') || lowerTitle.includes('shampoo')) {
        return categoryMapping['hair'];
    } else if (lowerTitle.includes('lotion') || lowerTitle.includes('scrub') || lowerTitle.includes('body')) {
        return categoryMapping['lotion'];
    } else {
        return { name: 'General', slug: 'general', icon: '💬', color: '#6c757d' };
    }
}

// Helper function to calculate time ago
function getTimeAgo(dateString) {
    const now = new Date();
    const postDate = new Date(dateString);
    const diffInMilliseconds = now - postDate;
    const diffInHours = Math.floor(diffInMilliseconds / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInDays > 0) {
        return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else if (diffInHours > 0) {
        return `${diffInHours} hr${diffInHours > 1 ? 's' : ''} ago`;
    } else {
        return 'Just now';
    }
}

// Helper function to generate display username from user_id
function generateDisplayUsername(userId) {
    // Find user in usersData by userId
    const user = usersData.find(u => u.userId === userId);

    if (user && user.username) {
        return `@${user.username}`;
    }

    // Fallback if user not found
    return `@User${userId}`;
}

// Controller function to handle the '/forum' route
exports.getForum = (req, res) => {
    try {
        // Sort posts by created_date (newest first) - parse dates properly
        const sortedPosts = [...postsData]
            .sort((a, b) => {
                const dateA = new Date(a.created_date);
                const dateB = new Date(b.created_date);
                return dateB - dateA; // Descending order (newest first)
            })
            .slice(0, 20);

        console.log(`📅 Posts sorted by date. First post date: ${sortedPosts[0]?.created_date}, Last post date: ${sortedPosts[sortedPosts.length - 1]?.created_date}`);

        // Enrich posts with category and user data
        const enrichedPosts = sortedPosts.map(post => {
            const category = post.category ? {
                name: post.category.charAt(0).toUpperCase() + post.category.slice(1).replace('-', ' '),
                slug: post.category,
                icon: getCategoryIcon(post.category),
                color: getCategoryColor(post.category)
            } : getCategoryFromTitle(post.title);

            const user = usersData.find(u => u.userId === post.user_id);
            const username = user && user.username ? `@${user.username}` : generateDisplayUsername(post.user_id);
            const avatar = user && user.avatar ? user.avatar : '/images/user-icon.png';

            return {
                postId: post.post_id,
                userId: post.user_id,
                title: post.title,
                body: post.body,
                images: post.images || [],
                createdAt: post.created_date,
                comments: post.comments || [],
                user: {
                    username: username,
                    avatar: avatar,
                    userId: post.user_id
                },
                category: category,
                timeAgo: getTimeAgo(post.created_date),
                commentCount: post.comments ? post.comments.length : 0,
                formattedDate: new Date(post.created_date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                }),
                excerpt: post.body && post.body.length > 150 ? post.body.substring(0, 150) + '...' : post.body
            };
        });

        console.log(`🚀 Serving ${enrichedPosts.length} posts to forum (sorted by date, newest first)`);

        res.render('discussion-forum-page', {
            posts: enrichedPosts,
            totalPosts: postsData.length,
            categories: Object.values(categoryMapping).filter((v, i, a) => a.findIndex(t => t.slug === v.slug) === i),
            user: req.session && req.session.user ? req.session.user : null
        });

    } catch (error) {
        console.error('❌ Error serving forum data:', error);
        res.render('discussion-forum-page', {
            posts: [],
            totalPosts: 0,
            categories: [],
            error: 'Unable to load forum posts',
            user: req.session && req.session.user ? req.session.user : null
        });
    }
};

// Controller function to create a new post
exports.createPost = async (req, res) => {
    try {
        // Check authentication
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                error: 'You must be logged in to create a post'
            });
        }

        const { title, body, category } = req.body;

        // Validate input
        if (!title || !body) {
            return res.status(400).json({
                success: false,
                error: 'Title and body are required'
            });
        }

        if (title.length < 5) {
            return res.status(400).json({
                success: false,
                error: 'Title must be at least 5 characters long'
            });
        }

        if (body.length < 10) {
            return res.status(400).json({
                success: false,
                error: 'Post content must be at least 10 characters long'
            });
        }

        // Generate new post ID
        const maxPostId = postsData.length > 0
            ? Math.max(...postsData.map(p => p.post_id || 0))
            : 0;
        const newPostId = maxPostId + 1;

        // Create new post object
        const newPost = {
            post_id: newPostId,
            user_id: req.session.user.userId,
            title: title.trim(),
            body: body.trim(),
            category: category || 'general',
            created_date: new Date().toISOString(),
            images: [],
            comments: []
        };

        // Add to posts array
        postsData.unshift(newPost); // Add to beginning (newest first)

        // Save to file
        const saved = savePostsData();

        if (!saved) {
            return res.status(500).json({
                success: false,
                error: 'Failed to save post'
            });
        }

        console.log(`✅ New post created: ID ${newPostId} by user ${req.session.user.username}`);

        res.status(201).json({
            success: true,
            postId: newPostId,
            post: {
                postId: newPostId,
                userId: req.session.user.userId,
                title: newPost.title,
                body: newPost.body,
                category: newPost.category,
                createdAt: newPost.created_date
            },
            message: 'Post created successfully'
        });

    } catch (error) {
        console.error('❌ Create post error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create post',
            details: error.message
        });
    }
};

// Controller function to update a post
exports.updatePost = async (req, res) => {
    try {
        // Check authentication
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                error: 'You must be logged in to update a post'
            });
        }

        const postId = parseInt(req.params.postId);
        const { title, body, category } = req.body;

        // Validate input
        if (!title || !body) {
            return res.status(400).json({
                success: false,
                error: 'Title and body are required'
            });
        }

        if (title.length < 5) {
            return res.status(400).json({
                success: false,
                error: 'Title must be at least 5 characters long'
            });
        }

        if (body.length < 10) {
            return res.status(400).json({
                success: false,
                error: 'Post content must be at least 10 characters long'
            });
        }

        // Find post
        const postIndex = postsData.findIndex(p => p.post_id === postId);
        if (postIndex === -1) {
            return res.status(404).json({
                success: false,
                error: 'Post not found'
            });
        }

        const post = postsData[postIndex];

        // Check if user owns the post
        if (post.user_id !== req.session.user.userId) {
            return res.status(403).json({
                success: false,
                error: 'You can only edit your own posts'
            });
        }

        // Update post data
        post.title = title.trim();
        post.body = body.trim();
        if (category) {
            post.category = category;
        }
        post.updated_date = new Date().toISOString();

        // Save to file
        const saved = savePostsData();

        if (!saved) {
            return res.status(500).json({
                success: false,
                error: 'Failed to save post updates'
            });
        }

        console.log(`✅ Post ${postId} updated by user ${req.session.user.username}`);

        res.json({
            success: true,
            post: {
                postId: post.post_id,
                title: post.title,
                body: post.body,
                category: post.category,
                updatedAt: post.updated_date
            },
            message: 'Post updated successfully'
        });

    } catch (error) {
        console.error('❌ Update post error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update post',
            details: error.message
        });
    }
};

// Controller function to delete a post
exports.deletePost = async (req, res) => {
    console.log('🔍 DELETE POST CONTROLLER CALLED');
    console.log('Request params:', req.params);
    console.log('Request method:', req.method);
    console.log('Session user:', req.session?.user);

    try {
        // Check authentication
        if (!req.session || !req.session.user) {
            console.log('❌ Not authenticated');
            return res.status(401).json({
                success: false,
                error: 'You must be logged in to delete a post'
            });
        }

        const postId = parseInt(req.params.postId);
        console.log('📝 Attempting to delete post:', postId);

        // Find post
        const postIndex = postsData.findIndex(p => p.post_id === postId);
        console.log('Post index found:', postIndex);

        if (postIndex === -1) {
            console.log('❌ Post not found');
            return res.status(404).json({
                success: false,
                error: 'Post not found'
            });
        }

        const post = postsData[postIndex];
        console.log('Post user_id:', post.user_id);
        console.log('Session user userId:', req.session.user.userId);

        // Check if user owns the post
        if (post.user_id !== req.session.user.userId) {
            console.log('❌ User does not own post');
            return res.status(403).json({
                success: false,
                error: 'You can only delete your own posts'
            });
        }

        // Store post title for logging
        const postTitle = post.title;

        // Remove post from array
        postsData.splice(postIndex, 1);
        console.log('✅ Post removed from array');

        // Save to file
        const saved = savePostsData();

        if (!saved) {
            console.log('❌ Failed to save');
            return res.status(500).json({
                success: false,
                error: 'Failed to delete post'
            });
        }

        console.log(`✅ Post ${postId} ("${postTitle}") deleted by user ${req.session.user.username}`);

        res.json({
            success: true,
            postId: postId,
            message: 'Post deleted successfully'
        });

    } catch (error) {
        console.error('❌ Delete post error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete post',
            details: error.message
        });
    }
};

// Helper function to get category icon from slug
function getCategoryIcon(categorySlug) {
    const iconMap = {
        'makeup': '💄',
        'make-up': '💄',
        'skincare': '🧴',
        'skin-care': '🧴',
        'haircare': '💇‍♀️',
        'hair-care': '💇‍♀️',
        'bodycare': '🧼',
        'body-care': '🧼'
    };
    return iconMap[categorySlug] || '💬';
}

// Helper function to get category color from slug
function getCategoryColor(categorySlug) {
    const colorMap = {
        'makeup': '#dc3545',
        'make-up': '#dc3545',
        'skincare': '#28a745',
        'skin-care': '#28a745',
        'haircare': '#007bff',
        'hair-care': '#007bff',
        'bodycare': '#17a2b8',
        'body-care': '#17a2b8'
    };
    return colorMap[categorySlug] || '#6c757d';
}

// Controller function to handle the '/discussion-page/:postId' route for a single post
exports.postID = (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        if (isNaN(postId)) {
            return res.status(400).render('discussion-page', { post: null, error: 'Invalid post ID' });
        }

        const post = postsData.find(p => p.post_id === postId);
        if (!post) {
            return res.status(404).render('discussion-page', { post: null, error: 'Post not found' });
        }

        const category = post.category ? {
            name: post.category.charAt(0).toUpperCase() + post.category.slice(1).replace('-', ' '),
            slug: post.category,
            icon: getCategoryIcon(post.category),
            color: getCategoryColor(post.category)
        } : getCategoryFromTitle(post.title);

        const postUser = usersData.find(u => u.user_id === post.user_id);
        const username = postUser && postUser.username ? `@${postUser.username}` : generateDisplayUsername(post.user_id);
        const avatar = postUser && postUser.avatar ? postUser.avatar : '/images/user-icon.png';

        // Normalize comments into an array (handles both arrays and objects)
        const rawCommentsSource = post.comments || [];
        const rawComments = Array.isArray(rawCommentsSource)
            ? rawCommentsSource
            : Object.values(rawCommentsSource);

        console.log('Raw comments for post', postId, ':', rawComments);

        // Enrich comments with actual user data
        const enrichedComments = rawComments.map(comment => {
            const timestamp = comment.timestamp || comment.created_date || new Date().toISOString();
            const userId = comment.user_id || comment.userId || 'U2000';

            // Find the comment user in usersData
            const commentUser = usersData.find(u => u.userId === userId);
            const commentUsername = commentUser && commentUser.username ? `@${commentUser.username}` : generateDisplayUsername(userId);
            const commentAvatar = commentUser && commentUser.avatar ? commentUser.avatar : '/images/user-icon.png';

            return {
                comment_id: comment.comment_id || `comment_${Date.now()}_${Math.random()}`,
                user_id: userId,
                text: comment.comment_text || comment.text || comment.content || comment.body || 'No comment text',
                timestamp,
                user: {
                    username: commentUsername,
                    avatar: commentAvatar
                },
                timeAgo: getTimeAgo(timestamp),
                formattedDate: new Date(timestamp).toLocaleDateString(),
                replies: Array.isArray(comment.replies) ? comment.replies : (comment.replies ? Object.values(comment.replies) : [])
            };
        });

        // Count top-level comments and optionally include replies
        const topLevelCount = enrichedComments.length;
        const totalWithReplies = enrichedComments.reduce((acc, c) => {
            const repliesCount = Array.isArray(c.replies) ? c.replies.length : 0;
            return acc + 1 + repliesCount; // 1 for the top-level comment + its replies
        }, 0);

        console.log('Calculated comment counts:', { topLevelCount, totalWithReplies });

        const enrichedPost = {
            postId: post.post_id,
            userId: post.user_id,
            title: post.title,
            body: post.body,
            images: post.images || [],
            createdAt: post.created_date,
            comments: enrichedComments,
            user: {
                username,
                avatar: avatar,
                userId: post.user_id
            },
            category,
            timeAgo: getTimeAgo(post.created_date),
            formattedDate: new Date(post.created_date).toLocaleDateString(),
            enrichedComments,
            commentCount: topLevelCount,
            totalCommentCount: totalWithReplies
        };

        console.log(`🔍 Serving post ${postId}:`, {
            title: enrichedPost.title,
            username: enrichedPost.user.username,
            commentCount: enrichedPost.commentCount,
            totalComments: enrichedPost.totalCommentCount
        });

        res.render('discussion-page', { post: enrichedPost, error: null });
    } catch (error) {
        console.error('❌ Error serving single post:', error);
        res.status(500).render('discussion-page', { post: null, error: 'Internal server error' });
    }
};

// Controller function to handle the '/api/vote' route
exports.postVote = async (req, res) => {
    try {
        const { postId, commentId, action } = req.body;

        console.log('Vote request received:', { postId, commentId, action });

        // Validate input
        if (!postId || !action) {
            return res.status(400).json({
                success: false,
                error: 'Post ID and action are required'
            });
        }

        if (!['like', 'unlike'].includes(action)) {
            return res.status(400).json({
                success: false,
                error: 'Action must be "like" or "unlike"'
            });
        }

        // Initialize global votes if not exists
        if (!global.votes) {
            global.votes = {};
        }

        // Create vote key
        const voteKey = commentId ? `comment_${commentId}` : `post_${postId}`;

        // Get user ID (using IP as user identifier)
        const userId = req.ip || 'anonymous';

        // Initialize vote data if not exists
        if (!global.votes[voteKey]) {
            global.votes[voteKey] = {
                count: 0,
                voters: new Set()
            };
        }

        const voteData = global.votes[voteKey];
        const hasVoted = voteData.voters.has(userId);

        // Process vote
        if (action === 'like') {
            if (!hasVoted) {
                voteData.voters.add(userId);
                voteData.count++;
            }
        } else if (action === 'unlike') {
            if (hasVoted) {
                voteData.voters.delete(userId);
                voteData.count--;
            }
        }

        const responseData = {
            success: true,
            type: commentId ? 'comment' : 'post',
            itemId: commentId || postId,
            count: voteData.count,
            hasVoted: voteData.voters.has(userId),
            action: action
        };

        console.log('Vote processed:', responseData);

        res.json(responseData);

    } catch (error) {
        console.error('Vote processing error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: error.message
        });
    }
};

// Controller function to handle the '/api/post/:postId/votes' route for specific post votes and its comments
exports.exclusiveVote = (req, res) => {
    try {
        const { postId } = req.params;

        if (!global.votes) {
            global.votes = {};
        }

        const userId = req.ip || 'anonymous';
        const result = {
            post: { count: 0, hasVoted: false },
            comments: {}
        };

        // Get post votes
        const postVoteKey = `post_${postId}`;
        if (global.votes[postVoteKey]) {
            const postVoteData = global.votes[postVoteKey];
            result.post = {
                count: postVoteData.count,
                hasVoted: postVoteData.voters.has(userId)
            };
        }

        // Get all comment votes (filter by comment keys)
        Object.keys(global.votes).forEach(key => {
            if (key.startsWith('comment_')) {
                const voteData = global.votes[key];
                result.comments[key] = {
                    count: voteData.count,
                    hasVoted: voteData.voters.has(userId)
                };
            }
        });

        console.log(`Fetched votes for post ${postId}:`, {
            postVotes: result.post.count,
            commentVotes: Object.keys(result.comments).length
        });

        res.json(result);

    } catch (error) {
        console.error('Get post votes error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Configure email transporter
const transporter = nodemailer.createTransport({
    service: 'gmail', // or your email service
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// Controller function to handle GET '/forgot-password' route
exports.forgotPassword = (req, res) => {
    res.render("reset-password", {
        token: null,
        error: null,
        success: null
    });
};

// Controller function to handle POST '/forgot-password' route
exports.processForgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.render('reset-password', {
                token: null,
                error: 'Email address is required',
                success: null
            });
        }

        // Find user by email
        const user = usersData.find(u =>
            u.email.toLowerCase() === email.toLowerCase()
        );

        if (!user) {
            // For security, don't reveal if email exists or not
            return res.render('reset-password', {
                token: null,
                success: 'If an account with that email exists, we\'ve sent you a password reset link.',
                error: null
            });
        }

        // Generate reset token using crypto
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = Date.now() + 3600000; // 1 hour

        // Store reset token in user data
        user.resetToken = resetToken;
        user.resetExpiry = resetTokenExpiry;
        saveUsersData();

        // Create reset URL
        const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`;

        // Send email
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: 'Password Reset Request - Beauty Forum',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #333;">Password Reset Request</h2>
                        <p>Hello ${user.username},</p>
                        <p>You requested a password reset for your Beauty Forum account.</p>
                        <p>Click the button below to reset your password:</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${resetUrl}" 
                               style="background-color: #007bff; color: white; padding: 12px 30px; 
                                      text-decoration: none; border-radius: 5px; display: inline-block;">
                                Reset Password
                            </a>
                        </div>
                        <p>Or copy and paste this link into your browser:</p>
                        <p style="color: #007bff; word-break: break-all;">${resetUrl}</p>
                        <p style="color: #666; font-size: 14px;">
                            This link will expire in 1 hour.
                        </p>
                        <p style="color: #666; font-size: 14px;">
                            If you didn't request this password reset, please ignore this email 
                            and your password will remain unchanged.
                        </p>
                        <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
                        <p style="color: #999; font-size: 12px;">
                            Beauty Forum Support Team
                        </p>
                    </div>
                `
            });

            console.log(`📧 Password reset email sent to: ${user.email}`);
            console.log(`🔗 Reset link: ${resetUrl}`); // For development testing

            res.render('reset-password', {
                token: null,
                success: 'Password reset link has been sent to your email. Please check your inbox.',
                error: null
            });

        } catch (emailError) {
            console.error('❌ Email sending error:', emailError);

            // Still log the reset link for development
            console.log(`🔗 Reset link (email failed): ${resetUrl}`);

            res.render('reset-password', {
                token: null,
                error: 'Unable to send email. Please try again later.',
                success: null
            });
        }

    } catch (error) {
        console.error('❌ Forgot password error:', error);
        res.render('reset-password', {
            token: null,
            error: 'An error occurred. Please try again.',
            success: null
        });
    }
};

// Controller function to handle GET '/reset-password' route
exports.resetPassword = async (req, res) => {
    const { token } = req.query;

    if (!token) {
        return res.render('reset-password', {
            token: null,
            error: null,
            success: null
        });
    }

    try {
        // Find user with valid reset token
        const user = usersData.find(u =>
            u.resetToken === token && u.resetExpiry > Date.now()
        );

        if (!user) {
            return res.render('reset-password', {
                token: null,
                error: 'Invalid or expired reset token. Please request a new password reset.',
                success: null
            });
        }

        res.render('reset-password', {
            token: token,
            error: null,
            success: null
        });

    } catch (error) {
        console.error('❌ Reset password page error:', error);
        res.render('reset-password', {
            token: null,
            error: 'An error occurred. Please try again.',
            success: null
        });
    }
};

// Controller function to handle POST '/reset-password' route
exports.processResetPassword = async (req, res) => {
    try {
        const { token, password, confirmPassword } = req.body;

        if (!token) {
            return res.render('reset-password', {
                token: null,
                error: 'Invalid reset token',
                success: null
            });
        }

        if (!password || !confirmPassword) {
            return res.render('reset-password', {
                token: token,
                error: 'Both password fields are required',
                success: null
            });
        }

        if (password !== confirmPassword) {
            return res.render('reset-password', {
                token: token,
                error: 'Passwords do not match',
                success: null
            });
        }

        if (password.length < 8) {
            return res.render('reset-password', {
                token: token,
                error: 'Password must be at least 8 characters long',
                success: null
            });
        }

        // Find user with valid reset token
        const user = usersData.find(u =>
            u.resetToken === token && u.resetExpiry > Date.now()
        );

        if (!user) {
            return res.render('reset-password', {
                token: null,
                error: 'Invalid or expired reset token. Please request a new password reset.',
                success: null
            });
        }

        // Hash new password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Update user password and clear reset token
        user.password = hashedPassword;
        user.resetToken = null;
        user.resetExpiry = null;
        user.lastPasswordChange = new Date().toISOString();
        saveUsersData();

        console.log(`✅ Password reset successful for: ${user.email}`);

        // Redirect to login with success message
        res.render('login-page', {
            success: 'Password successfully reset! You can now login with your new password.',
            error: null,
            email: user.email
        });

    } catch (error) {
        console.error('❌ Reset password error:', error);
        res.render('reset-password', {
            token: req.body.token || null,
            error: 'An error occurred while resetting your password. Please try again.',
            success: null
        });
    }
};

// Controller function to handle password change
exports.changePassword = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'You must be logged in to change your password'
            });
        }

        const { currentPassword, newPassword, confirmPassword } = req.body;

        // Validate input
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'All password fields are required'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password and confirmation do not match'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters long'
            });
        }

        // Password strength validation
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
            });
        }

        // Find user in database
        const user = usersData.find(u => u.userId === req.session.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get the stored password hash (check both password and passwordHash fields)
        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.status(500).json({
                success: false,
                message: 'Password change failed. Please contact support.'
            });
        }

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, storedHash);
        if (!isCurrentPasswordValid) {
            console.log(`❌ Failed password change attempt for: ${user.email} - incorrect current password`);
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Check if new password is same as current password
        const isSamePassword = await bcrypt.compare(newPassword, storedHash);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from current password'
            });
        }

        // Hash new password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update user password (store in 'password' field and remove 'passwordHash' if it exists)
        user.password = hashedPassword;
        if (user.passwordHash) {
            delete user.passwordHash;
        }
        user.lastPasswordChange = new Date().toISOString();
        saveUsersData();

        console.log(`✅ Password changed successfully for: ${user.email}`);

        res.json({
            success: true,
            message: 'Password changed successfully!',
            lastPasswordChange: user.lastPasswordChange
        });

    } catch (error) {
        console.error('❌ Password change error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred while changing your password. Please try again.'
        });
    }
};

// Controller function to verify current password
exports.verifyCurrentPassword = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'You must be logged in to verify your password'
            });
        }

        const { currentPassword } = req.body;

        // Validate input
        if (!currentPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password is required'
            });
        }

        // Find user in database
        const user = usersData.find(u => u.userId === req.session.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get the stored password hash (check both password and passwordHash fields)
        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.status(500).json({
                success: false,
                message: 'Password verification failed. Please contact support.'
            });
        }

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, storedHash);
        if (!isCurrentPasswordValid) {
            console.log(`❌ Password verification failed for: ${user.email}`);
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        console.log(`✅ Password verified for: ${user.email}`);

        res.json({
            success: true,
            message: 'Password verified successfully'
        });

    } catch (error) {
        console.error('❌ Password verification error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred while verifying your password. Please try again.'
        });
    }
};

// Controller function to handle the '/' route for home page
exports.getHome = (req, res) => {
    res.render("home-page");
};

// Load blog posts data
let blogPostsData = [];
try {
    const blogPostsPath = './data/blogPosts.json';
    blogPostsData = JSON.parse(fs.readFileSync(blogPostsPath, 'utf8'));
    console.log(`✅ Loaded ${blogPostsData.length} blog posts from blogPosts.json`);
} catch (error) {
    console.error('❌ Error loading blogPosts.json:', error);
    blogPostsData = [];
}

// Helper function to save blog posts data
function saveBlogPostsData() {
    try {
        const blogPostsPath = './data/blogPosts.json';
        fs.writeFileSync(blogPostsPath, JSON.stringify(blogPostsData, null, 2));
        console.log('✅ Blog posts data saved successfully');
    } catch (error) {
        console.error('❌ Error saving blog posts data:', error);
    }
}

// helpers to load admins and users data

function enrichCommentWithUserData(comment) {
    const user = usersData.find(u => u.id === comment.userId);
    return {
        ...comment,
        userName: user ? user.username : "Anonymous"
    };
}

// Helper function to enrich a post with author details
function enrichPostWithAuthorData(post) {
    const author = adminsData.find(admin => admin.id === post.authorId);

    // enrich the post with author name
    const enrichedPost = {
        ...post,
        authorName: author ? author.name : "Unknown Author",
    };

    // Enrich all comments in the post
    if (enrichedPost.comments && Array.isArray(enrichedPost.comments)) {
        enrichedPost.comments = enrichedPost.comments.map(enrichCommentWithUserData);
    }

    return enrichedPost;
}


// Blog controller: Get blog profiles page
exports.getBlogProfiles = (req, res) => {
    res.render("blog-profiles", { authors: adminsData });;
};

// Blog controller: Get blog posts by author
exports.getBlogPage = (req, res) => {
    const { authorId } = req.params;

    // Get posts for this author
    let authorPosts = blogPostsData.filter(post => post.authorId === authorId);

    // Enrich all posts with author and comment data
    authorPosts = authorPosts.map(enrichPostWithAuthorData);

    // Find author details
    const author = adminsData.find(admin => admin.id === authorId);

    res.render("blog-page", {
        posts: authorPosts,
        author,
        authorId
    });
};

// Blog controller: Get single blog post
exports.getBlogContent = (req, res) => {
    const { postId } = req.params;

    // Find the post
    let post = blogPostsData.find(p => p.postId === postId);

    if (!post) {
        return res.status(404).render("error", { message: "Blog post not found" });
    }

    // Enrich post with author and comment user data
    post = enrichPostWithAuthorData(post);

    res.render("blog-content", { post });
};

// Blog controller: Add a comment to a blog post
exports.addComment = (req, res) => {
    try {
        // Check if user is logged in
        if (!req.session || !req.session.user) {
            return res.status(401).redirect('/login');
        }

        const { postId } = req.params;
        const { commentText } = req.body;

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        // Find the blog post
        const post = blogPostsData.find(p => p.postId === postId);

        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Initialize comments array if it doesn't exist
        if (!post.comments) {
            post.comments = [];
        }

        // Create new comment object
        const newComment = {
            commentId: `COM${Date.now()}`, // Generate unique comment ID
            userId: req.session.user.id,
            userName: req.session.user.username,
            text: commentText.trim(),
            timestamp: new Date().toISOString()
        };

        // Add comment to the post
        post.comments.push(newComment);

        // Save the updated blog posts data
        saveBlogPostsData();

        console.log(`✅ Comment added to post ${postId} by user ${req.session.user.username}`);

        // Redirect back to the blog post
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error adding comment:', error);
        res.status(500).render("error", {
            message: "An error occurred while posting your comment. Please try again.",
            error: error.message
        });
    }
};

const productsData = JSON.parse(fs.readFileSync(path.join("./data/products.json"), "utf8"));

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

// Controller function to handle the '/purchase' route 
exports.getPurchase = (req, res) => {
    const isAuthenticated = req.session && req.session.user;

    const currentUser = isAuthenticated ? req.session.user : null;

    let totalAmount = 0;
    let subtotal = 0;
    let shippingCost = 5.99;
    let userPaymentMethods = [];
    let fullUserData = null;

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

            const userId = fullUserData.userId || fullUserData.id;
            const userCart = findOrCreateUserCart(userId);

            subtotal = userCart.items.reduce((sum, item) => {
                const product = productsData.find(p => p.productId === item.productId);
                return sum + (item.quantity * (product ? product.price : 0));
            }, 0);

            totalAmount = subtotal + shippingCost;
        }
    }

    console.log('User payment methods:', userPaymentMethods.length);

    res.render("purchase-page", {
        isAuthenticated: isAuthenticated,
        users: fullUserData || currentUser,
        totalAmount: totalAmount || 0,
        subtotal: subtotal,
        shippingCost: shippingCost,
        userPaymentData: userPaymentMethods,
        safeBaseTotal: subtotal,
        defaultShippingPrice: shippingCost
    });
};
exports.getPurchase = (req, res) => {
    const isAuthenticated = req.session && req.session.user;

    const currentUser = isAuthenticated ? req.session.user : null;

    let totalAmount = 0;
    let subtotal = 0;
    let shippingCost = 5.99;
    let userPaymentMethods = [];
    let fullUserData = null;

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

            const userId = fullUserData.userId || fullUserData.id;
            const userCart = findOrCreateUserCart(userId);

            subtotal = userCart.items.reduce((sum, item) => {
                const product = productsData.find(p => p.productId === item.productId);
                return sum + (item.quantity * (product ? product.price : 0));
            }, 0);

            totalAmount = subtotal + shippingCost;
        }
    }

    console.log('User payment methods:', userPaymentMethods.length);

    res.render("purchase-page", {
        isAuthenticated: isAuthenticated,
        users: fullUserData || currentUser,
        totalAmount: totalAmount || 0,
        subtotal: subtotal,
        shippingCost: shippingCost,
        userPaymentData: userPaymentMethods,
        safeBaseTotal: subtotal,
        defaultShippingPrice: shippingCost
    });
};
// Controller function to handle the '/sitemap' route
exports.getSiteMap = (req, res) => {
    res.render("sitemap");
};