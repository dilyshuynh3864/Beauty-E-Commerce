// /**
//  * Master seed script to populate all MongoDB collections
//  * Run with: node db/seed-all.js
//  */
// require('dotenv').config();
// const { mongoose } = require('./mongoose');

// // Import all models
// const Admin = require('./admin');
// const BlogPost = require('./blog-post');
// const Post = require('./post');

// // Import all data
// const adminsData = require('../data/admins.json');
// const blogPostsData = require('../data/blogPosts.json');
// const postsData = require('../data/posts.json');

// async function seedDatabase() {
//     try {
//         console.log('🌱 Starting database seed...\n');

//         // Clear all collections
//         console.log('🗑️  Clearing existing data...');
//         await Promise.all([
//             Admin.deleteMany({}),
//             BlogPost.deleteMany({}),
//             Post.deleteMany({})
//         ]);
//         console.log('✅ All collections cleared!\n');

//         // Seed Admins
//         console.log('📥 Seeding admins...');
//         await Admin.insertMany(adminsData);
//         console.log(`✅ ${adminsData.length} admins inserted!`);

//         // Seed Blog Posts (now includes embedded likes and comments)
//         console.log('📥 Seeding blog posts...');
//         const transformedBlogPosts = blogPostsData.map(post => ({
//             ...post,
//             createdAt: new Date(post.createdAt),
//             updatedAt: new Date(post.updatedAt),
//             likes: post.likes || [],
//             comments: (post.comments || []).map(comment => ({
//                 ...comment,
//                 timestamp: new Date(comment.timestamp)
//             }))
//         }));
//         await BlogPost.insertMany(transformedBlogPosts);
//         console.log(`✅ ${blogPostsData.length} blog posts inserted!`);

//         // Seed Forum Posts
//         console.log('📥 Seeding forum posts...');
//         const transformedPosts = postsData.map(post => ({
//             post_id: post.post_id,
//             user_id: post.user_id,
//             title: post.title,
//             body: post.body,
//             category: post.category,
//             created_date: new Date(post.created_date),
//             images: post.images || [],
//             comments: (post.comments || []).map(comment => ({
//                 comment_id: comment.comment_id,
//                 post_id: comment.post_id,
//                 user_id: comment.user_id,
//                 comment_text: comment.comment_text,
//                 timestamp: new Date(comment.timestamp),
//                 parent_comment_id: comment.parent_comment_id || null
//             }))
//         }));
//         await Post.insertMany(transformedPosts);
//         console.log(`✅ ${postsData.length} forum posts inserted!`);

//         console.log('\n🎉 Database seeding completed successfully!');
//         process.exit(0);
//     } catch (error) {
//         console.error('❌ Error seeding database:', error.message);
//         process.exit(1);
//     }
// }

// // Run the seed function
// seedDatabase();
