const User = require('../db/user');

// Controller to get all users
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find({}).select('userId username email avatar role status');

        res.json({
            success: true,
            users: users,
            total: users.length
        });
    } catch (err) {
        console.error('❌ Error fetching users:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch users',
            details: err.message
        });
    }
};

// Controller to get specific user by ID
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findOne({ userId: req.params.userId })
            .select('userId username email avatar role status firstName lastName');

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        res.json({
            success: true,
            user: user
        });
    } catch (err) {
        console.error('❌ Error fetching user:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user',
            details: err.message
        });
    }
};

// Controller to search users by username
exports.searchUsers = async (req, res) => {
    try {
        const query = req.params.query;

        if (!query || query.trim().length < 2) {
            return res.json({
                success: false,
                error: 'Search query must be at least 2 characters long'
            });
        }

        const users = await User.find({
            username: { $regex: query.trim(), $options: 'i' }
        }).select('userId username avatar status').limit(10);

        res.json({
            success: true,
            users: users.map(user => ({
                userId: user.userId,
                username: user.username,
                avatar: user.avatar || '/images/user-ava-1.png',
                status: user.status || 'active'
            })),
            query: query,
            total: users.length
        });
    } catch (err) {
        console.error('❌ Error searching users:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to search users',
            details: err.message
        });
    }
};

// Controller to get user profile information (for authenticated users)
exports.getUserProfile = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
        }

        const user = await User.findOne({ userId: req.session.user.userId })
            .select('userId username email fullname firstname lastname phone gender dob avatar status createdAt lastLogin loginCount');

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User profile not found'
            });
        }

        res.json({
            success: true,
            profile: {
                userId: user.userId,
                username: user.username,
                email: user.email,
                fullname: user.fullname,
                firstname: user.firstname,
                lastname: user.lastname,
                phone: user.phone,
                gender: user.gender,
                dob: user.dob,
                avatar: user.avatar,
                status: user.status,
                joinDate: user.createdAt,
                lastLogin: user.lastLogin,
                loginCount: user.loginCount
            }
        });
    } catch (err) {
        console.error('❌ Error fetching user profile:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user profile',
            details: err.message
        });
    }
};

// Controller to update user profile (for authenticated users)
exports.updateUserProfile = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
        }

        const { fullname, firstname, lastname, phone, gender } = req.body;
        const userId = req.session.user.userId;

        // Validate input
        if (!fullname || !firstname || !lastname) {
            return res.status(400).json({
                success: false,
                error: 'Full name, first name, and last name are required'
            });
        }

        // Update user profile
        const updatedUser = await User.findOneAndUpdate(
            { userId: userId },
            {
                $set: {
                    fullname: fullname.trim(),
                    firstname: firstname.trim(),
                    lastname: lastname.trim(),
                    phone: phone ? phone.trim() : undefined,
                    gender: gender || undefined,
                    updatedAt: new Date()
                }
            },
            { new: true, runValidators: true }
        ).select('userId username email fullname firstname lastname phone gender');

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Update session data
        req.session.user.fullname = updatedUser.fullname;
        req.session.user.firstname = updatedUser.firstname;
        req.session.user.lastname = updatedUser.lastname;

        console.log(`✅ Profile updated for user: ${updatedUser.username}`);

        res.json({
            success: true,
            message: 'Profile updated successfully',
            profile: updatedUser
        });
    } catch (err) {
        console.error('❌ Error updating user profile:', err);

        // Handle validation errors
        if (err.name === 'ValidationError') {
            const errors = Object.values(err.errors).map(e => e.message);
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        res.status(500).json({
            success: false,
            error: 'Failed to update user profile',
            details: err.message
        });
    }
};

// Controller to get user statistics (for admin or user themselves)
exports.getUserStats = async (req, res) => {
    try {
        const targetUserId = req.params.userId;

        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
        }

        // Check if user is admin or requesting their own stats
        const isAdmin = req.session.user.isAdmin;
        const isOwnProfile = req.session.user.userId === targetUserId;

        if (!isAdmin && !isOwnProfile) {
            return res.status(403).json({
                success: false,
                error: 'Access denied. You can only view your own statistics.'
            });
        }

        const user = await User.findOne({ userId: targetUserId })
            .select('userId username createdAt lastLogin loginCount status');

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Get user's post count from Post model
        const Post = require('../db/post');
        const postCount = await Post.countDocuments({ user_id: targetUserId });

        // Calculate account age
        const accountAge = user.createdAt
            ? Math.floor((Date.now() - user.createdAt) / (1000 * 60 * 60 * 24))
            : 0;

        res.json({
            success: true,
            stats: {
                userId: user.userId,
                username: user.username,
                accountAge: `${accountAge} days`,
                totalPosts: postCount,
                loginCount: user.loginCount || 0,
                lastLogin: user.lastLogin,
                status: user.status,
                joinDate: user.createdAt
            }
        });
    } catch (err) {
        console.error('❌ Error fetching user stats:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user statistics',
            details: err.message
        });
    }
};

// Controller to add payment card
exports.addPaymentCard = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to add a payment card'
            });
        }

        const { type, cardNumber, cardHolder, expiryDate, cvv } = req.body;

        // Validate required fields
        if (!type || !cardNumber || !cardHolder || !expiryDate || !cvv) {
            return res.status(400).json({
                success: false,
                message: 'All card fields are required'
            });
        }

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Create new payment method object
        const newCard = {
            type: type,
            cardNumber: cardNumber,
            cardHolder: cardHolder,
            expiryDate: expiryDate,
            // Don't store CVV for security reasons
            addedAt: new Date()
        };

        // Initialize paymentMethods array if it doesn't exist
        if (!user.paymentMethods) {
            user.paymentMethods = [];
        }

        // Add the new card
        user.paymentMethods.push(newCard);

        // Save user
        await user.save();

        console.log(`✅ Card added for user ${user.username}`);

        res.json({
            success: true,
            message: 'Card added successfully'
        });
    } catch (err) {
        console.error('❌ Error adding payment card:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to add payment card',
            details: err.message
        });
    }
};

exports.deletePaymentCard = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to delete a payment card'
            });
        }

        const { cardIndex } = req.body;

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate card index
        if (cardIndex === undefined || cardIndex < 0 || cardIndex >= user.paymentMethods.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid card index'
            });
        }

        // Remove the card
        user.paymentMethods.splice(cardIndex, 1);
        await user.save();

        res.json({
            success: true,
            message: 'Card deleted successfully'
        });
    } catch (err) {
        console.error('Error deleting payment card:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to delete payment card',
            details: err.message
        });
    }
};

exports.editPaymentCard = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to edit a payment card'
            });
        }

        const { cardIndex, type, cardNumber, cardHolder, expiryDate, cvv } = req.body;

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate card index
        if (cardIndex === undefined || cardIndex < 0 || cardIndex >= user.paymentMethods.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid card index'
            });
        }

        // Validate required fields
        if (!type || !cardNumber || !cardHolder || !expiryDate) {
            return res.status(400).json({
                success: false,
                message: 'Missing required card information'
            });
        }

        // Update the card at the specified index
        user.paymentMethods[cardIndex] = {
            type,
            cardNumber,
            cardHolder,
            expiry: expiryDate,
            expiryDate: expiryDate,
            // CVV is validated but not stored for security
            addedAt: user.paymentMethods[cardIndex].addedAt || new Date()
        };

        await user.save();

        res.json({
            success: true,
            message: 'Card updated successfully'
        });
    } catch (err) {
        console.error('Error updating payment card:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to update payment card',
            details: err.message
        });
    }
};

// Controller to add address
exports.addAddress = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to add an address'
            });
        }

        const { addressLine1, addressLine2, city, country } = req.body;

        // Validate required fields
        if (!addressLine1 || !city || !country) {
            return res.status(400).json({
                success: false,
                message: 'All required address fields must be filled'
            });
        }

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Format address string
        let addressString = addressLine1;
        if (addressLine2) {
            addressString += ', ' + addressLine2;
        }
        addressString += `, ${city}, ${country}`;

        // Initialize addresses array if it doesn't exist
        if (!user.addresses) {
            user.addresses = [];
        }

        // Add the new address
        user.addresses.push(addressString);

        // Save user
        await user.save();

        console.log(`✅ Address added for user ${user.username}`);

        res.json({
            success: true,
            message: 'Address added successfully'
        });
    } catch (err) {
        console.error('❌ Error adding address:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to add address',
            details: err.message
        });
    }
};

// Controller to delete address
exports.deleteAddress = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to delete an address'
            });
        }

        const { addressIndex } = req.body;

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate address index
        if (addressIndex === undefined || addressIndex < 0 || addressIndex >= user.addresses.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid address index'
            });
        }

        // Remove the address
        user.addresses.splice(addressIndex, 1);
        await user.save();

        res.json({
            success: true,
            message: 'Address deleted successfully'
        });
    } catch (err) {
        console.error('Error deleting address:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to delete address',
            details: err.message
        });
    }
};

// Controller to edit address
exports.editAddress = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login to edit an address'
            });
        }

        const { addressIndex, addressLine1, addressLine2, city, country } = req.body;

        // Validate required fields
        if (!addressLine1 || !city || !country) {
            return res.status(400).json({
                success: false,
                message: 'All required address fields must be filled'
            });
        }

        // Find user
        const userId = req.session.user.userId || req.session.user.id;
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { username: req.session.user.username },
                { email: req.session.user.email }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate address index
        if (addressIndex === undefined || addressIndex < 0 || addressIndex >= user.addresses.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid address index'
            });
        }

        // Format address string
        let addressString = addressLine1;
        if (addressLine2) {
            addressString += ', ' + addressLine2;
        }
        addressString += `, ${city}, ${country}`;

        // Update the address at the specified index
        user.addresses[addressIndex] = addressString;

        await user.save();

        console.log(`✅ Address updated for user ${user.username}`);

        res.json({
            success: true,
            message: 'Address updated successfully'
        });
    } catch (err) {
        console.error('Error updating address:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to update address',
            details: err.message
        });
    }
};
