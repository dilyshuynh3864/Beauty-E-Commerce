document.addEventListener('DOMContentLoaded', function () {
    initializeAddPostFunctionality();
    initializeAddPost();
});

function initializeAddPostFunctionality() {
    // Add event listeners to all add buttons
    const addButtons = document.querySelectorAll('.add-btn');

    addButtons.forEach(button => {
        button.addEventListener('click', function (e) {
            e.preventDefault();
            checkAuthAndOpenModal();
        });
    });
}

// Check if user is authenticated before opening modal
async function checkAuthAndOpenModal() {
    console.log('🔍 Checking authentication...');

    // First check: Use server-provided authentication status (most reliable)
    if (typeof window.isUserAuthenticated !== 'undefined') {
        console.log('✅ Using server-provided auth status:', window.isUserAuthenticated);

        if (window.isUserAuthenticated === true) {
            console.log('✅ User is authenticated, opening modal...');
            openAddPostModal();
            return;
        } else {
            console.log('❌ User not authenticated (server check)');
            showLoginPrompt();
            return;
        }
    }

    // Fallback: Check via API if window.isUserAuthenticated is not available
    console.log('⚠️ Server auth status not available, checking via API...');
    try {
        const response = await fetch('/api/check-auth');
        const data = await response.json();

        console.log('API auth response:', data);

        if (data.authenticated) {
            // User is logged in, open the modal
            console.log('✅ User authenticated via API, opening modal...');
            window.isUserAuthenticated = true;
            window.currentUser = data.user;
            openAddPostModal();
        } else {
            // User is not logged in
            console.log('❌ User not authenticated (API check)');
            window.isUserAuthenticated = false;
            showLoginPrompt();
        }
    } catch (error) {
        console.error('❌ Authentication check error:', error);
        // On error, assume not authenticated
        showLoginPrompt();
    }
}

// Show login prompt
function showLoginPrompt() {
    if (confirm('You need to be logged in to create a post. Would you like to login now?')) {
        // Store current URL to redirect back after login
        sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
        window.location.href = '/login';
    }
}

function openAddPostModal() {
    console.log('Opening add post modal...');

    // Create modal HTML
    const modalHTML = `
        <div class="add-post-modal-overlay" id="addPostModal">
            <div class="add-post-modal">
                <div class="modal-header">
                    <h3>Create New Discussion Post</h3>
                    <button class="modal-close-btn" onclick="closeAddPostModal()">&times;</button>
                </div>
                
                <div class="modal-body">
                    <div class="form-group">
                        <label for="newPostTitle">Post Title *</label>
                        <input type="text" 
                               id="newPostTitle" 
                               class="form-input" 
                               placeholder="What would you like to discuss?"
                               maxlength="100">
                        <span class="char-count" id="titleCharCount">0/100</span>
                    </div>
                    
                    <div class="form-group">
                        <label for="newPostText">Post Content *</label>
                        <textarea id="newPostText" 
                                  class="form-textarea" 
                                  placeholder="Share your thoughts, questions, or experiences..."
                                  rows="6"
                                  maxlength="1000"></textarea>
                        <span class="char-count" id="textCharCount">0/1000</span>
                    </div>
                    
                    <div class="form-group">
                        <label for="postCategory">Category</label>
                        <select id="postCategory" class="form-select">
                            <option value="general">General Discussion</option>
                            <option value="skincare">Skincare</option>
                            <option value="makeup">Makeup</option>
                            <option value="haircare">Hair Care</option>
                            <option value="bodycare">Body Care</option>
                        </select>
                    </div>
                    
                </div>
                
                <div class="modal-actions">
                    <button class="btn-primary" id="createPostBtn" onclick="createNewPost()">
                        Create Post
                    </button>
                    <button class="btn-secondary" onclick="closeAddPostModal()">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Initialize modal functionality
    initializeModalEvents();

    // Focus on title input
    setTimeout(() => {
        document.getElementById('newPostTitle').focus();
    }, 100);
}

function initializeModalEvents() {
    const titleInput = document.getElementById('newPostTitle');
    const textInput = document.getElementById('newPostText');
    const titleCounter = document.getElementById('titleCharCount');
    const textCounter = document.getElementById('textCharCount');

    // Character counting
    titleInput.addEventListener('input', function () {
        const count = this.value.length;
        titleCounter.textContent = `${count}/100`;
        titleCounter.style.color = count > 90 ? '#dc3545' : '#666';
    });

    textInput.addEventListener('input', function () {
        const count = this.value.length;
        textCounter.textContent = `${count}/1000`;
        textCounter.style.color = count > 950 ? '#dc3545' : '#666';
    });

    // Enter key handling
    titleInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            textInput.focus();
        }
    });

    // Escape key to close
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeAddPostModal();
        }
    });

    // Click outside to close
    document.getElementById('addPostModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeAddPostModal();
        }
    });
}

function createNewPost() {
    console.log('Creating new post...');

    // Get form values
    const title = document.getElementById('newPostTitle').value.trim();
    const text = document.getElementById('newPostText').value.trim();
    const category = document.getElementById('postCategory').value;

    // Validate inputs
    if (!title) {
        showValidationError('Please enter a post title.');
        document.getElementById('newPostTitle').focus();
        return;
    }

    if (!text) {
        showValidationError('Please enter post content.');
        document.getElementById('newPostText').focus();
        return;
    }

    if (title.length < 5) {
        showValidationError('Post title must be at least 5 characters long.');
        document.getElementById('newPostTitle').focus();
        return;
    }

    if (text.length < 10) {
        showValidationError('Post content must be at least 10 characters long.');
        document.getElementById('newPostText').focus();
        return;
    }

    // Disable create button during submission
    const createBtn = document.getElementById('createPostBtn');
    createBtn.disabled = true;
    createBtn.textContent = 'Creating...';

    // Create post data
    const postData = {
        title: title,
        text: text,
        category: category,
        timestamp: new Date().toISOString()
    };

    // Save to server FIRST, then add to page with real ID
    savePostToServer(postData)
        .then((response) => {
            console.log('Post created successfully on server:', response);
            // Add post to page with the real post ID from server
            addPostToPage({
                ...postData,
                postId: response.postId,
                serverData: response
            });
            closeAddPostModal();
            showSuccessNotification('Post created successfully!');
        })
        .catch((error) => {
            console.error('Error creating post:', error);
            showErrorNotification('Failed to create post. Please try again.');
        })
        .finally(() => {
            createBtn.disabled = false;
            createBtn.textContent = 'Create Post';
        });
}

function addPostToPage(postData) {
    console.log('Adding post to page:', postData);

    // Use the real post ID from server
    const postId = postData.postId || postData.serverData?.postId;

    if (!postId) {
        console.error('No valid post ID received from server');
        return;
    }

    // Get current user info from window.currentUser
    const currentUsername = window.currentUser ? window.currentUser.username : '@CurrentUser';
    const currentAvatar = window.currentUser?.avatar || getRandomAvatar();
    const timeAgo = 'Just now';

    // Handle long content with excerpt (matching server-side logic)
    const fullText = postData.text;
    const isLongContent = fullText.length > 150;
    const excerpt = isLongContent ? fullText.substring(0, 150) + '...' : fullText;

    // Get category info
    const categoryData = {
        general: { name: 'General', icon: '💬' },
        skincare: { name: 'Skincare', icon: '🧴' },
        makeup: { name: 'Makeup', icon: '💄' },
        haircare: { name: 'Hair Care', icon: '💇‍♀️' },
        bodycare: { name: 'Body Care', icon: '🧼' }
    };
    const category = categoryData[postData.category] || categoryData.general;

    // Create post HTML matching the exact structure from discussion-forum-page.ejs
    const postHTML = `
        <div class="discussion-post new-post" 
             data-post-id="${postId}" 
             data-category="${postData.category}"
             data-user-id="${window.currentUser?.userId || ''}"
             data-created-date="${postData.timestamp}">

            <div class="post-meta">
                <div class="post-header">
                    <span class="user-info">
                        <img src="${currentAvatar}" alt="User Icon" class="user-icon" />
                        <span class="username">${escapeHtml(currentUsername)}</span>
                        ${timeAgo}
                    </span>
                    <div class="post-category-container">
                        <span class="post-category ${postData.category}">
                            ${category.icon} ${category.name}
                        </span>
                    </div>
                </div>

                <div class="discussion-actions">
                    <button class="action-btn edit-btn" title="Edit Post">Edit</button>
                </div>
            </div>

            <h2 class="post-title">${escapeHtml(postData.title)}</h2>

            <div class="post-content">
                <p class="post-text">${escapeHtml(excerpt)}</p>
                ${isLongContent ? `
                <p class="post-text-full" style="display: none;">${escapeHtml(fullText)}</p>
                <button class="read-more-btn" onclick="toggleContent(this, '${postId}')">
                    Read more...
                </button>
                ` : ''}
            </div>

            <div class="post-actions">
                <button class="vote-btn" data-post-id="${postId}" title="Like this post">
                    🤍 <span class="vote-count">0</span>
                </button>
                <button class="comment-btn" onclick="viewPost('${postId}')">
                    💬 0
                </button>
                <button class="share-btn" onclick="sharePost('${postId}')">
                    Share
                </button>
            </div>
        </div>
    `;

    // Add to top of discussion section
    const discussionSection = document.querySelector('.discussion-post-section');
    discussionSection.insertAdjacentHTML('afterbegin', postHTML);

    // Re-initialize event listeners for new post
    initializeAddPostFunctionality();

    // Add edit functionality if it exists
    if (typeof initializeEditFunctionality === 'function') {
        initializeEditFunctionality();
    }

    // Scroll to new post
    const newPost = document.querySelector('.discussion-post.new-post');
    newPost.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Remove new-post class after animation
    setTimeout(() => {
        newPost.classList.remove('new-post');
    }, 3000);

    // Handle post creation success - initialize vote button with REAL post ID
    handlePostCreationSuccess({ postId });
}

function handlePostCreationSuccess(newPost) {
    // Initialize the vote button for the new post
    if (window.initializeVoteButton && newPost.postId) {
        setTimeout(() => {
            console.log('Initializing vote button with real post ID:', newPost.postId);
            window.initializeVoteButton(newPost.postId);
        }, 100);
    }
}

function removeLastAddedPost() {
    const lastPost = document.querySelector('.discussion-post.new-post');
    if (lastPost) {
        lastPost.remove();
    }
}

function closeAddPostModal() {
    const modal = document.getElementById('addPostModal');
    if (modal) {
        modal.classList.add('closing');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// Helper functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatCategory(category) {
    const categories = {
        'general': 'General',
        'skincare': 'Skincare',
        'makeup': 'Makeup',
        'haircare': 'Hair Care',
        'bodycare': 'Body Care'
    };
    return categories[category] || category;
}

function getCategoryIcon(category) {
    const icons = {
        'general': '💬',
        'skincare': '🧴',
        'makeup': '💄',
        'haircare': '💇‍♀️',
        'bodycare': '🧼'
    };
    return icons[category] || '💬';
}

function showValidationError(message) {
    // Remove existing error
    const existingError = document.querySelector('.validation-error');
    if (existingError) {
        existingError.remove();
    }

    // Create error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'validation-error';
    errorDiv.textContent = message;

    // Add to modal body
    const modalBody = document.querySelector('.modal-body');
    modalBody.insertBefore(errorDiv, modalBody.firstChild);

    // Remove after 5 seconds
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

function showSuccessNotification(message) {
    createNotification(message, 'success');
}

function showErrorNotification(message) {
    createNotification(message, 'error');
}

function createNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

async function savePostToServer(postData) {
    console.log('Saving post to server:', postData);

    try {
        const response = await fetch('/api/posts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: postData.title,
                body: postData.text,
                category: postData.category
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                postId: data.postId || data.post?.postId,
                post: data.post
            };
        } else {
            throw new Error(data.error || 'Failed to create post');
        }
    } catch (error) {
        console.error('Server error:', error);
        throw error;
    }
}

// Make functions globally available
window.closeAddPostModal = closeAddPostModal;
window.createNewPost = createNewPost;

// Fallback toggleContent function if forum.js hasn't loaded
if (!window.toggleContent) {
    window.toggleContent = function (button, postId) {
        // Stop event propagation to prevent post redirect
        if (event) {
            event.stopPropagation();
            event.preventDefault();
        }

        const post = document.querySelector(`[data-post-id="${postId}"]`);
        if (!post) return;

        const excerpt = post.querySelector('.post-text');
        const fullContent = post.querySelector('.post-text-full');

        if (fullContent && fullContent.style.display === 'none') {
            // Expand
            if (excerpt) excerpt.style.display = 'none';
            fullContent.style.display = 'block';
            button.textContent = 'Show less';
        } else if (fullContent) {
            // Collapse
            if (excerpt) excerpt.style.display = 'block';
            fullContent.style.display = 'none';
            button.textContent = 'Read more...';
        }
    };
}

// Initialize Add Post functionality
function initializeAddPost() {
    console.log('🚀 Initializing Add Post functionality...');

    // Listen for the new Add New Post button in sidebar
    const addNewPostBtn = document.getElementById('addNewPostBtn');

    if (addNewPostBtn) {
        addNewPostBtn.addEventListener('click', function (e) {
            e.preventDefault();
            checkAuthAndOpenModal();
        });
        console.log('✅ Add New Post button (sidebar) initialized');
    }

    // Keep support for old add buttons in posts (for backwards compatibility)
    document.addEventListener('click', function (event) {
        if (event.target.classList.contains('add-btn')) {
            event.preventDefault();
            checkAuthAndOpenModal();
        }
    });

    console.log('✅ Add Post initialization complete');
}

function getRandomAvatar() {
    const avatars = [
        '/images/avatar1.png',
        '/images/avatar2.png',
        '/images/avatar3.png',
        '/images/avatar4.png',
        '/images/avatar5.png'
    ];
    return avatars[Math.floor(Math.random() * avatars.length)];
}