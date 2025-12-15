const path = require('path');
const fs = require("fs");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Load data
let usersData = [];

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

// Helper function to get random avatar
function getRandomAvatar() {
    const avatars = [
        '/images/user-ava-1.png',
        '/images/user-ava-2.png',
        '/images/user-ava-3.png',
        '/images/user-ava-4.png',
        '/images/user-ava-5.png',
        '/images/user-ava-6.png'
    ];
    return avatars[Math.floor(Math.random() * avatars.length)];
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

// Check username availability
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

// Authenticate login
exports.authenticateLogin = async (req, res) => {
    try {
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

        if (user.status && user.status !== 'active') {
            return res.render('login-page', {
                error: `Your account is ${user.status}. Please contact support.`,
                success: null,
                email: email
            });
        }

        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.render('login-page', {
                error: 'Account error. Please contact support.',
                success: null,
                email: email
            });
        }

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

        user.lastLogin = new Date().toISOString();
        saveUsersData();

        const sessionData = {
            id: user.userId || user.id,
            userId: user.userId || user.id,
            username: user.username,
            email: user.email,
            fullname: user.fullname,
            firstname: user.firstname,
            lastname: user.lastname,
            phone: user.phone,
            avatar: user.avatar || getRandomAvatar(),
            loginTime: new Date().toISOString(),
            rememberMe: rememberMe === 'on'
        };

        req.session.user = sessionData;

        if (rememberMe === 'on') {
            req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
            console.log(`✅ Remember Me enabled for ${user.username} - Session extended to 30 days`);
        } else {
            req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days
        }

        console.log(`✅ Successful login: ${user.username} (${user.email})`);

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

// Show login page
exports.login = (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect('/account');
    }

    res.render("login-page", {
        error: null,
        success: null,
        user: null
    });
};

// Require authentication middleware
exports.requireAuth = (req, res, next) => {
    if (req.session && req.session.user) {
        req.session.touch();
        next();
    } else {
        req.session.redirectTo = req.originalUrl;
        res.redirect('/login');
    }
};

// Logout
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

// Show create account page
exports.createAccount = (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect('/account');
    }

    res.render("create-account", {
        error: null,
        success: null,
        user: null
    });
};

// Process registration
exports.processRegistration = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errorMessages = errors.array().map(err => err.msg);
            return res.render('create-account', {
                error: errorMessages.join(', '),
                success: null,
                formData: req.body
            });
        }

        const { username, fullname, email, phone, password, gender, day, month, year } = req.body;

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const maxUserId = usersData.length > 0
            ? Math.max(...usersData.map(u => {
                const id = u.userId || u.id;
                return typeof id === 'string' ? parseInt(id.replace(/\D/g, '')) : id;
            }))
            : 2000;
        const newUserId = `U${maxUserId + 1}`;

        const newUser = {
            userId: newUserId,
            id: newUserId,
            username: username.trim(),
            fullname: fullname.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            password: hashedPassword,
            gender,
            dob: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            dateOfBirth: {
                day: parseInt(day),
                month: parseInt(month),
                year: parseInt(year)
            },
            avatar: getRandomAvatar(),
            createdAt: new Date().toISOString(),
            lastLogin: null,
            isActive: true,
            status: 'active',
            loginAttempts: 0,
            accountVerified: true
        };

        usersData.push(newUser);
        saveUsersData();

        console.log(`✅ New user registered: ${newUser.username} (${newUser.email})`);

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

// Get account page
exports.getAccount = (req, res) => {
    if (!req.session || !req.session.user) {
        req.session.redirectTo = '/account';
        return res.redirect('/login');
    }

    const user = usersData.find(u => u.userId === req.session.user.userId);

    if (!user) {
        req.session.destroy();
        return res.redirect('/login');
    }

    const dobFormatted = user.dob ? new Date(user.dob).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }) : 'Not provided';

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

// Get current user
exports.getCurrentUser = (req) => {
    if (req.session && req.session.user) {
        return usersData.find(u => u.id === req.session.user.id);
    }
    return null;
};

// Configure email transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// Show forgot password page
exports.forgotPassword = (req, res) => {
    res.render("reset-password", {
        token: null,
        error: null,
        success: null
    });
};

// Process forgot password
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

        const user = usersData.find(u =>
            u.email.toLowerCase() === email.toLowerCase()
        );

        if (!user) {
            return res.render('reset-password', {
                token: null,
                success: 'If an account with that email exists, we\'ve sent you a password reset link.',
                error: null
            });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = Date.now() + 3600000; // 1 hour

        user.resetToken = resetToken;
        user.resetExpiry = resetTokenExpiry;
        saveUsersData();

        const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`;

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
            console.log(`🔗 Reset link: ${resetUrl}`);

            res.render('reset-password', {
                token: null,
                success: 'Password reset link has been sent to your email. Please check your inbox.',
                error: null
            });

        } catch (emailError) {
            console.error('❌ Email sending error:', emailError);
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

// Show reset password page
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

// Process reset password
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

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        user.password = hashedPassword;
        user.resetToken = null;
        user.resetExpiry = null;
        user.lastPasswordChange = new Date().toISOString();
        saveUsersData();

        console.log(`✅ Password reset successful for: ${user.email}`);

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

// Change password
exports.changePassword = async (req, res) => {
    try {
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'You must be logged in to change your password'
            });
        }

        const { currentPassword, newPassword, confirmPassword } = req.body;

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

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
            });
        }

        const user = usersData.find(u => u.userId === req.session.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.status(500).json({
                success: false,
                message: 'Password change failed. Please contact support.'
            });
        }

        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, storedHash);
        if (!isCurrentPasswordValid) {
            console.log(`❌ Failed password change attempt for: ${user.email} - incorrect current password`);
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        const isSamePassword = await bcrypt.compare(newPassword, storedHash);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from current password'
            });
        }

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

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

// Verify current password
exports.verifyCurrentPassword = async (req, res) => {
    try {
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'You must be logged in to verify your password'
            });
        }

        const { currentPassword } = req.body;

        if (!currentPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password is required'
            });
        }

        const user = usersData.find(u => u.userId === req.session.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const storedHash = user.password || user.passwordHash;

        if (!storedHash) {
            console.error(`❌ No password hash found for user: ${user.email}`);
            return res.status(500).json({
                success: false,
                message: 'Password verification failed. Please contact support.'
            });
        }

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

// Check authentication status
exports.authStatus = (req, res) => {
    if (req.session && req.session.user) {
        res.json({
            authenticated: true,
            user: {
                username: req.session.user.username,
                userId: req.session.user.userId
            }
        });
    } else {
        res.json({ authenticated: false });
    }
};

// Serve users data via API
exports.apiUser = (req, res) => {
    try {
        const usersPath = path.join(__dirname, '..', 'data', 'users.json');
        console.log('📂 Reading users from:', usersPath);

        if (!fs.existsSync(usersPath)) {
            console.error('❌ users.json file not found at:', usersPath);
            return res.status(404).json({ error: 'Users file not found' });
        }

        const usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8'));

        const usersForSearch = usersData.map(user => ({
            userId: user.userId,
            username: user.username
        }));

        console.log(`✅ Serving ${usersForSearch.length} users for search`);
        res.json(usersForSearch);
    } catch (error) {
        console.error('❌ Error serving users data:', error);
        res.status(500).json({ error: 'Failed to load users data', details: error.message });
    }
};

// If you need additional exports, add them here
// Example:
exports.getAllUsers = (req, res) => {
    try {
        const usersForResponse = usersData.map(user => ({
            userId: user.userId,
            username: user.username,
            email: user.email,
            avatar: user.avatar
        }));
        res.json(usersForResponse);
    } catch (error) {
        console.error('❌ Error getting users:', error);
        res.status(500).json({ error: 'Failed to get users' });
    }
};
