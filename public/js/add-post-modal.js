/**
 * Add Post Modal Functionality
 * Handles the modal for creating new posts from the forum sidebar
 */

(function () {
    'use strict';

    let isModalOpen = false;
    let authStatusReady = false;

    /**
     * Initialize the add post modal functionality
     */
    document.addEventListener('DOMContentLoaded', function () {
        // Wait for auth status to be loaded
        if (window.authStatus && !window.authStatus.loading) {
            authStatusReady = true;
            initializeAddPostModal();
        } else {
            // Listen for auth status loaded event
            document.addEventListener('authStatusLoaded', function () {
                authStatusReady = true;
                console.log('✅ Auth status received:', window.authStatus);
                initializeAddPostModal();
            });
        }

        console.log('✅ Add Post Modal functionality initialized');
    });

    /**
     * Initialize modal event listeners
     */
    function initializeAddPostModal() {
        // Find the "Add New Post" button
        const addPostButton = document.querySelector('#addNewPostBtn, [data-action="add-post"]');

        if (addPostButton) {
            addPostButton.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('🖱️ Add New Post button clicked');
                openAddPostModal();
            });
            console.log('✅ Add New Post button event listener attached');
        } else {
            console.warn('⚠️ Add New Post button not found in DOM');
        }

        // Close modal when clicking outside
        document.addEventListener('click', function (e) {
            if (e.target.classList.contains('add-post-modal-overlay')) {
                closeAddPostModal();
            }
        });

        // Close modal on Escape key
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isModalOpen) {
                closeAddPostModal();
            }
        });
    }

    /**
     * Open the add post modal
     */
    function openAddPostModal() {
        console.log('🔍 Checking authentication before opening modal...');
        console.log('Current auth status:', window.authStatus);

        // Wait for auth status if still loading
        if (!authStatusReady || (window.authStatus && window.authStatus.loading)) {
            console.log('⏳ Auth status still loading, waiting...');
            setTimeout(openAddPostModal, 100);
            return;
        }

        // Check if user is authenticated
        if (!window.authStatus || !window.authStatus.authenticated) {
            console.log('❌ User not authenticated');
            showLoginRequiredModal();
            return;
        }

        console.log('✅ User authenticated:', window.authStatus.user);

        let modal = document.getElementById('addPostModal');
        if (!modal) {
            console.log('📝 Modal not found in DOM, creating new one');
            createModalHTML();
            modal = document.getElementById('addPostModal');

            if (!modal) {
                console.error('❌ Failed to create modal');
                return;
            }
        }

        // Show modal
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        isModalOpen = true;

        // Initialize form handlers
        initializeFormHandlers();

        // Focus on title input
        setTimeout(() => {
            const titleInput = document.getElementById('newPostTitle');
            if (titleInput) {
                titleInput.focus();
            }
        }, 100);

        console.log('✅ Add post modal opened successfully');
    }

    /**
     * Show login required modal
     */
    function showLoginRequiredModal() {
        // Remove existing modal if any
        const existingModal = document.getElementById('loginRequiredModal');
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = `
            <div id="loginRequiredModal" class="login-required-modal-overlay">
                <div class="login-required-modal">
                    <div class="modal-header">
                        <span class="modal-icon">🔒</span>
                        <h3>Login Required</h3>
                        <button class="modal-close-btn" onclick="closeLoginRequiredModal()">&times;</button>
                    </div>
                    
                    <div class="modal-body">
                        <div class="modal-icon-large">💖</div>
                        <p class="modal-message">You need to be logged in to create posts.</p>
                        <p class="modal-sub-message">Join our community to interact with posts!</p>
                    </div>
                    
                    <div class="modal-actions">
                        <button type="button" class="btn-cancel" onclick="closeLoginRequiredModal()">
                            Cancel
                        </button>
                        <button type="button" class="btn-login" onclick="redirectToLogin()">
                            Login Now
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Show modal with animation
        setTimeout(() => {
            const modal = document.getElementById('loginRequiredModal');
            if (modal) {
                modal.classList.add('show');
            }
        }, 10);

        // Prevent background scrolling
        document.body.style.overflow = 'hidden';

        console.log('🔒 Login required modal displayed');
    }

    /**
     * Close login required modal
     */
    window.closeLoginRequiredModal = function () {
        const modal = document.getElementById('loginRequiredModal');
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.remove();
                document.body.style.overflow = '';
            }, 300);
        }
        console.log('❌ Login required modal closed');
    };

    /**
     * Redirect to login page
     */
    window.redirectToLogin = function () {
        console.log('🔐 Redirecting to login page...');
        window.location.href = '/login';
    };

    /**
     * Close the add post modal
     */
    window.closeAddPostModal = function () {
        const modal = document.getElementById('addPostModal');
        if (modal) {
            modal.classList.add('closing');
            setTimeout(() => {
                modal.style.display = 'none';
                modal.classList.remove('closing');
                document.body.style.overflow = '';
                isModalOpen = false;
                resetForm();
            }, 300);
        }
        console.log('❌ Add post modal closed');
    };

    /**
     * Create modal HTML dynamically
     */
    function createModalHTML() {
        const modalHTML = `
            <div id="addPostModal" class="add-post-modal-overlay" style="display: none;">
                <div class="add-post-modal">
                    <div class="modal-header">
                        <h3>Create New Discussion Post</h3>
                        <button class="modal-close-btn" onclick="closeAddPostModal()">&times;</button>
                    </div>

                    <div class="modal-body">
                        <form id="addPostForm">
                            <div class="form-group">
                                <label for="newPostTitle">Post Title *</label>
                                <input type="text" 
                                       id="newPostTitle" 
                                       class="form-input" 
                                       placeholder="What would you like to discuss?"
                                       maxlength="100"
                                       required>
                                <span class="char-count" id="titleCharCount">0/100</span>
                            </div>
                            
                            <div class="form-group">
                                <label for="newPostContent">Post Content *</label>
                                <textarea id="newPostContent" 
                                          class="form-textarea" 
                                          placeholder="Share your thoughts, questions, or experiences..."
                                          rows="6"
                                          maxlength="2000"
                                          required></textarea>
                                <span class="char-count" id="contentCharCount">0/2000</span>
                            </div>
                            
                            <div class="form-group">
                                <label for="postCategory">Category</label>
                                <select id="postCategory" class="form-select">
                                    <option value="skincare">🧴 Skincare</option>
                                    <option value="makeup">💄 Makeup</option>
                                    <option value="haircare">💇‍♀️ Hair Care</option>
                                    <option value="bodycare">🧼 Body Care</option>
                                </select>
                            </div>

                            <div class="validation-message" id="validationMessage" style="display: none;"></div>
                        </form>
                    </div>

                    <div class="modal-actions">
                        <button type="button" class="btn-secondary" onclick="closeAddPostModal()">
                            Cancel
                        </button>
                        <button type="button" class="btn-primary" id="createPostBtn" onclick="createNewPost()">
                            Create Post
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        console.log('✅ Modal HTML created');
    }

    /**
     * Initialize form event handlers
     */
    function initializeFormHandlers() {
        const titleInput = document.getElementById('newPostTitle');
        const contentTextarea = document.getElementById('newPostContent');
        const titleCounter = document.getElementById('titleCharCount');
        const contentCounter = document.getElementById('contentCharCount');

        if (titleInput && titleCounter) {
            titleInput.addEventListener('input', function () {
                const count = this.value.length;
                titleCounter.textContent = `${count}/100`;
                titleCounter.className = `char-count ${count > 90 ? 'error' : count > 75 ? 'warning' : ''}`;
                clearValidation();
            });

            titleInput.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    contentTextarea?.focus();
                }
            });
        }

        if (contentTextarea && contentCounter) {
            contentTextarea.addEventListener('input', function () {
                const count = this.value.length;
                contentCounter.textContent = `${count}/2000`;
                contentCounter.className = `char-count ${count > 1800 ? 'error' : count > 1600 ? 'warning' : ''}`;
                clearValidation();
            });
        }

        // Form submission
        const form = document.getElementById('addPostForm');
        if (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                createNewPost();
            });
        }
    }

    /**
     * Create new post
     */
    window.createNewPost = async function () {
        const title = document.getElementById('newPostTitle')?.value?.trim();
        const content = document.getElementById('newPostContent')?.value?.trim();
        const category = document.getElementById('postCategory')?.value || 'general';

        // Validation
        if (!validateForm(title, content)) {
            return;
        }

        const createBtn = document.getElementById('createPostBtn');

        // Set loading state
        createBtn.disabled = true;
        createBtn.classList.add('loading');
        createBtn.textContent = 'Creating...';

        try {
            const response = await fetch('/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: title,
                    body: content,
                    category: category
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                showValidation('Post created successfully! Refreshing page...', 'success');

                setTimeout(() => {
                    closeAddPostModal();
                    window.location.reload();
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to create post');
            }

        } catch (error) {
            console.error('❌ Error creating post:', error);
            showValidation(error.message || 'Failed to create post. Please try again.', 'error');

            // Reset button
            createBtn.disabled = false;
            createBtn.classList.remove('loading');
            createBtn.textContent = 'Create Post';
        }
    };

    /**
     * Validate form inputs
     */
    function validateForm(title, content) {
        clearValidation();

        if (!title) {
            showValidation('Please enter a post title.', 'error');
            document.getElementById('newPostTitle')?.focus();
            return false;
        }

        if (title.length < 5) {
            showValidation('Post title must be at least 5 characters long.', 'error');
            document.getElementById('newPostTitle')?.focus();
            return false;
        }

        if (!content) {
            showValidation('Please enter post content.', 'error');
            document.getElementById('newPostContent')?.focus();
            return false;
        }

        if (content.length < 10) {
            showValidation('Post content must be at least 10 characters long.', 'error');
            document.getElementById('newPostContent')?.focus();
            return false;
        }

        return true;
    }

    /**
     * Show validation message
     */
    function showValidation(message, type) {
        const validationDiv = document.getElementById('validationMessage');
        if (validationDiv) {
            validationDiv.textContent = message;
            validationDiv.className = `validation-message ${type}`;
            validationDiv.style.display = 'block';
        }
    }

    /**
     * Clear validation message
     */
    function clearValidation() {
        const validationDiv = document.getElementById('validationMessage');
        if (validationDiv) {
            validationDiv.style.display = 'none';
        }
    }

    /**
     * Reset form
     */
    function resetForm() {
        const form = document.getElementById('addPostForm');
        if (form) {
            form.reset();

            // Reset character counts
            const titleCounter = document.getElementById('titleCharCount');
            const contentCounter = document.getElementById('contentCharCount');

            if (titleCounter) titleCounter.textContent = '0/100';
            if (contentCounter) contentCounter.textContent = '0/2000';

            clearValidation();
        }
    }

    /**
     * Show notification helper
     */
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
            <span class="notification-text">${message}</span>
        `;

        document.body.appendChild(notification);
        setTimeout(() => notification.classList.add('show'), 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Close modal when clicking outside
    document.addEventListener('click', function (e) {
        if (e.target.id === 'loginRequiredModal') {
            closeLoginRequiredModal();
        }
    });

    console.log('📝 Add Post Modal module loaded');
})();
