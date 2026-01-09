// Migration script to update all existing blog posts with new fields
// Run this once to ensure all blog posts have consistent fields

require('dotenv').config();
const { mongoose } = require('./mongoose');
const BlogPost = require('./blog-post');

async function migrateBlogPosts() {
    try {
        console.log('🔄 Starting blog post migration...');
        
        // Wait for MongoDB connection
        await new Promise((resolve) => {
            if (mongoose.connection.readyState === 1) {
                resolve();
            } else {
                mongoose.connection.once('connected', resolve);
            }
        });
        
        console.log('✅ Connected to MongoDB');

        // Find all posts that are missing the new fields
        const postsToUpdate = await BlogPost.find({
            $or: [
                { status: { $exists: false } },
                { isDeleted: { $exists: false } },
                { deletedAt: { $exists: false } }
            ]
        });

        console.log(`📝 Found ${postsToUpdate.length} posts to update`);

        if (postsToUpdate.length === 0) {
            console.log('✅ All posts already have the required fields!');
            process.exit(0);
        }

        // Update each post with default values for missing fields
        let updatedCount = 0;
        for (const post of postsToUpdate) {
            const updateFields = {};
            
            if (post.status === undefined) {
                updateFields.status = 'published';
            }
            if (post.isDeleted === undefined) {
                updateFields.isDeleted = false;
            }
            if (post.deletedAt === undefined) {
                updateFields.deletedAt = null;
            }

            if (Object.keys(updateFields).length > 0) {
                await BlogPost.updateOne(
                    { _id: post._id },
                    { $set: updateFields }
                );
                updatedCount++;
                console.log(`  ✓ Updated post: ${post.postId} - "${post.title}"`);
            }
        }

        console.log(`\n✅ Migration complete! Updated ${updatedCount} posts.`);
        
        // Verify the update
        const verifyCount = await BlogPost.countDocuments({
            status: { $exists: true },
            isDeleted: { $exists: true }
        });
        console.log(`📊 Total posts with new fields: ${verifyCount}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

migrateBlogPosts();
