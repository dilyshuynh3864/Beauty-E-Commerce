// =============================
// Home Page Controller Helpers
// =============================

// --- Filter Dropdown Logic ---
function collectFilterData(filterDropdown) {
  const filters = {};
  // Radio buttons
  const radios = filterDropdown
    ? filterDropdown.querySelectorAll('input[type="radio"]:checked')
    : [];
  radios.forEach((input) => {
    filters[input.name] = input.value;
  });
  return filters;
}

function applyProductFilters(
  filters,
  allProducts,
  currentCategory,
  currentSubCategories
) {
  let filtered = allProducts;
  // Category filter (if any category is active)
  if (currentCategory && currentCategory !== "all") {
    filtered = filtered.filter(
      (p) => (p.category || "").toLowerCase() === currentCategory
    );
  }
  // Sub-category filter
  if (currentSubCategories && currentSubCategories.length > 0) {
    filtered = filtered.filter((p) =>
      currentSubCategories.some(
        (sc) =>
          (p.subCategory || "").toLowerCase().replace(/\s+/g, "") ===
          sc.toLowerCase().replace(/\s+/g, "")
      )
    );
  }
  // Collection filter (flags)
  if (filters.collection) {
    if (filters.collection === "bestsellers") {
      filtered = filtered.filter(
        (p) => Array.isArray(p.flags) && p.flags.includes("best-seller")
      );
    } else if (filters.collection === "new") {
      filtered = filtered.filter(
        (p) => Array.isArray(p.flags) && p.flags.includes("new-arrival")
      );
    } else if (filters.collection === "limited") {
      filtered = filtered.filter(
        (p) => Array.isArray(p.flags) && p.flags.includes("limited-edition")
      );
    }
  }
  // Price sort
  if (filters.priceSort) {
    if (filters.priceSort === "price_asc") {
      filtered = filtered.slice().sort((a, b) => a.price - b.price);
    } else if (filters.priceSort === "price_desc") {
      filtered = filtered.slice().sort((a, b) => b.price - a.price);
    }
  }
  return filtered;
}

// --- Sub-category definitions ---
const subCategories = {
  "make-up": ["eyeliner", "lipstick", "foundation", "blush", "mascara"],
  "skin-care": [
    "sunscreen",
    "toner",
    "moisturizer",
    "serum",
    "cleanser",
    "mask",
  ],
  "body-care": ["body wash", "cream", "scrub", "body lotion"],
  "hair-care": ["shampoo", "conditioner", "hair mask", "oil"],
};

// Available product flags
const productFlags = ["best-seller", "new-arrival", "limited-edition"];

// --- Render Products Helper (for server-side rendering, not DOM) ---
// This is a placeholder for server-side logic if needed
function renderProducts(products, from, to) {
  return products.slice(from, to);
}

// --- Sub-category Filter UI (server-side placeholder) ---
function getSubCategoryCheckboxes(category) {
  if (subCategories[category]) {
    return subCategories[category];
  }
  return [];
}

// --- Category and Sub-category Filtering ---
function filterByCategory(allProducts, category, subCats = []) {
  let filteredProducts;
  if (category === "all") {
    filteredProducts = allProducts;
  } else {
    filteredProducts = allProducts.filter(
      (p) => (p.category || "").toLowerCase() === category
    );
  }
  if (subCats.length > 0) {
    filteredProducts = filteredProducts.filter((p) =>
      subCats.some(
        (sc) =>
          (p.subCategory || "").toLowerCase().replace(/\s+/g, "") ===
          sc.toLowerCase().replace(/\s+/g, "")
      )
    );
  }
  return filteredProducts;
}

// --- Export for use in other controllers or for SSR ---
exports.homePageHelpers = {
  collectFilterData,
  applyProductFilters,
  subCategories,
  renderProducts,
  getSubCategoryCheckboxes,
  filterByCategory,
};
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const { Product } = require("../db/product");
const { Review } = require("../db/review");
const { Post } = require("../db/post");
const { User } = require("../db/user");
const BlogPost = require("../db/blog-post");
const Admin = require("../db/admin");

// Note: All data now loaded from MongoDB, not JSON files
// These variables kept for backwards compatibility but should be replaced with async DB calls
let postsData = [];
let usersData = [];
let productsData = [];

// Helper function to save users data (deprecated - use MongoDB)
function saveUsersData() {
  console.warn(
    "⚠️ saveUsersData is deprecated - data should be saved to MongoDB"
  );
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
      // Check against the loaded users data
      const existingUser = usersData.find(
        (u) => u.username && u.username.toLowerCase() === username.toLowerCase()
      );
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
      // Check against the loaded users data
      const existingUser = usersData.find(
        (u) => u.email && u.email.toLowerCase() === email.toLowerCase()
      );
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
exports.checkUsernameAvailability = (req, res) => {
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

    // Check if username exists in the users data
    const existingUser = usersData.find(
      (u) => u.username && u.username.toLowerCase() === username.toLowerCase()
    );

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

    // Find user by email or username
    const user = usersData.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() ||
        u.username.toLowerCase() === email.toLowerCase()
    );

    if (!user) {
      return res.render("login-page", {
        error: "Invalid email/username or password",
        success: null,
        email: email,
      });
    }

    // Check if user account is active
    if (!user.isActive) {
      return res.render("login-page", {
        error: "Your account has been deactivated. Please contact support.",
        success: null,
        email: email,
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      console.log(`❌ Failed login attempt for: ${email}`);
      return res.render("login-page", {
        error: "Invalid email/username or password",
        success: null,
        email: email,
      });
    }

    // Update last login time
    user.lastLogin = new Date().toISOString();
    saveUsersData();

    // Create session with extended expiry if "Remember Me" is checked
    const sessionData = {
      id: user.id,
      username: user.username,
      email: user.email,
      fullname: user.fullname,
      avatar: user.avatar || "/images/user-icon.png",
      loginTime: new Date().toISOString(),
      rememberMe: rememberMe === "on", // Checkbox sends 'on' when checked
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

    console.log(`✅ Successful login: ${user.username} (${user.email})`);

    // Redirect to intended page or account page
    const redirectTo = req.session.redirectTo || "/account";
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
  // If user is already logged in, redirect to account page
  if (req.session && req.session.user) {
    return res.redirect("/account");
  }

  res.render("login-page", {
    error: null,
    success: null,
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

    // Find user by email
    const user = usersData.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );

    if (!user) {
      // For security, don't reveal if email exists or not
      return res.render("forgot-password", {
        success:
          "If an account with that email exists, we've sent you a password reset link.",
        error: null,
        email: "",
      });
    }

    // Generate reset token (in a real app, you'd use crypto.randomBytes and store in database)
    const resetToken =
      Date.now().toString() + Math.random().toString(36).substring(2);
    const resetExpiry = Date.now() + 1000 * 60 * 60; // 1 hour from now

    // Store reset token (in a real app, this would be in database)
    user.resetToken = resetToken;
    user.resetExpiry = resetExpiry;
    saveUsersData();

    // In a real application, you would send an email here
    // For this demo, we'll log the reset link
    const resetLink = `http://localhost:3001/reset-password?token=${resetToken}`;
    console.log(`🔗 Password reset link for ${user.email}: ${resetLink}`);

    // Simulate email sending delay
    setTimeout(() => {
      console.log(`📧 Password reset email sent to: ${user.email}`);
    }, 1000);

    res.render("forgot-password", {
      success:
        "If an account with that email exists, we've sent you a password reset link. Please check your email.",
      error: null,
      email: "",
    });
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
exports.resetPassword = (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.render("reset-password", {
      error: "Invalid or missing reset token",
      success: null,
      token: null,
    });
  }

  // Find user with this reset token
  const user = usersData.find(
    (u) => u.resetToken === token && u.resetExpiry > Date.now()
  );

  if (!user) {
    return res.render("reset-password", {
      error:
        "Invalid or expired reset token. Please request a new password reset.",
      success: null,
      token: null,
    });
  }

  res.render("reset-password", {
    error: null,
    success: null,
    token: token,
    email: user.email,
  });
};

// Controller function to handle POST '/reset-password' route
exports.processResetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (!token) {
      return res.render("reset-password", {
        error: "Invalid reset token",
        success: null,
        token: null,
      });
    }

    if (!password || !confirmPassword) {
      return res.render("reset-password", {
        error: "Both password fields are required",
        success: null,
        token: token,
      });
    }

    if (password !== confirmPassword) {
      return res.render("reset-password", {
        error: "Passwords do not match",
        success: null,
        token: token,
      });
    }

    if (password.length < 8) {
      return res.render("reset-password", {
        error: "Password must be at least 8 characters long",
        success: null,
        token: token,
      });
    }

    // Find user with this reset token
    const user = usersData.find(
      (u) => u.resetToken === token && u.resetExpiry > Date.now()
    );

    if (!user) {
      return res.render("reset-password", {
        error:
          "Invalid or expired reset token. Please request a new password reset.",
        success: null,
        token: null,
      });
    }

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Update user password and remove reset token
    user.password = hashedPassword;
    user.resetToken = null;
    user.resetExpiry = null;
    user.lastPasswordChange = new Date().toISOString();
    saveUsersData();

    console.log(`✅ Password reset successful for: ${user.email}`);

    // Redirect to login with success message
    res.render("login-page", {
      success:
        "Your password has been successfully reset! Please log in with your new password.",
      error: null,
      email: user.email,
    });
  } catch (error) {
    console.error("❌ Reset password error:", error);
    res.render("reset-password", {
      error:
        "An error occurred while resetting your password. Please try again.",
      success: null,
      token: req.body.token || null,
    });
  }
};

// Controller function to handle GET '/create-account' route
exports.createAccount = (req, res) => {
  // If user is already logged in, redirect to account page
  if (req.session && req.session.user) {
    return res.redirect("/account");
  }

  res.render("create-account", {
    error: null,
    success: null,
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

    // Create user object
    const newUser = {
      id: Date.now().toString(),
      username: username.trim(),
      fullname: fullname.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: hashedPassword,
      gender,
      dateOfBirth: {
        day: parseInt(day),
        month: parseInt(month),
        year: parseInt(year),
      },
      avatar: "/images/user-icon.png",
      createdAt: new Date().toISOString(),
      lastLogin: null,
      isActive: true,
      loginAttempts: 0,
      accountVerified: true, // Set to false if you implement email verification
    };

    // Add to users array and save
    usersData.push(newUser);
    saveUsersData();

    console.log(
      `✅ New user registered: ${newUser.username} (${newUser.email})`
    );

    // Render login page with success message
    res.render("login-page", {
      success:
        "Account created successfully! Please log in with your credentials.",
      error: null,
      email: newUser.email,
    });
  } catch (error) {
    console.error("❌ Registration error:", error);
    res.render("create-account", {
      error: "An error occurred during registration. Please try again.",
      success: null,
      formData: req.body,
    });
  }
};

// Controller function to handle the '/account' route
exports.getAccount = (req, res) => {
  // Check if user is authenticated
  if (!req.session || !req.session.user) {
    req.session.redirectTo = "/account";
    return res.redirect("/login");
  }

  // Find full user data
  const user = usersData.find((u) => u.id === req.session.user.id);

  if (!user) {
    // User not found in database, destroy session
    req.session.destroy();
    return res.redirect("/login");
  }

  // Format date of birth for display (if needed by account page)
  const dobFormatted = user.dob
    ? new Date(user.dob).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Not provided";

  // Parse dob for form fields
  let dobDay = "",
    dobMonth = "",
    dobYear = "";
  if (user.dob) {
    const dobDate = new Date(user.dob);
    dobDay = dobDate.getDate();
    dobMonth = dobDate.toLocaleDateString("en-US", { month: "long" });
    dobYear = dobDate.getFullYear();
  }

  res.render("account-page", {
    accountUser: user, // Database user data for the account page form
    sessionUser: req.session.user,
    dobFormatted: dobFormatted,
    dobDay: dobDay,
    dobMonth: dobMonth,
    dobYear: dobYear,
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
    res.redirect("/login");
  }
};

// Function to get current user data
exports.getCurrentUser = (req) => {
  if (req.session && req.session.user) {
    return usersData.find((u) => u.id === req.session.user.id);
  }
  return null;
};

// Category mapping based on beauty topics
const categoryMapping = {
  foundation: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  exfoliate: {
    name: "Skincare",
    slug: "skincare",
    icon: "🧴",
    color: "#28a745",
  },
  lotion: { name: "Body Care", slug: "bodycare", icon: "🧴", color: "#17a2b8" },
  shampoo: {
    name: "Hair Care",
    slug: "haircare",
    icon: "💇‍♀️",
    color: "#007bff",
  },
  mascara: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  sunscreen: {
    name: "Skincare",
    slug: "skincare",
    icon: "🧴",
    color: "#28a745",
  },
  hair: { name: "Hair Care", slug: "haircare", icon: "💇‍♀️", color: "#007bff" },
  primer: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  scrub: { name: "Body Care", slug: "bodycare", icon: "🧴", color: "#17a2b8" },
  spray: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
};

// Helper function to determine category from title
function getCategoryFromTitle(title) {
  const lowerTitle = title.toLowerCase();

  if (
    lowerTitle.includes("foundation") ||
    lowerTitle.includes("mascara") ||
    lowerTitle.includes("primer") ||
    lowerTitle.includes("spray")
  ) {
    return categoryMapping["foundation"];
  } else if (
    lowerTitle.includes("exfoliate") ||
    lowerTitle.includes("sunscreen")
  ) {
    return categoryMapping["exfoliate"];
  } else if (lowerTitle.includes("hair") || lowerTitle.includes("shampoo")) {
    return categoryMapping["hair"];
  } else if (
    lowerTitle.includes("lotion") ||
    lowerTitle.includes("scrub") ||
    lowerTitle.includes("body")
  ) {
    return categoryMapping["lotion"];
  } else {
    return { name: "General", slug: "general", icon: "💬", color: "#6c757d" };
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
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  } else if (diffInHours > 0) {
    return `${diffInHours} hr${diffInHours > 1 ? "s" : ""} ago`;
  } else {
    return "Just now";
  }
}

// Helper function to generate display username from user_id
function generateDisplayUsername(userId) {
  const usernames = [
    "@BeauteDAmies",
    "@ThenDzun",
    "@hmhminust",
    "@Ellyxinkgaihihi",
    "@SkincareLover",
    "@MakeupQueen",
    "@HairCareGuru",
    "@NaturalBeauty",
    "@GlowingSkin",
    "@BeautyAddict",
    "@SkincareJunkie",
    "@MakeupMaven",
    "@HairGoals",
    "@BeautyTips",
    "@GlowUp",
  ];
  // Use modulo to cycle through usernames based on user_id
  return usernames[(userId - 101) % usernames.length] || "@BeautyLover";
}

// Controller function to handle the '/forum' route
exports.getForum = (req, res) => {
  try {
    // Sort posts by creation date (newest first) and take first 20
    const sortedPosts = [...postsData]
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, 20);

    // Enrich posts with category and user data
    const enrichedPosts = sortedPosts.map((post) => {
      const category = getCategoryFromTitle(post.title);
      const username = generateDisplayUsername(post.user_id);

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
          avatar: "/images/user-icon.png",
          userId: post.user_id,
        },
        category: category,
        timeAgo: getTimeAgo(post.created_date),
        commentCount: post.comments ? post.comments.length : 0,
        formattedDate: new Date(post.created_date).toLocaleDateString(),
        excerpt:
          post.body && post.body.length > 150
            ? post.body.substring(0, 150) + "..."
            : post.body,
      };
    });

    // console.log(`🚀 Serving ${enrichedPosts.length} posts to forum`);

    res.render("discussion-forum-page", {
      posts: enrichedPosts,
      totalPosts: postsData.length,
      categories: Object.values(categoryMapping).filter(
        (v, i, a) => a.findIndex((t) => t.slug === v.slug) === i
      ),
    });
  } catch (error) {
    console.error("❌ Error serving forum data:", error);
    res.render("discussion-forum-page", {
      posts: [],
      totalPosts: 0,
      categories: [],
      error: "Unable to load forum posts",
    });
  }
};

// Controller function to handle the '/discussion-page/:postId' route for a single post
exports.postID = (req, res) => {
  try {
    const postId = parseInt(req.params.postId);
    if (isNaN(postId)) {
      return res
        .status(400)
        .render("discussion-page", { post: null, error: "Invalid post ID" });
    }

    const post = postsData.find((p) => p.post_id === postId);
    if (!post) {
      return res
        .status(404)
        .render("discussion-page", { post: null, error: "Post not found" });
    }

    const category = getCategoryFromTitle(post.title);
    const username = generateDisplayUsername(post.user_id);

    // Normalize comments into an array (handles both arrays and objects)
    const rawCommentsSource = post.comments || [];
    const rawComments = Array.isArray(rawCommentsSource)
      ? rawCommentsSource
      : Object.values(rawCommentsSource);

    console.log("Raw comments for post", postId, ":", rawComments);

    // Enrich comments
    const enrichedComments = rawComments.map((comment) => {
      const timestamp =
        comment.timestamp || comment.created_date || new Date().toISOString();
      const userId = comment.user_id || comment.userId || 1;
      return {
        comment_id:
          comment.comment_id || `comment_${Date.now()}_${Math.random()}`,
        user_id: userId,
        text:
          comment.text || comment.content || comment.body || "No comment text",
        timestamp,
        user: {
          username: generateDisplayUsername(userId),
          avatar: "/images/user-icon.png",
        },
        timeAgo: getTimeAgo(timestamp),
        formattedDate: new Date(timestamp).toLocaleDateString(),
        replies: Array.isArray(comment.replies)
          ? comment.replies
          : comment.replies
          ? Object.values(comment.replies)
          : [],
      };
    });

    // Count top-level comments and optionally include replies
    const topLevelCount = enrichedComments.length;
    const totalWithReplies = enrichedComments.reduce((acc, c) => {
      const repliesCount = Array.isArray(c.replies) ? c.replies.length : 0;
      return acc + 1 + repliesCount; // 1 for the top-level comment + its replies
    }, 0);

    console.log("Calculated comment counts:", {
      topLevelCount,
      totalWithReplies,
    });

    const enrichedPost = {
      postId: post.post_id,
      userId: post.user_id,
      title: post.title,
      body: post.body,
      images: post.images || [],
      createdAt: post.created_date,
      // Set comments to enrichedComments so the template sees enriched data
      comments: enrichedComments,
      user: {
        username,
        avatar: "/images/user-icon.png",
        userId: post.user_id,
      },
      category,
      timeAgo: getTimeAgo(post.created_date),
      formattedDate: new Date(post.created_date).toLocaleDateString(),
      enrichedComments, // optional duplicate
      commentCount: topLevelCount, // top-level comment count
      totalCommentCount: totalWithReplies, // include replies
    };

    console.log(`🔍 Serving post ${postId}:`, {
      title: enrichedPost.title,
      commentCount: enrichedPost.commentCount,
      totalComments: enrichedPost.totalCommentCount,
    });

    res.render("discussion-page", { post: enrichedPost, error: null });
  } catch (error) {
    console.error("❌ Error serving single post:", error);
    res.status(500).render("discussion-page", {
      post: null,
      error: "Internal server error",
    });
  }
};

// Controller function to handle the '/api/vote' route
exports.postVote = async (req, res) => {
  try {
    const { postId, commentId, action } = req.body;

    console.log("Vote request received:", { postId, commentId, action });

    // Validate input
    if (!postId || !action) {
      return res.status(400).json({
        success: false,
        error: "Post ID and action are required",
      });
    }

    if (!["like", "unlike"].includes(action)) {
      return res.status(400).json({
        success: false,
        error: 'Action must be "like" or "unlike"',
      });
    }

    // Initialize global votes if not exists
    if (!global.votes) {
      global.votes = {};
    }

    // Create vote key
    const voteKey = commentId ? `comment_${commentId}` : `post_${postId}`;

    // Get user ID (using IP as user identifier)
    const userId = req.ip || "anonymous";

    // Initialize vote data if not exists
    if (!global.votes[voteKey]) {
      global.votes[voteKey] = {
        count: 0,
        voters: new Set(),
      };
    }

    const voteData = global.votes[voteKey];
    const hasVoted = voteData.voters.has(userId);

    // Process vote
    if (action === "like") {
      if (!hasVoted) {
        voteData.voters.add(userId);
        voteData.count++;
      }
    } else if (action === "unlike") {
      if (hasVoted) {
        voteData.voters.delete(userId);
        voteData.count--;
      }
    }

    const responseData = {
      success: true,
      type: commentId ? "comment" : "post",
      itemId: commentId || postId,
      count: voteData.count,
      hasVoted: voteData.voters.has(userId),
      action: action,
    };

    console.log("Vote processed:", responseData);

    res.json(responseData);
  } catch (error) {
    console.error("Vote processing error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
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

    const userId = req.ip || "anonymous";
    const result = {
      post: { count: 0, hasVoted: false },
      comments: {},
    };

    // Get post votes
    const postVoteKey = `post_${postId}`;
    if (global.votes[postVoteKey]) {
      const postVoteData = global.votes[postVoteKey];
      result.post = {
        count: postVoteData.count,
        hasVoted: postVoteData.voters.has(userId),
      };
    }

    // Get all comment votes (filter by comment keys)
    Object.keys(global.votes).forEach((key) => {
      if (key.startsWith("comment_")) {
        const voteData = global.votes[key];
        result.comments[key] = {
          count: voteData.count,
          hasVoted: voteData.voters.has(userId),
        };
      }
    });

    console.log(`Fetched votes for post ${postId}:`, {
      postVotes: result.post.count,
      commentVotes: Object.keys(result.comments).length,
    });

    res.json(result);
  } catch (error) {
    console.error("Get post votes error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Controller function to handle the '/' route for home page
exports.getHome = async (req, res) => {
  try {
    console.log("🏠 Loading home page...");
    const products = await Product.find({});
    console.log(`📦 Found ${products.length} products from database`);
    if (products.length > 0) {
      console.log(
        "📝 Sample products:",
        products.map((p) => ({ id: p.productId, name: p.name })).slice(0, 3)
      );
    }
    res.render("home-page", {
      products,
      user: req.session?.user || null,
    });
  } catch (error) {
    console.error("Error loading products:", error);
    res.status(500).render("error", { error: error.message });
  }
};

// Note: Blog data now loaded from MongoDB, not JSON files
let blogPostsData = [];
let blogCommentsData = [];

// Helper function to save blog posts data (deprecated - use MongoDB)
function saveBlogPostsData() {
  console.warn(
    "⚠️ saveBlogPostsData is deprecated - data should be saved to MongoDB"
  );
}

// Helper function to save blog comments data (deprecated - use MongoDB)
function saveBlogCommentsData() {
  console.warn(
    "⚠️ saveBlogCommentsData is deprecated - data should be saved to MongoDB"
  );
}

// helpers to load admins and users data

async function enrichCommentWithUserData(comment) {
  const user = await User.findOne({ id: comment.userId });
  return {
    ...comment,
    userName: user ? user.username : "Anonymous",
  };
}

// Helper function to enrich a post with author details
async function enrichPostWithAuthorData(post) {
  const author = await Admin.findOne({
    $or: [{ id: post.authorId }, { username: post.authorId }],
  });

  // Get embedded comments from the post
  const comments = post.comments || [];
  const enrichedComments = await Promise.all(
    comments.map(async (comment) => await enrichCommentWithUserData(comment))
  );

  // Enrich the post with author name and comments
  const enrichedPost = {
    ...(post.toObject ? post.toObject() : post),
    authorName: author ? author.name : "Unknown Author",
    comments: enrichedComments,
  };

  return enrichedPost;
}

// Blog controller: Get blog profiles page
exports.getBlogProfiles = async (req, res) => {
  try {
    const authors = await Admin.find({});
    res.render("blog-profiles", { authors });
  } catch (error) {
    console.error("Error loading authors:", error);
    res.status(500).render("error", { error: error.message });
  }
};

// Blog controller: Get blog posts by author
exports.getBlogPage = async (req, res) => {
  try {
    const { authorId } = req.params;

    // Get posts for this author
    const authorPosts = await BlogPost.find({ authorId });

    // Enrich all posts with author and comment data
    const enrichedPosts = await Promise.all(
      authorPosts.map(async (post) => await enrichPostWithAuthorData(post))
    );

    // Find author details
    const author = await Admin.findOne({ id: authorId });

    res.render("blog-page", {
      posts: enrichedPosts,
      author,
      authorId,
    });
  } catch (error) {
    console.error("Error loading blog page:", error);
    res.status(500).render("error", { error: error.message });
  }
};

// Blog controller: Get single blog post
exports.getBlogContent = async (req, res) => {
  try {
    const { postId } = req.params;

    // Find the post
    const post = await BlogPost.findOne({ postId });

    if (!post) {
      return res
        .status(404)
        .render("error", { message: "Blog post not found" });
    }

    // Enrich post with author and comment user data
    const enrichedPost = await enrichPostWithAuthorData(post);

    res.render("blog-content", { post: enrichedPost });
  } catch (error) {
    console.error("Error loading blog content:", error);
    res.status(500).render("error", { error: error.message });
  }
};

// Blog controller: Add a comment to a blog post
exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { commentText } = req.body;

    // Validate comment text
    if (!commentText || commentText.trim().length === 0) {
      return res.redirect(
        `/blog-content/${postId}?error=Comment+cannot+be+empty`
      );
    }

    // Check if the blog post exists
    const post = await BlogPost.findOne({ postId });

    if (!post) {
      return res
        .status(404)
        .render("error", { message: "Blog post not found" });
    }

    // Use guest user if not logged in
    let userId = "guest";
    let userName = "Guest";
    /*
        // Uncomment this block to require login for commenting
        if (!req.session || !req.session.user) {
            return res.status(401).redirect('/login');
        }
        userId = req.session.user.id;
        userName = req.session.user.username;
        */
    if (req.session && req.session.user) {
      userId = req.session.user.id;
      userName = req.session.user.username;
    }

    // Create new comment object
    const newComment = {
      commentId: `COM${Date.now()}`,
      userId,
      userName,
      text: commentText.trim(),
      timestamp: new Date(),
    };

    // Add comment to the post's comments array
    post.comments.push(newComment);
    await post.save();

    console.log(`✅ Comment added to post ${postId} by user ${userName}`);

    // Redirect back to the blog post
    res.redirect(`/blog-content/${postId}`);
  } catch (error) {
    console.error("❌ Error adding comment:", error);
    res.status(500).render("error", {
      message:
        "An error occurred while posting your comment. Please try again.",
      error: error.message,
    });
  }
};

/////////////////////////
// DUNG's controllers //
///////////////////////
// Load products data

// Controller function to handle the '/cart' route
const findOrCreateUserCart = (userId) => {
  let userCart = cartsData.find((c) => c.userId === userId);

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

  const userCart = cartsData.find((c) => c.userId === user.id) || { items: [] };

  let subtotal = 0;
  const shippingCost = 5.99;

  const cartItems = (userCart.items || [])
    .map((cartItem) => {
      const product = productsData.find(
        (p) => p.productId === cartItem.productId
      );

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
    })
    .filter((item) => item);

  const totalAmount = subtotal + shippingCost;

  res.render("cart-page", {
    cartItems: cartItems,
    isAuthenticated: true,
    users: user,
    subtotal: subtotal.toFixed(2),
    shippingCost: shippingCost.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
  });
};

// API routes for cart operations /api/cart/update
exports.cartUpdate = (req, res) => {
  const user = req.session.user;
  if (!user)
    return res.status(401).json({ success: false, error: "Unauthorized" });

  const { productId, quantity } = req.body;

  let userCart = cartsData.find((c) => c.userId === user.id);

  if (!userCart) {
    userCart = { userId: user.id, items: [] };
    cartsData.push(userCart);
  }

  const cartItems = userCart.items;
  const cartItemIndex = cartItems.findIndex(
    (item) => item.productId === productId
  );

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
  if (!user)
    return res.status(401).json({ success: false, error: "Unauthorized" });

  const { productId } = req.params;

  const userCart = findOrCreateUserCart(user.id);

  const initialLength = userCart.items.length;
  userCart.items = userCart.items.filter(
    (item) => item.productId !== productId
  );

  if (userCart.items.length < initialLength) {
    saveCartsData();
    return res.json({ success: true, message: "Item removed" });
  }

  res.status(404).json({ success: false, error: "Item not found in cart." });
};

// API route to remove selected items from cart /api/cart/selected
exports.deleteSelectedCartItems = (req, res) => {
  const user = req.session.user;
  if (!user)
    return res.status(401).json({ success: false, error: "Unauthorized" });

  const { productIds } = req.body;

  if (!Array.isArray(productIds)) {
    return res
      .status(400)
      .json({ success: false, error: "productIds must be an array." });
  }

  const userCart = findOrCreateUserCart(user.id);
  const initialLength = userCart.items.length;

  userCart.items = userCart.items.filter(
    (item) => !productIds.includes(item.productId)
  );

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
    fullUserData = usersData.find(
      (u) =>
        u.userId === currentUser.id ||
        u.id === currentUser.id ||
        u.username === currentUser.username ||
        u.email === currentUser.email
    );

    console.log(
      "🔍 Found full user data:",
      fullUserData ? fullUserData.username : "not found"
    );

    if (fullUserData) {
      console.log(
        "🔍 Full user object:",
        JSON.stringify({
          userId: fullUserData.userId,
          username: fullUserData.username,
          hasPaymentMethods: !!fullUserData.paymentMethods,
          paymentMethodsCount: fullUserData.paymentMethods
            ? fullUserData.paymentMethods.length
            : 0,
        })
      );

      if (
        fullUserData.paymentMethods &&
        Array.isArray(fullUserData.paymentMethods)
      ) {
        userPaymentMethods = fullUserData.paymentMethods;
        console.log("✅ Loaded payment methods:", userPaymentMethods.length);
      } else {
        console.log("⚠️ No paymentMethods array found on user object");
      }

      const userId = fullUserData.userId || fullUserData.id;
      const userCart = findOrCreateUserCart(userId);

      subtotal = userCart.items.reduce((sum, item) => {
        const product = productsData.find(
          (p) => p.productId === item.productId
        );
        return sum + item.quantity * (product ? product.price : 0);
      }, 0);

      totalAmount = subtotal + shippingCost;
    }
  }

  console.log("User payment methods:", userPaymentMethods.length);

  res.render("purchase-page", {
    isAuthenticated: isAuthenticated,
    users: fullUserData || currentUser,
    totalAmount: totalAmount || 0,
    subtotal: subtotal,
    shippingCost: shippingCost,
    userPaymentData: userPaymentMethods,
    safeBaseTotal: subtotal,
    defaultShippingPrice: shippingCost,
  });
};

/////////////////////////
// ELLY's controllers //
///////////////////////
// Controller function to handle the '/review' route

exports.getReview = (req, res) => {
  res.render("review-page");
};

// API endpoint to delete a product (admin only)
exports.deleteProduct = async (req, res) => {
  try {
    const { productId } = req.body;

    // Check if user is admin
    if (!req.session || !req.session.user || !req.session.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only admins can delete products",
      });
    }

    // Delete product from MongoDB
    const result = await Product.findOneAndDelete({ productId: productId });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Also delete all reviews for this product
    await Review.deleteMany({ productId: productId });

    console.log(
      `✅ Product ${productId} and all its reviews deleted by admin ${req.session.user.id}`
    );

    res.json({
      success: true,
      message: "Product and its reviews deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error deleting product:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting product",
    });
  }
};

// API endpoint for paginated products

exports.getPaginatedProducts = (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const limit = parseInt(req.query.limit) || 12;
  const productsPath = path.join(__dirname, "../data/products.json");
  console.log(
    "[API] /api/products called. Path:",
    productsPath,
    "Offset:",
    offset,
    "Limit:",
    limit
  );
  fs.readFile(productsPath, "utf8", (err, data) => {
    if (err) {
      console.error("[API] Failed to load products.json", err);
      return res.status(500).json({ error: "Failed to load products" });
    }
    let products = [];
    try {
      products = JSON.parse(data);
      console.log(`[API] Loaded ${products.length} products from JSON.`);
    } catch (e) {
      console.error("[API] Invalid products data", e);
      return res.status(500).json({ error: "Invalid products data" });
    }
    const paginated = products.slice(offset, offset + limit);
    console.log(
      `[API] Returning ${paginated.length} products (offset ${offset}, limit ${limit})`
    );
    // Extra debug: log first product if available
    if (paginated.length > 0) {
      console.log("[API] First product:", paginated[0]);
    } else {
      console.log("[API] No products to return.");
    }
    res.json({
      products: paginated,
      hasMore: offset + limit < products.length,
    });
  });
};

// Controller function to render add product page
exports.getAddProduct = (req, res) => {
  try {
    // Check if user is authenticated and is an admin
    if (!req.session || !req.session.user) {
      req.session.redirectTo = "/add-product";
      return res.redirect("/login");
    }

    // Check if user is admin
    if (!req.session.user.isAdmin) {
      return res.status(403).render("error", {
        error: "Access denied. Admin privileges required.",
      });
    }

    console.log(
      "🔧 Passing to template - subCategories:",
      Object.keys(subCategories)
    );
    console.log("🔧 Passing to template - productFlags:", productFlags);

    res.render("add-product", {
      user: req.session.user,
      subCategories: subCategories,
      productFlags: productFlags,
    });
  } catch (error) {
    console.error("Error rendering add-product page:", error);
    res.status(500).render("error", {
      error: "Failed to load add product page: " + error.message,
    });
  }
};

// Controller function to handle adding a new product
exports.addProduct = async (req, res) => {
  try {
    console.log("🔍 addProduct called with body:", req.body);

    // Check if user is authenticated and is an admin
    if (!req.session || !req.session.user || !req.session.user.isAdmin) {
      console.log("❌ Admin check failed. User:", req.session?.user);
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    const productData = req.body;

    // Validate required fields
    if (
      !productData.productId ||
      !productData.name ||
      !productData.category ||
      productData.price === undefined
    ) {
      console.log("❌ Missing required fields:", {
        productId: productData.productId,
        name: productData.name,
        category: productData.category,
        price: productData.price,
      });
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: productId, name, category, and price are required.",
      });
    }

    console.log(
      "🔍 Checking if product ID already exists:",
      productData.productId
    );
    // Check if product ID already exists
    const existingProduct = await Product.findOne({
      productId: productData.productId,
    });
    if (existingProduct) {
      console.log("❌ Product ID already exists");
      return res.status(400).json({
        success: false,
        message: "Product ID already exists. Please use a unique product ID.",
      });
    }

    console.log("✅ Creating new product object...");
    // Create new product
    const newProduct = new Product({
      productId: productData.productId,
      name: productData.name,
      category: productData.category,
      subCategory: productData.subCategory || "",
      description: productData.description || "",
      ingredients: productData.ingredients || [],
      skinTypes: productData.skinTypes || [],
      usage: productData.usage || "",
      imageUrls: productData.imageUrls || [],
      price: productData.price,
      discountPrice: productData.discountPrice || null,
      stockQuantity: productData.stockQuantity || 0,
      averageRating: 0,
      numberOfReviews: 0,
      flags: productData.flags || [],
      variants: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log("💾 Saving product to database...");
    // Save to database
    const savedProduct = await newProduct.save();
    console.log(
      `✅ New product added: ${savedProduct.productId} - ${savedProduct.name}`
    );

    // Verify product was saved by querying it back
    const verifyProduct = await Product.findOne({
      productId: productData.productId,
    });
    if (verifyProduct) {
      console.log("✅ Product verified in database!");
    } else {
      console.log("⚠️ Warning: Product not found after save!");
    }

    res.json({
      success: true,
      message: "Product added successfully",
      product: savedProduct,
    });
  } catch (error) {
    console.error("❌ Error adding product:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error adding product: " + error.message,
    });
  }
};
// Controller function to render edit product page
exports.getEditProduct = async (req, res) => {
  try {
    // Check if user is authenticated and is an admin
    if (!req.session || !req.session.user) {
      req.session.redirectTo = `/edit-product?id=${req.query.id}`;
      return res.redirect("/login");
    }

    if (!req.session.user.isAdmin) {
      return res.status(403).render("error", {
        error: "Access denied. Admin privileges required.",
      });
    }

    const productId = req.query.id;
    if (!productId) {
      return res.status(400).render("error", {
        error: "Product ID is required.",
      });
    }

    // Fetch product from database
    const product = await Product.findOne({ productId: productId });
    if (!product) {
      return res.status(404).render("error", {
        error: "Product not found.",
      });
    }

    console.log("📝 Editing product:", product.productId, "-", product.name);

    res.render("edit-product", {
      user: req.session.user,
      product: product,
      subCategories: subCategories,
      productFlags: productFlags,
    });
  } catch (error) {
    console.error("Error rendering edit-product page:", error);
    res.status(500).render("error", {
      error: "Failed to load edit product page: " + error.message,
    });
  }
};

// Controller function to handle updating a product
exports.updateProduct = async (req, res) => {
  try {
    console.log("🔍 updateProduct called with body:", req.body);

    // Check if user is authenticated and is an admin
    if (!req.session || !req.session.user || !req.session.user.isAdmin) {
      console.log("❌ Admin check failed. User:", req.session?.user);
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    const productData = req.body;
    const productId = req.query.id || req.body.productId;

    // Validate required fields
    if (
      !productId ||
      !productData.name ||
      !productData.category ||
      productData.price === undefined
    ) {
      console.log("❌ Missing required fields");
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: productId, name, category, and price are required.",
      });
    }

    console.log("🔍 Finding product to update:", productId);
    // Find and update product
    const updatedProduct = await Product.findOneAndUpdate(
      { productId: productId },
      {
        name: productData.name,
        category: productData.category,
        subCategory: productData.subCategory || "",
        description: productData.description || "",
        ingredients: productData.ingredients || [],
        skinTypes: productData.skinTypes || [],
        usage: productData.usage || "",
        imageUrls: productData.imageUrls || [],
        price: productData.price,
        discountPrice: productData.discountPrice || null,
        stockQuantity: productData.stockQuantity || 0,
        flags: productData.flags || [],
        updatedAt: new Date(),
      },
      { new: true }
    );

    if (!updatedProduct) {
      console.log("❌ Product not found");
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    console.log(
      `✅ Product updated: ${updatedProduct.productId} - ${updatedProduct.name}`
    );

    res.json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("❌ Error updating product:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      success: false,
      message: "Error updating product: " + error.message,
    });
  }
};
