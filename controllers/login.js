const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// Import database models
const User = require("../db/user");
const Admin = require("../db/admin");
const Cart = require("../db/cart");
const Order = require("../db/order");

// Load admins data from database instead of JSON (keeping JSON as fallback)
let adminsData = [];
async function loadAdminsFromDatabase() {
  try {
    console.log("🔄 Loading admins from database...");
    const admins = await Admin.find({});
    adminsData = admins.map((admin) => ({
      id: admin.id,
      username: admin.username,
      name: admin.name,
      email: admin.email,
      password: admin.password,
      image: admin.image || admin.avatar,
      avatar: admin.avatar || admin.image,
      role: admin.role,
      permissions: admin.permissions,
      lastLogin: admin.lastLogin,
      loginCount: admin.loginCount,
    }));
    console.log(`✅ Loaded ${adminsData.length} admins from database`);
    return adminsData;
  } catch (error) {
    console.error("❌ Error loading admins from database:", error);

    // Fallback to JSON file
    try {
      const adminsPath = "./data/admins.json";
      if (fs.existsSync(adminsPath)) {
        adminsData = JSON.parse(fs.readFileSync(adminsPath, "utf8"));
        console.log(
          `📝 Fallback: Loaded ${adminsData.length} admins from JSON file`
        );
        return adminsData;
      }
    } catch (jsonError) {
      console.error("❌ Error loading admins from JSON fallback:", jsonError);
    }

    return [];
  }
}

// Initialize admins data on startup
(async () => {
  adminsData = await loadAdminsFromDatabase();
})();

// Helper function to check if user is admin
function isUserAdmin(username, email) {
  return adminsData.some(
    (admin) =>
      (admin.username &&
        admin.username.toLowerCase() === username.toLowerCase()) ||
      (admin.email && admin.email.toLowerCase() === email.toLowerCase())
  );
}

// Helper function to get random avatar
function getRandomAvatar() {
  const avatars = [
    "/images/user-ava-1.png",
    "/images/user-ava-2.png",
    "/images/user-ava-3.png",
    "/images/user-ava-4.png",
    "/images/user-ava-5.png",
    "/images/user-ava-6.png",
  ];
  return avatars[Math.floor(Math.random() * avatars.length)];
}

// Validation middleware for login
const loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email or username is required")
    .isLength({ min: 3 })
    .withMessage("Must be at least 3 characters long"),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

// Validation middleware for registration
const registrationValidation = [
  body("username")
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage("Username must be between 3-20 characters")
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage("Username can only contain letters, numbers, and underscores")
    .custom(async (username) => {
      // Check against the database
      const existingUser = await User.findOne({
        username: { $regex: `^${username}$`, $options: "i" },
      });
      if (existingUser) {
        throw new Error(
          `Username "${username}" is already taken. Please choose a different username.`
        );
      }
      return true;
    }),
  body("email")
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email address")
    .custom(async (email) => {
      // Check against the database
      const existingUser = await User.findOne({
        email: { $regex: `^${email}$`, $options: "i" },
      });
      if (existingUser) {
        throw new Error(
          `Email "${email}" is already registered. Please use a different email or try logging in.`
        );
      }
      return true;
    }),
  body("phone")
    .matches(/^[0-9]{10,15}$/)
    .withMessage("Phone number must be 10-15 digits"),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
  body("gender")
    .isIn(["male", "female"])
    .withMessage("Please select a valid gender"),
  body("day")
    .isInt({ min: 1, max: 31 })
    .withMessage("Please select a valid day"),
  body("month")
    .isInt({ min: 1, max: 12 })
    .withMessage("Please select a valid month"),
  body("year")
    .isInt({ min: 1950, max: 2010 })
    .withMessage("Please select a valid birth year"),
];

// Add this new function for real-time username checking
exports.checkUsernameAvailability = async (req, res) => {
  try {
    const { username } = req.query;

    if (!username) {
      return res.json({ available: false, message: "Username is required" });
    }

    if (username.length < 3 || username.length > 20) {
      return res.json({
        available: false,
        message: "Username must be between 3-20 characters",
      });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.json({
        available: false,
        message: "Username can only contain letters, numbers, and underscores",
      });
    }

    // Check if username exists in the database
    const existingUser = await User.findOne({
      username: { $regex: `^${username}$`, $options: "i" },
    });

    if (existingUser) {
      return res.json({
        available: false,
        message: `Username "${username}" is already taken. Please choose a different username.`,
      });
    }

    res.json({
      available: true,
      message: `Username "${username}" is available!`,
    });
  } catch (error) {
    console.error("Username check error:", error);
    res
      .status(500)
      .json({ error: "Server error checking username availability" });
  }
};

// Add this new function for real-time email checking
exports.checkEmailExists = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.json({
        exists: false,
        message: "Email is required"
      });
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.json({
        exists: false,
        message: "Please enter a valid email address"
      });
    }

    // Check if email exists in the database
    const existingUser = await User.findOne({
      email: { $regex: `^${email}$`, $options: "i" },
    });

    if (existingUser) {
      return res.json({
        exists: true,
        message: `Email is registered! You can reset your password.`,
        username: existingUser.username
      });
    } else {
      return res.json({
        exists: false,
        message: `Email "${email}" is not registered. Please check your email or create a new account.`
      });
    }

  } catch (error) {
    console.error("Email check error:", error);
    res.status(500).json({
      exists: false,
      error: "Server error checking email"
    });
  }
};

// Controller function to verify reset code
exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    console.log(`🔍 Verifying reset code for email: ${email}, code: ${code}`);

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: "Email and verification code are required",
      });
    }

    // Validate code format
    if (!/^[0-9]{6}$/.test(code)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit code",
      });
    }

    // Find user with valid reset code that hasn't expired
    const user = await User.findOne({
      email: { $regex: `^${email}$`, $options: "i" },
      resetCode: code,
      resetCodeExpiry: { $gt: Date.now() },
    });

    if (!user) {
      console.log(`❌ Invalid or expired code for email: ${email}`);

      // Check if user exists but code is wrong/expired
      const userExists = await User.findOne({
        email: { $regex: `^${email}$`, $options: "i" },
      });

      if (!userExists) {
        return res.status(400).json({
          success: false,
          message: "Email address not found. Please check your email or create an account.",
        });
      }

      // User exists but code is wrong or expired
      const userWithCode = await User.findOne({
        email: { $regex: `^${email}$`, $options: "i" },
        resetCode: code,
      });

      if (userWithCode) {
        return res.status(400).json({
          success: false,
          message: "Your verification code has expired. Please request a new password reset.",
        });
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid verification code. Please check the code from your email.",
        });
      }
    }

    // Generate a temporary session token for password reset
    const tempResetToken = crypto.randomBytes(32).toString("hex");
    const tempTokenExpiry = Date.now() + 1800000; // 30 minutes

    // Store temporary token in user data and clear the reset code
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          tempResetToken: tempResetToken,
          tempTokenExpiry: tempTokenExpiry,
        },
        $unset: {
          resetCode: 1,
          resetCodeExpiry: 1,
        },
      }
    );

    console.log(`✅ Reset code verified successfully for: ${email}`);

    res.json({
      success: true,
      message: "Verification code confirmed! You can now set your new password.",
      tempToken: tempResetToken,
    });

  } catch (error) {
    console.error("❌ Verify reset code error:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while verifying your code. Please try again.",
    });
  }
};

// Controller function to handle POST '/login' route with authentication
exports.authenticateLogin = async (req, res) => {
  try {
    // Validate form inputs
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map((err) => err.msg);
      return res.render("login-page", {
        error: errorMessages.join(", "),
        success: null,
        email: req.body.email || "",
      });
    }

    const { email, password, rememberMe } = req.body;

    console.log(`🔐 Login attempt for: ${email}`);

    // Check if it's an admin login first (now using database)
    const admin = await Admin.findOne({
      $or: [
        { email: { $regex: `^${email}$`, $options: "i" } },
        { username: { $regex: `^${email}$`, $options: "i" } },
      ],
    });

    if (admin) {
      console.log(`👨‍💼 Admin account found: ${admin.username}`);

      // Verify admin password
      if (!admin.password) {
        console.error(`❌ No password hash found for admin: ${admin.email}`);
        return res.render("login-page", {
          error: "Admin account error. Please contact support.",
          success: null,
          email: email,
        });
      }

      const isAdminPasswordValid = await bcrypt.compare(
        password,
        admin.password
      );
      console.log(
        `🔐 Admin password validation result: ${isAdminPasswordValid}`
      );

      if (!isAdminPasswordValid) {
        console.log(
          `❌ Failed admin login attempt for: ${email} - incorrect password`
        );
        return res.render("login-page", {
          error: "Invalid email/username or password",
          success: null,
          email: email,
        });
      }

      console.log(`✅ Admin authentication successful for: ${admin.username}`);

      // Update admin login stats in database
      await Admin.updateOne(
        { _id: admin._id },
        {
          $set: { lastLogin: new Date() },
          $inc: { loginCount: 1 },
        }
      );

      // Create admin session with database data
      const sessionData = {
        id: admin.username, // Use username as ID to match authorId in blog posts
        userId: admin.id, // Store the actual ID for reference
        adminId: admin.id, // Store admin ID separately
        username: admin.username,
        email: admin.email,
        name: admin.name,
        avatar: admin.avatar || admin.image || getRandomAvatar(),
        loginTime: new Date().toISOString(),
        rememberMe: rememberMe === "on",
        isAdmin: true,
        role: admin.role,
        permissions: admin.permissions || [],
        cart: { items: [] },
        orders: [],
        // Add additional admin-specific data
        lastLogin: admin.lastLogin,
        loginCount: admin.loginCount + 1,
        createdAt: admin.createdAt,
      };

      req.session.user = sessionData;

      // Extend session expiry if "Remember Me" is checked
      if (rememberMe === "on") {
        req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
        console.log(
          `✅ Remember Me enabled for admin ${admin.username} - Session extended to 30 days`
        );
      } else {
        req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days
      }

      console.log(
        `✅ Successful admin login: ${admin.username} (${admin.email})`
      );

      // Redirect to admin user management page instead of blog admin
      res.redirect("/admin");
      return;
    }

    // Find regular user by email or username in database
    const user = await User.findOne({
      $or: [
        { email: { $regex: `^${email}$`, $options: "i" } },
        { username: { $regex: `^${email}$`, $options: "i" } },
      ],
    });

    if (!user) {
      console.log(`❌ User not found: ${email}`);
      return res.render("login-page", {
        error: "Invalid email/username or password",
        success: null,
        email: email,
      });
    }

    console.log(`🔍 Found user: ${user.username || user.email}`);
    console.log(`🔍 User has password field: ${!!user.password}`);
    console.log(`🔍 User has passwordHash field: ${!!user.passwordHash}`);

    // Check if user account status (only if status field exists)
    if (user.status && user.status !== "active") {
      return res.render("login-page", {
        error: `Your account is ${user.status}. Please contact support.`,
        success: null,
        email: email,
      });
    }

    // Get the stored password hash (check both fields for backwards compatibility)
    const storedHash = user.password || user.passwordHash;

    if (!storedHash) {
      console.error(`❌ No password hash found for user: ${user.email}`);
      return res.render("login-page", {
        error: "Account error. Please contact support.",
        success: null,
        email: email,
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, storedHash);

    console.log(`🔐 Password validation result: ${isPasswordValid}`);

    if (!isPasswordValid) {
      console.log(`❌ Failed login attempt for: ${email} - incorrect password`);
      return res.render("login-page", {
        error: "Invalid email/username or password",
        success: null,
        email: email,
      });
    }

    // Update last login time in database
    await User.updateOne(
      { _id: user._id },
      {
        $set: { lastLogin: new Date() },
        $inc: { loginCount: 1 },
      }
    );

    // Get user's cart and orders from database
    const userId = user.userId || user.id;

    let userCart = { items: [] };
    try {
      const cartDoc = await Cart.findOne({ user_id: userId });
      if (cartDoc && cartDoc.items && cartDoc.items.length > 0) {
        userCart = cartDoc;
      }
    } catch (cartError) {
      console.error("Error fetching user cart:", cartError);
    }

    // Note: Orders feature not yet implemented in MongoDB
    let userOrders = [];
    try {
      userOrders = await Order.find({ user_id: userId }).sort({
        created_date: -1,
      });
    } catch (orderError) {
      console.error("Error fetching user orders:", orderError);
    }

    // Create session with user data, cart, and orders
    const sessionData = {
      id: user.userId || user.id,
      userId: user.userId || user.id,
      username: user.username,
      email: user.email,
      fullname: user.fullname,
      firstname: user.firstname || user.firstName,
      lastname: user.lastname || user.lastName,
      phone: user.phone,
      avatar: user.avatar || getRandomAvatar(),
      loginTime: new Date().toISOString(),
      rememberMe: rememberMe === "on",
      cart: userCart,
      orders: userOrders,
      isAdmin: false,
    };

    req.session.user = sessionData;

    // Extend session expiry if "Remember Me" is checked
    if (rememberMe === "on") {
      req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
      console.log(
        `✅ Remember Me enabled for ${user.username} - Session extended to 30 days`
      );
    } else {
      req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days (default)
    }

    console.log(
      `✅ Successful login: ${user.username} (${user.email}) - Cart: ${userCart.items?.length || 0
      } items, Orders: ${userOrders.length}`
    );

    // Redirect to home page after successful login
    // Or use stored redirect path if it exists
    const redirectTo = req.session.redirectTo || "/";
    delete req.session.redirectTo;

    res.redirect(redirectTo);
  } catch (error) {
    console.error("❌ Login authentication error:", error);
    res.render("login-page", {
      error: "An error occurred during login. Please try again.",
      success: null,
      email: req.body.email || "",
    });
  }
};

// Controller function to handle GET '/login' route
exports.login = (req, res) => {
  // If user is already logged in, redirect to home page instead of account page
  if (req.session && req.session.user) {
    return res.redirect("/");
  }

  res.render("login-page", {
    error: null,
    success: null,
    user: null,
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
    res.redirect("/login");
  }
};

// Controller function to handle logout
exports.logout = (req, res) => {
  const username = req.session.user ? req.session.user.username : "Unknown";

  req.session.destroy((err) => {
    if (err) {
      console.error("❌ Logout error:", err);
      return res.redirect("/account");
    }

    console.log(`👋 User logged out: ${username}`);
    res.redirect("/login");
  });
};

// Controller function to handle GET '/create-account' route
exports.createAccount = (req, res) => {
  // If user is already logged in, redirect to home page instead of account page
  if (req.session && req.session.user) {
    return res.redirect("/");
  }

  res.render("create-account", {
    error: null,
    success: null,
    user: null,
  });
};

// Controller function to handle POST '/create-account' route with registration
exports.processRegistration = async (req, res) => {
  try {
    // Validate form inputs
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map((err) => err.msg);
      return res.render("create-account", {
        error: errorMessages.join(", "),
        success: null,
        formData: req.body, // Keep form data to repopulate
      });
    }

    const {
      username,
      fullname,
      email,
      phone,
      password,
      gender,
      day,
      month,
      year,
    } = req.body;

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Generate unique user ID
    const lastUser = await User.findOne({}).sort({ userId: -1 });
    let newUserIdNum = 2001; // Starting ID
    if (lastUser && lastUser.userId) {
      const lastIdNum =
        typeof lastUser.userId === "string"
          ? parseInt(lastUser.userId.replace(/\D/g, ""))
          : lastUser.userId;
      newUserIdNum = lastIdNum + 1;
    }
    const newUserId = `U${newUserIdNum}`;

    // Create user object
    const newUser = new User({
      userId: newUserId,
      id: newUserId,
      username: username.trim(),
      fullname: fullname.trim(),
      firstname: fullname.trim().split(" ")[0] || fullname.trim(),
      lastname: fullname.trim().split(" ").slice(1).join(" ") || "",
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: hashedPassword, // Store as 'password' field
      gender,
      dob: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
        2,
        "0"
      )}`,
      dateOfBirth: {
        day: parseInt(day),
        month: parseInt(month),
        year: parseInt(year),
      },
      avatar: getRandomAvatar(),
      createdAt: new Date(),
      lastLogin: new Date(), // Set initial login time
      isActive: true,
      status: "active",
      loginAttempts: 0,
      loginCount: 1, // First login
      accountVerified: true,
    });

    // Save to database
    await newUser.save();

    console.log(
      `✅ New user registered: ${newUser.username} (${newUser.email}) with ID: ${newUserId}`
    );

    // Get user's cart (empty for new user)
    const userCart = { items: [] };

    // Create session for automatic login
    const sessionData = {
      id: newUser.userId,
      userId: newUser.userId,
      username: newUser.username,
      email: newUser.email,
      fullname: newUser.fullname,
      firstname: newUser.firstname,
      lastname: newUser.lastname,
      phone: newUser.phone,
      avatar: newUser.avatar,
      loginTime: new Date().toISOString(),
      rememberMe: false,
      cart: userCart,
      orders: [],
      isAdmin: false,
    };

    req.session.user = sessionData;

    // Set session expiry (7 days default)
    req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days

    console.log(`🔐 Auto-login successful for new user: ${newUser.username}`);

    // For AJAX requests, return JSON response
    if (
      req.headers["content-type"]?.includes("application/json") ||
      req.headers.accept?.includes("application/json")
    ) {
      return res.json({
        success: true,
        message: "Account created successfully! Welcome to Beauty Forum!",
        redirect: "/",
        user: {
          username: newUser.username,
          email: newUser.email,
          avatar: newUser.avatar,
        },
      });
    }

    // For regular form submission, redirect to home page
    res.redirect("/");
  } catch (error) {
    console.error("❌ Registration error:", error);

    // Handle duplicate key errors
    if (error.code === 11000) {
      let duplicateField = "field";
      let errorMessage = "This information is already registered.";

      if (error.keyPattern?.email) {
        duplicateField = "email";
        errorMessage =
          "This email is already registered. Please use a different email or try logging in.";
      } else if (error.keyPattern?.username) {
        duplicateField = "username";
        errorMessage =
          "This username is already taken. Please choose a different username.";
      } else if (error.keyPattern?.userId) {
        duplicateField = "user ID";
        errorMessage = "Account creation failed. Please try again.";
      }

      // For AJAX requests
      if (
        req.headers["content-type"]?.includes("application/json") ||
        req.headers.accept?.includes("application/json")
      ) {
        return res.status(400).json({
          success: false,
          error: errorMessage,
          field: duplicateField,
        });
      }

      return res.render("create-account", {
        error: errorMessage,
        success: null,
        formData: req.body,
      });
    }

    const errorMessage =
      "An error occurred during registration. Please try again.";

    // For AJAX requests
    if (
      req.headers["content-type"]?.includes("application/json") ||
      req.headers.accept?.includes("application/json")
    ) {
      return res.status(500).json({
        success: false,
        error: errorMessage,
      });
    }

    res.render("create-account", {
      error: errorMessage,
      success: null,
      formData: req.body,
    });
  }
};

// Controller function to handle the '/account' route
exports.getAccount = async (req, res) => {
  // Check if user is authenticated
  if (!req.session || !req.session.user) {
    req.session.redirectTo = "/account";
    return res.redirect("/login");
  }

  try {
    let accountUser = null;
    let dobFormatted = "Not provided";
    let dobDay = "",
      dobMonth = "",
      dobYear = "";

    // Check if user is admin
    if (req.session.user.isAdmin) {
      // Fetch admin data from database
      accountUser = await Admin.findOne({ id: req.session.user.adminId });

      if (!accountUser) {
        // Admin not found in database, destroy session
        req.session.destroy();
        return res.redirect("/login");
      }

      // Format admin data for display
      dobFormatted = "Admin Account";

      console.log(
        `📄 Rendering account page for admin: ${accountUser.username}`
      );

      res.render("account-page", {
        accountUser: {
          ...accountUser.toObject(),
          // Map admin fields to account page expected fields
          fullname: accountUser.name,
          firstname: accountUser.name.split(" ")[0] || accountUser.name,
          lastname: accountUser.name.split(" ").slice(1).join(" ") || "",
          phone: accountUser.phone || "Not provided",
          gender: accountUser.gender || "Not specified",
          dob: dobFormatted,
          // Admin-specific fields
          role: accountUser.role,
          permissions: accountUser.permissions,
          loginCount: accountUser.loginCount,
          isAdmin: true,
        },
        sessionUser: req.session.user,
        dobFormatted: dobFormatted,
        dobDay: dobDay,
        dobMonth: dobMonth,
        dobYear: dobYear,
        isAdmin: true,
      });
    } else {
      // Regular user - fetch from User database
      accountUser = await User.findOne({ userId: req.session.user.userId });

      if (!accountUser) {
        // User not found in database, destroy session
        req.session.destroy();
        return res.redirect("/login");
      }

      // Format date of birth for display
      dobFormatted = accountUser.dob
        ? new Date(accountUser.dob).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
        : "Not provided";

      // Parse dob for form fields
      if (accountUser.dob) {
        const dobDate = new Date(accountUser.dob);
        dobDay = dobDate.getDate();
        dobMonth = dobDate.toLocaleDateString("en-US", { month: "long" });
        dobYear = dobDate.getFullYear();
      }

      console.log(
        `📄 Rendering account page for user: ${accountUser.username}`
      );

      res.render("account-page", {
        accountUser: accountUser, // Database user data for the account page form
        sessionUser: req.session.user,
        dobFormatted: dobFormatted,
        dobDay: dobDay,
        dobMonth: dobMonth,
        dobYear: dobYear,
        isAdmin: false,
      });
    }
  } catch (error) {
    console.error("❌ Error fetching account data:", error);
    res.render("account-page", {
      error: "Unable to load account information. Please try again.",
      accountUser: null,
      sessionUser: req.session.user,
      isAdmin: req.session.user?.isAdmin || false,
    });
  }
};

// Helper function to check authentication (middleware)
exports.requireAuth = (req, res, next) => {
  if (req.session && req.session.user) {
    // Refresh session
    req.session.touch();
    next();
  } else {
    req.session.redirectTo = req.originalUrl;
    res.redirect("/login");
  }
};

// Function to get current user data from database
exports.getCurrentUser = async (req) => {
  if (req.session && req.session.user) {
    try {
      return await User.findOne({ userId: req.session.user.userId });
    } catch (error) {
      console.error("Error fetching current user:", error);
      return null;
    }
  }
  return null;
};

// Configure email transporter (supports Mailtrap or Gmail via .env)
function createTransportFromEnv() {
  const emailService = (process.env.EMAIL_SERVICE || "").trim(); // optional: 'gmail' to use Gmail service
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASSWORD || "").trim();

  if (emailService && emailService.toLowerCase() === "gmail") {
    return nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
  }

  const host = (process.env.EMAIL_HOST || "sandbox.smtp.mailtrap.io").trim();
  const port = parseInt(
    (process.env.EMAIL_PORT || "2525").toString().trim(),
    10
  );
  const secure = port === 465; // Mailtrap typically uses 2525 (not secure) or 587 (STARTTLS)

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

const transporter = createTransportFromEnv();

// Verify transporter configuration on startup
transporter.verify((error, success) => {
  if (error) {
    console.error("❌ Email transporter configuration error:", error.message);
    console.error("EMAIL_SERVICE:", process.env.EMAIL_SERVICE || "(mailtrap)");
    console.error("EMAIL_USER:", process.env.EMAIL_USER);
    console.error("EMAIL_HOST:", process.env.EMAIL_HOST);
    console.error("EMAIL_PORT:", process.env.EMAIL_PORT);
    console.error("EMAIL_PASSWORD exists:", !!process.env.EMAIL_PASSWORD);
  } else {
    console.log("✅ Email transporter is ready!");
  }
});

// Controller function to handle GET '/forgot-password' route
exports.forgotPassword = (req, res) => {
  res.render("forgot-password", {
    error: null,
    success: null,
  });
};

// Controller function to handle POST '/forgot-password' route
exports.processForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.render("forgot-password", {
        error: "Email address is required",
        success: null,
        email: email,
      });
    }

    // Find user by email in database
    const user = await User.findOne({
      email: { $regex: `^${email}$`, $options: "i" },
    });

    if (!user) {
      // Return specific error message for unregistered email
      return res.render("forgot-password", {
        error: `Email "${email}" is not registered. Please check your email or create a new account.`,
        success: null,
        email: email,
      });
    }

    // Generate 6-digit code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetCodeExpiry = Date.now() + 900000; // 15 minutes

    // Store reset code in user data in database
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          resetCode: resetCode,
          resetCodeExpiry: resetCodeExpiry,
        },
      }
    );

    // Send email with 6-digit code
    try {
      await transporter.sendMail({
        from: "noreply@beautyforum.local",
        to: email,
        subject: "Password Reset Code - Beauty Forum",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p>Hello ${user.username},</p>
            <p>You requested a password reset for your Beauty Forum account.</p>
            <p>Use the 6-digit code below to reset your password:</p>
            <div style="text-align: center; margin: 30px 0;">
              <div style="background-color: #f0f0f0; padding: 20px; border-radius: 5px; 
                          letter-spacing: 5px; font-size: 32px; font-weight: bold; color: #007bff;">
                ${resetCode}
              </div>
            </div>
            <p style="color: #666; font-size: 14px;">This code will expire in 15 minutes.</p>
            <p style="color: #666; font-size: 14px;">
              Your new password must contain at least 8 characters, including uppercase, lowercase, number, and special character.
            </p>
            <p style="color: #666; font-size: 14px;">
              If you didn't request this password reset, please ignore this email.
            </p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
            <p style="color: #999; font-size: 12px;">Beauty Forum Support Team</p>
          </div>
        `,
      });

      console.log(`📧 Password reset code sent to: ${user.email}`);
      console.log(`🔑 Reset code: ${resetCode}`); // For development testing

      // Redirect to reset-password page instead of showing success message
      return res.redirect('/reset-password');

    } catch (emailError) {
      console.error("❌ Email sending error:", emailError.message || emailError);
      console.log(`🔑 Reset code (email failed): ${resetCode}`);

      // Still redirect to reset-password page even if email fails
      // The code is still stored in the database
      return res.redirect('/reset-password');
    }
  } catch (error) {
    console.error("❌ Forgot password error:", error);
    res.render("forgot-password", {
      error: "An error occurred. Please try again.",
      success: null,
      email: req.body.email || "",
    });
  }
};

// Controller function to handle GET '/reset-password' route
exports.resetPassword = async (req, res) => {
  const tempToken = (req.query.tempToken || "").trim();
  const codeVerified = !!tempToken;

  // If there's a tempToken, verify it's still valid
  if (tempToken) {
    try {
      const user = await User.findOne({
        tempResetToken: tempToken,
        tempTokenExpiry: { $gt: Date.now() },
      });

      if (!user) {
        // Token is invalid or expired
        return res.render("reset-password", {
          error: "Your session has expired. Please start the password reset process again.",
          success: null,
          codeVerified: false,
          tempToken: null,
        });
      }
    } catch (error) {
      console.error("❌ Error validating temp token:", error);
      return res.render("reset-password", {
        error: "An error occurred. Please try again.",
        success: null,
        codeVerified: false,
        tempToken: null,
      });
    }
  }

  res.render("reset-password", {
    error: null,
    success: null,
    codeVerified,
    tempToken: tempToken || null,
  });
};

// Controller function to handle POST '/reset-password' route
exports.processResetPassword = async (req, res) => {
  try {
    const { tempToken, password, confirmPassword } = req.body;
    const wantsJson =
      (req.headers["content-type"] || "").includes("application/json") ||
      (req.headers.accept || "").includes("application/json");

    if (!tempToken) {
      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired session. Please verify your code again.",
        });
      } else {
        return res.render("reset-password", {
          error: "Invalid or expired session. Please verify your code again.",
          success: null,
          codeVerified: false,
        });
      }
    }

    if (!password || !confirmPassword) {
      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Both password fields are required",
        });
      } else {
        return res.render("reset-password", {
          error: "Both password fields are required",
          success: null,
          codeVerified: true,
          tempToken: tempToken,
        });
      }
    }

    if (password !== confirmPassword) {
      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Passwords do not match",
        });
      } else {
        return res.render("reset-password", {
          error: "Passwords do not match",
          success: null,
          codeVerified: true,
          tempToken: tempToken,
        });
      }
    }

    if (password.length < 8) {
      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 8 characters long",
        });
      } else {
        return res.render("reset-password", {
          error: "Password must be at least 8 characters long",
          success: null,
          codeVerified: true,
          tempToken: tempToken,
        });
      }
    }

    // Enhanced password strength validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
    if (!passwordRegex.test(password)) {
      const errorMessage = "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character";

      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      } else {
        return res.render("reset-password", {
          error: errorMessage,
          success: null,
          codeVerified: true,
          tempToken: tempToken,
        });
      }
    }

    // Find user with valid temp reset token
    const user = await User.findOne({
      tempResetToken: tempToken,
      tempTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid or expired session. Please request a new password reset.",
        });
      } else {
        return res.render("reset-password", {
          error:
            "Invalid or expired session. Please request a new password reset.",
          success: null,
          codeVerified: false,
        });
      }
    }

    // Check if new password is same as current password
    const storedHash = user.password || user.passwordHash;
    if (storedHash) {
      const isSamePassword = await bcrypt.compare(password, storedHash);
      if (isSamePassword) {
        const errorMessage = "New password cannot be the same as your previous password. Please choose a different password.";

        if (wantsJson) {
          return res.status(400).json({
            success: false,
            message: errorMessage,
          });
        } else {
          return res.render("reset-password", {
            error: errorMessage,
            success: null,
            codeVerified: true,
            tempToken: tempToken,
          });
        }
      }
    }

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Update user password and clear reset tokens in database
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: hashedPassword,
          lastPasswordChange: new Date(),
        },
        $unset: {
          tempResetToken: 1,
          tempTokenExpiry: 1,
        },
      }
    );

    console.log(`✅ Password reset successful for: ${user.email}`);

    // Respond appropriately for JSON (AJAX) vs standard form
    if (wantsJson) {
      return res.json({
        success: true,
        redirect: "/login",
        message:
          "Password successfully reset! You can now login with your new password.",
      });
    }

    // Render login page with success for non-AJAX
    res.render("login-page", {
      success:
        "Password successfully reset! You can now login with your new password.",
      error: null,
      email: user.email,
    });
  } catch (error) {
    console.error("❌ Reset password error:", error);
    const wantsJson =
      (req.headers["content-type"] || "").includes("application/json") ||
      (req.headers.accept || "").includes("application/json");

    const errorMessage = "An error occurred while resetting your password. Please try again.";

    if (wantsJson) {
      return res.status(500).json({
        success: false,
        message: errorMessage,
      });
    } else {
      return res.render("reset-password", {
        error: errorMessage,
        success: null,
        codeVerified: false,
      });
    }
  }
};

// Controller function to handle password change
exports.changePassword = async (req, res) => {
  try {
    // Check if user is authenticated
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: "You must be logged in to change your password",
      });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation do not match",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    // Password strength validation
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
      });
    }

    // Check if user is admin
    if (req.session.user.isAdmin) {
      // Handle admin password change
      const admin = await Admin.findOne({ id: req.session.user.adminId });

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found",
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        admin.password
      );
      if (!isCurrentPasswordValid) {
        console.log(
          `❌ Failed password change attempt for admin: ${admin.email} - incorrect current password`
        );
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      // Check if new password is same as current password
      const isSamePassword = await bcrypt.compare(newPassword, admin.password);
      if (isSamePassword) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from current password",
        });
      }

      // Hash new password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update admin password in database
      await Admin.updateOne(
        { _id: admin._id },
        {
          $set: {
            password: hashedPassword,
            lastPasswordChange: new Date(),
          },
        }
      );

      console.log(`✅ Password changed successfully for admin: ${admin.email}`);

      return res.json({
        success: true,
        message: "Admin password changed successfully!",
        lastPasswordChange: new Date(),
      });
    } else {
      // Handle regular user password change
      const user = await User.findOne({ userId: req.session.user.userId });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Get the stored password hash (check both password and passwordHash fields)
      const storedHash = user.password || user.passwordHash;

      if (!storedHash) {
        console.error(`❌ No password hash found for user: ${user.email}`);
        return res.status(500).json({
          success: false,
          message: "Password change failed. Please contact support.",
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        storedHash
      );
      if (!isCurrentPasswordValid) {
        console.log(
          `❌ Failed password change attempt for: ${user.email} - incorrect current password`
        );
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      // Check if new password is same as current password
      const isSamePassword = await bcrypt.compare(newPassword, storedHash);
      if (isSamePassword) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from current password",
        });
      }

      // Hash new password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update user password in database (store in 'password' field and remove 'passwordHash' if it exists)
      const updateData = {
        password: hashedPassword,
        lastPasswordChange: new Date(),
      };

      const unsetData = {};
      if (user.passwordHash) {
        unsetData.passwordHash = 1;
      }

      await User.updateOne(
        { _id: user._id },
        {
          $set: updateData,
          ...(Object.keys(unsetData).length > 0 && { $unset: unsetData }),
        }
      );

      console.log(`✅ Password changed successfully for: ${user.email}`);

      return res.json({
        success: true,
        message: "Password changed successfully!",
        lastPasswordChange: updateData.lastPasswordChange,
      });
    }
  } catch (error) {
    console.error("❌ Password change error:", error);
    res.status(500).json({
      success: false,
      message:
        "An error occurred while changing your password. Please try again.",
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
        message: "You must be logged in to verify your password",
      });
    }

    const { currentPassword } = req.body;

    // Validate input
    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password is required",
      });
    }

    // Check if user is admin
    if (req.session.user.isAdmin) {
      // Find admin in database
      const admin = await Admin.findOne({ id: req.session.user.adminId });

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found",
        });
      }

      // Verify admin password
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        admin.password
      );

      if (!isCurrentPasswordValid) {
        console.log(
          `❌ Password verification failed for admin: ${admin.email}`
        );
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      console.log(`✅ Password verified for admin: ${admin.email}`);
      return res.json({
        success: true,
        message: "Password verified successfully",
      });
    } else {
      // Find regular user in database
      const user = await User.findOne({ userId: req.session.user.userId });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Get the stored password hash (check both password and passwordHash fields)
      const storedHash = user.password || user.passwordHash;

      if (!storedHash) {
        console.error(`❌ No password hash found for user: ${user.email}`);
        return res.status(500).json({
          success: false,
          message: "Password verification failed. Please contact support.",
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        storedHash
      );
      if (!isCurrentPasswordValid) {
        console.log(`❌ Password verification failed for: ${user.email}`);
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect",
        });
      }

      console.log(`✅ Password verified for: ${user.email}`);
      return res.json({
        success: true,
        message: "Password verified successfully",
      });
    }
  } catch (error) {
    console.error("❌ Password verification error:", error);
    res.status(500).json({
      success: false,
      message:
        "An error occurred while verifying your password. Please try again.",
    });
  }
};

// Controller function to check authentication status /api/check-auth
exports.authStatus = (req, res) => {
  try {
    if (req.session && req.session.user) {
      res.json({
        authenticated: true,
        user: {
          userId: req.session.user.userId,
          username: req.session.user.username,
          email: req.session.user.email,
          isAdmin: req.session.user.isAdmin || false
        }
      });
    } else {
      res.json({
        authenticated: false,
        user: null
      });
    }
  } catch (error) {
    console.error('Auth status check error:', error);
    res.status(500).json({
      authenticated: false,
      error: 'Failed to check authentication status'
    });
  }
};

// Middleware to require admin authentication
exports.requireAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.isAdmin) {
    // Refresh session
    req.session.touch();
    next();
  } else {
    console.warn(
      `⚠️ Admin access denied for user: ${req.session?.user?.username || "Unknown"
      }`
    );
    // For API requests, return JSON error; for page requests, redirect to login
    if (req.path.startsWith("/api/")) {
      res.status(403).json({
        error:
          "Admin access required. You do not have permission to perform this action.",
      });
    } else {
      res.redirect("/login");
    }
  }
};
