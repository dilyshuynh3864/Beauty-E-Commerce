const User = require('../db/user');
const Admin = require('../db/admin');
const Post = require('../db/post');
const BlogPost = require('../db/blog-post');

// Controller function to handle GET '/admin' route - Main Admin Dashboard
exports.getAdminDashboard = async (req, res) => {
    try {
        // Check if user is admin (already handled by requireAdmin middleware, but double-check)
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.redirect('/login');
        }

        // Get comprehensive platform statistics
        const [
            totalUsers,
            activeUsers,
            bannedUsers,
            suspendedUsers,
            totalAdmins,
            activeAdmins,
            totalPosts,
            recentUsers,
            adminBlogPosts
        ] = await Promise.all([
            User.countDocuments({}),
            User.countDocuments({ $or: [{ status: 'active' }, { status: { $exists: false } }] }),
            User.countDocuments({ status: 'banned' }),
            User.countDocuments({ status: 'suspended' }),
            Admin.countDocuments({}),
            Admin.countDocuments({ $or: [{ isActive: true }, { isActive: { $exists: false } }] }),
            Post.countDocuments({}),
            User.countDocuments({
                createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            }),
            BlogPost.countDocuments({})
        ]);

        // Fetch a limited number of admins for the main dashboard
        const admins = await Admin.find({ $or: [{ isActive: true }, { isActive: { $exists: false } }] })
            .select('id username email role createdAt lastLogin loginCount isActive')
            .sort({ createdAt: -1 })
            .limit(5)
            .exec();

        // Create comprehensive statistics object
        const stats = {
            totalUsers: totalUsers,
            activeUsers: activeUsers,
            bannedUsers: bannedUsers,
            suspendedUsers: suspendedUsers,
            inactiveUsers: totalUsers - activeUsers,
            totalAdmins: totalAdmins,
            activeAdmins: activeAdmins,
            totalPosts: totalPosts,
            recentUsers: recentUsers,
            adminBlogPosts: adminBlogPosts,
            userGrowthRate: totalUsers > 0 ? ((recentUsers / totalUsers) * 100).toFixed(1) : 0,
            banRate: totalUsers > 0 ? ((bannedUsers / totalUsers) * 100).toFixed(1) : 0,
            dbConnected: require('mongoose').connection.readyState === 1
        };

        // Format admins data for display
        const formattedAdmins = admins.map(admin => ({
            userId: admin.id,
            username: admin.username,
            email: admin.email,
            role: admin.role || 'Admin',
            status: 'active',
            joinDate: admin.createdAt ?
                (typeof admin.createdAt === 'string' ?
                    new Date(admin.createdAt).toLocaleDateString('en-US') :
                    admin.createdAt.toLocaleDateString('en-US')
                ) : 'Unknown',
            lastLogin: admin.lastLogin ?
                (typeof admin.lastLogin === 'string' ?
                    new Date(admin.lastLogin).toLocaleDateString('en-US') :
                    admin.lastLogin.toLocaleDateString('en-US')
                ) : 'Never'
        }));

        res.render('admin', {
            users: [], // Empty for main dashboard
            admins: formattedAdmins,
            stats: stats,
            pagination: {
                current: 1,
                total: 1,
                hasNext: false,
                hasPrev: false
            },
            filters: {
                search: '',
                role: 'all',
                status: 'all'
            },
            user: req.session.user,
            sessionUser: req.session.user
        });

    } catch (error) {
        console.error('❌ Error loading admin dashboard:', error);

        res.render('admin', {
            users: [],
            admins: [],
            stats: {
                totalUsers: 0,
                activeUsers: 0,
                bannedUsers: 0,
                suspendedUsers: 0,
                inactiveUsers: 0,
                totalAdmins: 0,
                activeAdmins: 0,
                totalPosts: 0,
                recentUsers: 0,
                adminBlogPosts: 0,
                userGrowthRate: 0,
                banRate: 0,
                dbConnected: false
            },
            pagination: {
                current: 1,
                total: 1,
                hasNext: false,
                hasPrev: false
            },
            filters: {
                search: '',
                role: 'all',
                status: 'all'
            },
            error: `Unable to load admin dashboard: ${error.message}`,
            user: req.session.user,
            sessionUser: req.session.user
        });
    }
};

// Controller function to handle GET '/admin/users' route - User Management Page
exports.getUserManagementPage = async (req, res) => {
    try {
        // Check if user is admin
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.redirect('/login');
        }

        // Get query parameters for filtering and pagination
        const {
            search = '',
            role = 'all',
            status = 'all',
            page = 1,
            limit = 1000 // Load all users for client-side pagination
        } = req.query;

        // Build search query
        let searchQuery = {};

        // Text search across username, email, or userId
        if (search && search.trim()) {
            const searchTerm = search.trim();
            searchQuery.$or = [
                { username: { $regex: searchTerm, $options: 'i' } },
                { email: { $regex: searchTerm, $options: 'i' } },
                { userId: { $regex: searchTerm, $options: 'i' } }
            ];
        }

        // Status filter
        if (status !== 'all') {
            searchQuery.status = status;
        }

        // Calculate pagination
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        // Get comprehensive platform statistics
        const [
            totalUsers,
            activeUsers,
            bannedUsers,
            suspendedUsers,
            totalAdmins,
            activeAdmins,
            totalPosts,
            recentUsers,
            adminBlogPosts
        ] = await Promise.all([
            User.countDocuments({}),
            User.countDocuments({ $or: [{ status: 'active' }, { status: { $exists: false } }] }),
            User.countDocuments({ status: 'banned' }),
            User.countDocuments({ status: 'suspended' }),
            Admin.countDocuments({}),
            Admin.countDocuments({ $or: [{ isActive: true }, { isActive: { $exists: false } }] }),
            Post.countDocuments({}),
            User.countDocuments({
                createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            }),
            BlogPost.countDocuments({})
        ]);

        // Fetch filtered users from database
        const users = await User.find(searchQuery)
            .select('userId username email status createdAt lastLogin loginCount isActive')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .exec();

        // Get total count for pagination (based on search query)
        const filteredUserCount = await User.countDocuments(searchQuery);
        const totalPages = Math.ceil(filteredUserCount / limitNum);

        // Fetch admins separately for display
        const admins = await Admin.find({ $or: [{ isActive: true }, { isActive: { $exists: false } }] })
            .select('id username email role createdAt lastLogin loginCount isActive')
            .sort({ createdAt: -1 })
            .limit(5)
            .exec();

        // Create statistics object
        const stats = {
            totalUsers: totalUsers,
            activeUsers: activeUsers,
            bannedUsers: bannedUsers,
            suspendedUsers: suspendedUsers,
            inactiveUsers: totalUsers - activeUsers,
            totalAdmins: totalAdmins,
            activeAdmins: activeAdmins,
            totalPosts: totalPosts,
            recentUsers: recentUsers,
            adminBlogPosts: adminBlogPosts,
            userGrowthRate: totalUsers > 0 ? ((recentUsers / totalUsers) * 100).toFixed(1) : 0,
            banRate: totalUsers > 0 ? ((bannedUsers / totalUsers) * 100).toFixed(1) : 0,
            dbConnected: require('mongoose').connection.readyState === 1
        };

        // Format users data for display (dates only, no categories)
        const formattedUsers = users.map(user => ({
            userId: user.userId,
            username: user.username,
            email: user.email,
            role: 'Standard',
            status: user.status || 'active',
            joinDate: user.createdAt ?
                (typeof user.createdAt === 'string' ?
                    new Date(user.createdAt).toLocaleDateString('en-US') :
                    user.createdAt.toLocaleDateString('en-US')
                ) : '-',
            lastLogin: user.lastLogin ?
                (typeof user.lastLogin === 'string' ?
                    new Date(user.lastLogin).toLocaleDateString('en-US') :
                    user.lastLogin.toLocaleDateString('en-US')
                ) : '-',
            loginCount: user.loginCount || 0,
            isActive: user.isActive !== false
        }));

        // Format admins data for display
        const formattedAdmins = admins.map(admin => ({
            userId: admin.id,
            username: admin.username,
            email: admin.email,
            role: admin.role || 'Admin',
            status: 'active',
            lastLogin: admin.lastLogin ?
                (typeof admin.lastLogin === 'string' ?
                    new Date(admin.lastLogin).toLocaleDateString('en-US') :
                    admin.lastLogin.toLocaleDateString('en-US')
                ) : 'Never'
        }));

        res.render('user-management', {
            users: formattedUsers,
            admins: formattedAdmins,
            stats: stats,
            pagination: {
                current: pageNum,
                total: totalPages,
                hasNext: pageNum < totalPages,
                hasPrev: pageNum > 1,
                next: pageNum + 1,
                prev: pageNum - 1
            },
            filters: {
                search: search,
                role: role,
                status: status
            },
            user: req.session.user,
            sessionUser: req.session.user
        });

    } catch (error) {
        console.error('❌ Error loading user management page:', error);

        res.render('user-management', {
            users: [],
            admins: [],
            stats: {
                totalUsers: 0,
                activeUsers: 0,
                bannedUsers: 0,
                suspendedUsers: 0,
                inactiveUsers: 0,
                totalAdmins: 0,
                activeAdmins: 0,
                totalPosts: 0,
                recentUsers: 0,
                adminBlogPosts: 0,
                userGrowthRate: 0,
                banRate: 0,
                dbConnected: false
            },
            pagination: {
                current: 1,
                total: 1,
                hasNext: false,
                hasPrev: false
            },
            filters: {
                search: '',
                role: 'all',
                status: 'all'
            },
            error: `Unable to load user management page: ${error.message}`,
            user: req.session.user,
            sessionUser: req.session.user
        });
    }
};

// API endpoint for user search and filtering
exports.searchUsers = async (req, res) => {
    try {
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const {
            search = '',
            role = 'all',
            status = 'all',
            page = 1,
            limit = 10
        } = req.query;

        // Build search query
        let searchQuery = {};

        if (search && search.trim()) {
            const searchTerm = search.trim();
            searchQuery.$or = [
                { username: { $regex: searchTerm, $options: 'i' } },
                { email: { $regex: searchTerm, $options: 'i' } },
                { userId: { $regex: searchTerm, $options: 'i' } }
            ];
        }

        if (status !== 'all') {
            searchQuery.status = status;
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        const users = await User.find(searchQuery)
            .select('userId username email status createdAt lastLogin loginCount')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .exec();

        const totalUsers = await User.countDocuments(searchQuery);

        res.json({
            success: true,
            users: users,
            pagination: {
                current: pageNum,
                total: Math.ceil(totalUsers / limitNum),
                totalCount: totalUsers
            }
        });

    } catch (error) {
        console.error('❌ Error searching users:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search users',
            details: error.message
        });
    }
};

// API endpoint to update user status (ban, suspend, activate)
exports.updateUserStatus = async (req, res) => {
    try {
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId } = req.params;
        const { status, reason } = req.body;

        // Validate status
        const validStatuses = ['active', 'banned', 'suspended'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status. Must be: active, banned, or suspended'
            });
        }

        // Find and update user
        const user = await User.findOne({ userId: userId });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Update user status
        await User.updateOne(
            { userId: userId },
            {
                $set: {
                    status: status,
                    statusUpdatedBy: req.session.user.username,
                    statusUpdatedAt: new Date(),
                    statusReason: reason || 'No reason provided'
                }
            }
        );

        console.log(`👨‍💼 Admin ${req.session.user.username} updated user ${userId} status to: ${status}`);

        res.json({
            success: true,
            message: `User status updated to ${status}`,
            userId: userId,
            newStatus: status
        });

    } catch (error) {
        console.error('❌ Error updating user status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update user status',
            details: error.message
        });
    }
};

// API endpoint to delete user (permanent)
exports.deleteUser = async (req, res) => {
    try {
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId } = req.params;
        const { confirm } = req.body;

        if (confirm !== 'DELETE') {
            return res.status(400).json({
                success: false,
                error: 'Confirmation required. Send confirm: "DELETE"'
            });
        }

        // Find user first
        const user = await User.findOne({ userId: userId });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Delete user's posts and comments
        await Post.deleteMany({ user_id: userId });

        // Delete the user
        await User.deleteOne({ userId: userId });

        console.log(`🗑️ Admin ${req.session.user.username} permanently deleted user ${userId} (${user.username})`);

        res.json({
            success: true,
            message: `User ${user.username} has been permanently deleted`,
            userId: userId
        });

    } catch (error) {
        console.error('❌ Error deleting user:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete user',
            details: error.message
        });
    }
};

// API endpoint to get user details
exports.getUserDetails = async (req, res) => {
    try {
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId } = req.params;

        // Check if it's an admin
        let userData = await Admin.findOne({ id: userId });
        let userType = 'admin';

        // If not admin, check regular users
        if (!userData) {
            userData = await User.findOne({ userId: userId });
            userType = 'user';
        }

        if (!userData) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Get user's posts count
        const postCount = await Post.countDocuments({ user_id: userId });

        // Get user's recent activity
        const recentPosts = await Post.find({ user_id: userId })
            .select('post_id title created_date')
            .sort({ created_date: -1 })
            .limit(5)
            .exec();

        const userDetails = {
            userId: userType === 'admin' ? userData.id : userData.userId,
            username: userData.username,
            email: userData.email,
            role: userType === 'admin' ? (userData.role || 'Admin') : 'Standard',
            status: userData.status || 'active',
            createdAt: userData.createdAt,
            lastLogin: userData.lastLogin,
            loginCount: userData.loginCount || 0,
            postCount: postCount,
            recentPosts: recentPosts,
            isAdmin: userType === 'admin',
            permissions: userData.permissions || []
        };

        res.json({
            success: true,
            user: userDetails
        });

    } catch (error) {
        console.error('❌ Error fetching user details:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user details',
            details: error.message
        });
    }
};

// API endpoint to get real-time statistics
exports.getStatistics = async (req, res) => {
    try {
        if (!req.session || !req.session.user || !req.session.user.isAdmin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        // Get comprehensive platform statistics from both collections
        const [
            totalUsers,
            activeUsers,
            bannedUsers,
            suspendedUsers,
            totalAdmins,
            activeAdmins,
            totalPosts,
            recentUsers,
            recentPosts,
            adminBlogPosts
        ] = await Promise.all([
            User.countDocuments({}),
            User.countDocuments({ $or: [{ status: 'active' }, { status: { $exists: false } }] }),
            User.countDocuments({ status: 'banned' }),
            User.countDocuments({ status: 'suspended' }),
            Admin.countDocuments({}),
            Admin.countDocuments({ $or: [{ isActive: true }, { isActive: { $exists: false } }] }),
            Post.countDocuments({}),
            User.countDocuments({
                createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            }),
            Post.countDocuments({
                created_date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            }),
            BlogPost.countDocuments({})
        ]);

        const stats = {
            totalUsers,
            activeUsers,
            bannedUsers,
            suspendedUsers,
            inactiveUsers: totalUsers - activeUsers,
            totalAdmins,
            activeAdmins,
            totalPosts,
            recentUsers,
            recentPosts,
            adminBlogPosts,
            userGrowthRate: totalUsers > 0 ? ((recentUsers / totalUsers) * 100).toFixed(1) : 0,
            banRate: totalUsers > 0 ? ((bannedUsers / totalUsers) * 100).toFixed(1) : 0,
            lastUpdated: new Date().toISOString()
        };

        res.json({
            success: true,
            stats: stats
        });

    } catch (error) {
        console.error('❌ Error fetching statistics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics',
            details: error.message
        });
    }
};
