document.addEventListener('DOMContentLoaded', function () {
    initializeEditFunctionality();
    initializeDeleteFunctionality();
});

function initializeEditFunctionality() {
    // Add event listeners to all edit buttons
    const editButtons = document.querySelectorAll('.edit-btn');

    editButtons.forEach(button => {
        button.addEventListener('click', function (e) {
            e.preventDefault();
            const discussionPost = this.closest('.discussion-post');
            toggleEditMode(discussionPost);
        });
    });
}

function toggleEditMode(postElement) {
    const isEditing = postElement.classList.contains('editing');

    if (!isEditing) {
        // Enter edit mode
        enterEditMode(postElement);
    } else {
        // Exit edit mode (save changes)
        saveEditChanges(postElement);
    }
}

function enterEditMode(postElement) {
    console.log('Entering edit mode...');

    // Add editing class
    postElement.classList.add('editing');

    // Get current content
    const titleElement = postElement.querySelector('.post-title');
    const textElement = postElement.querySelector('.post-text');
    const editButton = postElement.querySelector('.edit-btn');

    // Store original content
    const originalTitle = titleElement.textContent;
    const originalText = textElement.textContent;

    // Store original content as data attributes
    titleElement.setAttribute('data-original-title', originalTitle);
    textElement.setAttribute('data-original-text', originalText);

    // Replace title with input
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.value = originalTitle.trim();
    titleInput.className = 'edit-title-input';
    titleElement.style.display = 'none';
    titleElement.parentNode.insertBefore(titleInput, titleElement);

    // Replace text with textarea
    const textTextarea = document.createElement('textarea');
    textTextarea.value = originalText.trim();
    textTextarea.className = 'edit-text-input';
    textTextarea.rows = 4;
    textElement.style.display = 'none';
    textElement.parentNode.insertBefore(textTextarea, textElement);

    // Change button text and add cancel button
    editButton.textContent = 'Save';
    editButton.classList.add('save-btn');

    // Add cancel button
    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel';
    cancelButton.className = 'action-btn cancel-btn';
    cancelButton.addEventListener('click', function (e) {
        e.preventDefault();
        cancelEdit(postElement);
    });

    // Add delete button
    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.className = 'action-btn delete-btn';
    deleteButton.addEventListener('click', function (e) {
        e.preventDefault();
        showDeleteConfirmation(postElement);
    });

    // Insert buttons in order: Save, Cancel, Delete
    editButton.parentNode.insertBefore(cancelButton, editButton.nextSibling);
    editButton.parentNode.insertBefore(deleteButton, cancelButton.nextSibling);

    // Focus on title input
    titleInput.focus();
    titleInput.select();

    console.log('Edit mode activated');
}

function saveEditChanges(postElement) {
    console.log('Saving changes...');

    // Get input elements
    const titleInput = postElement.querySelector('.edit-title-input');
    const textTextarea = postElement.querySelector('.edit-text-input');
    const titleElement = postElement.querySelector('.post-title');
    const textElement = postElement.querySelector('.post-text');
    const editButton = postElement.querySelector('.edit-btn');
    const cancelButton = postElement.querySelector('.cancel-btn');
    const deleteButton = postElement.querySelector('.delete-btn');

    // Get new values
    const newTitle = titleInput.value.trim();
    const newText = textTextarea.value.trim();

    // Validate inputs
    if (!newTitle || !newText) {
        alert('Please fill in both title and text fields.');
        return;
    }

    // Update content
    titleElement.textContent = newTitle;
    textElement.textContent = newText;

    // Show original elements
    titleElement.style.display = 'block';
    textElement.style.display = 'block';

    // Remove input elements
    titleInput.remove();
    textTextarea.remove();

    // Reset button
    editButton.textContent = 'Edit';
    editButton.classList.remove('save-btn');

    // Remove cancel and delete buttons
    if (cancelButton) {
        cancelButton.remove();
    }
    if (deleteButton) {
        deleteButton.remove();
    }

    // Remove editing class
    postElement.classList.remove('editing');

    // Add visual feedback
    postElement.classList.add('just-edited');
    setTimeout(() => {
        postElement.classList.remove('just-edited');
    }, 2000);

    // Here you would typically send the updated data to the server
    saveToServer(postElement, newTitle, newText);

    console.log('Changes saved successfully');
}

function cancelEdit(postElement) {
    console.log('Canceling edit...');

    // Get input elements
    const titleInput = postElement.querySelector('.edit-title-input');
    const textTextarea = postElement.querySelector('.edit-text-input');
    const titleElement = postElement.querySelector('.post-title');
    const textElement = postElement.querySelector('.post-text');
    const editButton = postElement.querySelector('.edit-btn');
    const cancelButton = postElement.querySelector('.cancel-btn');
    const deleteButton = postElement.querySelector('.delete-btn');

    // Show original elements
    titleElement.style.display = 'block';
    textElement.style.display = 'block';

    // Remove input elements
    titleInput.remove();
    textTextarea.remove();

    // Reset button
    editButton.textContent = 'Edit';
    editButton.classList.remove('save-btn');

    // Remove cancel and delete buttons
    if (cancelButton) {
        cancelButton.remove();
    }
    if (deleteButton) {
        deleteButton.remove();
    }

    // Remove editing class
    postElement.classList.remove('editing');

    console.log('Edit canceled');
}

function saveToServer(postElement, title, text) {
    // Get post identifier
    const postId = postElement.getAttribute('data-post-id');
    const category = postElement.getAttribute('data-category') || 'general';

    if (!postId) {
        console.error('No post ID found');
        showErrorMessage('Unable to save changes: Post ID not found');
        return;
    }

    console.log('Saving to server:', { postId, title, text, category });

    // Show saving indicator
    const saveBtn = postElement.querySelector('.save-btn');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
    }

    // Send update request to server
    fetch(`/api/posts/${postId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            title: title,
            body: text,
            category: category
        })
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Server response:', data);
            if (data.success) {
                showSuccessMessage('Post updated successfully!');

                // Update data attributes
                postElement.setAttribute('data-title', title);
                postElement.setAttribute('data-body', text);

                console.log('✅ Post saved to server successfully');
            } else {
                throw new Error(data.error || 'Failed to update post');
            }
        })
        .catch(error => {
            console.error('Error saving post:', error);
            showErrorMessage('Failed to save changes. Please try again.');

            // Revert to edit mode on error
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save';
            }
        });
}

function showSuccessMessage(message) {
    // Create and show success notification
    const notification = document.createElement('div');
    notification.className = 'notification success';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

function showErrorMessage(message) {
    // Create and show error notification
    const notification = document.createElement('div');
    notification.className = 'notification error';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}


function initializeDeleteFunctionality() {
    // Add event listeners to all delete buttons
    const deleteButtons = document.querySelectorAll('.delete-btn');

    deleteButtons.forEach(button => {
        button.addEventListener('click', function (e) {
            e.preventDefault();
            const discussionPost = this.closest('.discussion-post');
            showDeleteConfirmation(discussionPost);
        });
    });
}

function showDeleteConfirmation(postElement) {
    const postId = postElement.getAttribute('data-post-id');
    const postTitle = postElement.querySelector('.post-title').textContent.trim();
    const postAuthor = postElement.querySelector('.username').textContent;

    console.log(`Showing delete confirmation for post ${postId}`);

    // Create confirmation modal HTML
    const modalHTML = `
        <div class="delete-modal-overlay" id="deleteModal">
            <div class="delete-modal">
                <div class="modal-header">
                    <h3>⚠️ Delete Post</h3>
                </div>
                
                <div class="modal-body">
                    <div class="delete-warning">
                        <p><strong>Are you sure you want to delete this post?</strong></p>
                        <div class="post-preview">
                            <div class="preview-author">${postAuthor}</div>
                            <div class="preview-title">"${postTitle.length > 60 ? postTitle.substring(0, 60) + '...' : postTitle}"</div>
                        </div>
                        <div class="warning-text">
                            <p>⚠️ This action cannot be undone.</p>
                            <p>All replies and interactions will also be removed.</p>
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-delete" id="confirmDeleteBtn" onclick="confirmDeletePost('${postId}')">
                        🗑️ Delete Post
                    </button>
                    <button class="btn-cancel" onclick="closeDeleteModal()">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Initialize modal events
    initializeDeleteModalEvents();
}

function initializeDeleteModalEvents() {
    // Escape key to close
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeDeleteModal();
        }
    });

    // Click outside to close
    document.getElementById('deleteModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeDeleteModal();
        }
    });
}

function confirmDeletePost(postId) {
    console.log(`Confirming delete for post ${postId}`);

    // Get the post element
    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postElement) {
        console.error('Post element not found');
        closeDeleteModal();
        return;
    }

    // Disable delete button during process
    const deleteBtn = document.getElementById('confirmDeleteBtn');
    deleteBtn.disabled = true;
    deleteBtn.innerHTML = '🔄 Deleting...';

    // Get post data for server request
    const postData = {
        postId: postId,
        title: postElement.querySelector('.post-title').textContent,
        author: postElement.querySelector('.username').textContent
    };

    // Show deletion animation immediately (optimistic delete)
    startDeleteAnimation(postElement);

    // Send delete request to server
    deletePostFromServer(postData)
        .then(() => {
            console.log('Post deleted successfully');
            completeDeleteAnimation(postElement);
            closeDeleteModal();
            showSuccessNotification('Post deleted successfully');

            // Check current page and handle accordingly
            handlePostDeletion();
        })
        .catch((error) => {
            console.error('Error deleting post:', error);
            cancelDeleteAnimation(postElement);
            showErrorNotification('Failed to delete post. Please try again.');

            // Re-enable delete button
            deleteBtn.disabled = false;
            deleteBtn.innerHTML = '🗑️ Delete Post';
        });
}

// Redirect back to Discussion forum upon deleting a post on Discussion page
function handlePostDeletion() {
    console.log('=== DEBUGGING POST DELETION ===');
    console.log('Current URL:', window.location.href);
    console.log('Current Path:', window.location.pathname);

    // Simple and reliable check for single post page
    const isOnSinglePostPage =
        window.location.pathname === '/discussion-page' ||
        window.location.href.includes('discussion-page') ||
        document.querySelector('.comments-section-reddit') !== null;  // This only exists on single post page

    console.log('Is on single post page:', isOnSinglePostPage);
    console.log('Has comments section:', document.querySelector('.comments-section-reddit') !== null);

    if (isOnSinglePostPage) {
        console.log('✅ CONFIRMED: On single discussion page - redirecting to forum');

        // Show notification
        showRedirectNotification('Post deleted successfully! Returning to Discussion Forum...');

        // Redirect with multiple fallbacks
        let redirectAttempted = false;

        setTimeout(() => {
            if (!redirectAttempted) {
                redirectAttempted = true;
                console.log('🔄 Attempting redirect to /forum...');

                try {
                    window.location.href = '/forum';

                    // Fallback check after 3 seconds
                    setTimeout(() => {
                        if (window.location.pathname === '/discussion-page') {
                            console.log('First redirect failed, trying window.location.replace...');
                            window.location.replace('/forum');
                        }
                    }, 3000);

                } catch (error) {
                    console.error('Redirect error:', error);
                    // Force redirect as last resort
                    window.location = '/forum';
                }
            }
        }, 2000);

    } else {
        console.log('On forum page - checking empty state');
        checkEmptyState();
    }
}

function showRedirectNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification redirect';
    notification.innerHTML = `
        <span class="notification-icon">🔄</span>
        <span class="notification-text">${message}</span>
        <div class="redirect-progress"></div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    // Progress bar animation
    const progressBar = notification.querySelector('.redirect-progress');
    if (progressBar) {
        progressBar.style.animation = 'progressFill 2s linear forwards';
    }
}

function completeDeleteAnimation(postElement) {
    // Complete deletion with slide-up animation
    postElement.style.transition = 'all 0.3s ease-out';
    postElement.style.height = '0';
    postElement.style.margin = '0';
    postElement.style.padding = '0';
    postElement.style.opacity = '0';
    postElement.style.transform = 'translateX(-100%)';

    // Remove element after animation
    setTimeout(() => {
        postElement.remove();
        console.log('Post element removed from DOM');
    }, 300);
}

function startDeleteAnimation(postElement) {
    // Add deleting class for animation
    postElement.classList.add('deleting');

    // Fade out and shrink
    postElement.style.transition = 'all 0.5s ease-out';
    postElement.style.opacity = '0.5';
    postElement.style.transform = 'scale(0.95)';
    postElement.style.filter = 'grayscale(100%)';

    // Disable all buttons in the post
    const buttons = postElement.querySelectorAll('button');
    buttons.forEach(btn => {
        btn.disabled = true;
        btn.style.cursor = 'not-allowed';
    });
}

function completeDeleteAnimation(postElement) {
    // Complete deletion with slide-up animation
    postElement.style.transition = 'all 0.3s ease-out';
    postElement.style.height = '0';
    postElement.style.margin = '0';
    postElement.style.padding = '0';
    postElement.style.opacity = '0';
    postElement.style.transform = 'translateX(-100%)';

    // Remove element after animation
    setTimeout(() => {
        postElement.remove();
        console.log('Post element removed from DOM');
    }, 300);
}

function cancelDeleteAnimation(postElement) {
    // Restore post to original state
    postElement.classList.remove('deleting');
    postElement.style.transition = 'all 0.3s ease-out';
    postElement.style.opacity = '1';
    postElement.style.transform = 'scale(1)';
    postElement.style.filter = 'none';

    // Re-enable all buttons
    const buttons = postElement.querySelectorAll('button');
    buttons.forEach(btn => {
        btn.disabled = false;
        btn.style.cursor = 'pointer';
    });
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.classList.add('closing');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

function checkEmptyState() {
    const remainingPosts = document.querySelectorAll('.discussion-post:not(.deleting)');

    if (remainingPosts.length === 0) {
        showEmptyState();
    }
}

function showEmptyState() {
    const discussionSection = document.querySelector('.discussion-post-section');

    const emptyStateHTML = `
        <div class="empty-state" id="emptyState">
            <div class="empty-icon">💭</div>
            <h3>No Posts Yet</h3>
            <p>Be the first to start a discussion!</p>
            <button class="btn-primary" onclick="document.querySelector('.add-btn').click()">
                ➕ Create First Post
            </button>
        </div>
    `;

    discussionSection.innerHTML = emptyStateHTML;
}

async function deletePostFromServer(postData) {
    console.log('Sending delete request to server:', postData);

    try {
        const response = await fetch(`/api/posts/${postData.postId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
            console.log('✅ Post deleted from server successfully');
            return data;
        } else {
            throw new Error(data.error || 'Failed to delete post');
        }

    } catch (error) {
        console.error('Server delete error:', error);
        throw error;
    }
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
    notification.innerHTML = `
        <span class="notification-icon">${getNotificationIcon(type)}</span>
        <span class="notification-text">${message}</span>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 4000);
}

function getNotificationIcon(type) {
    const icons = {
        'success': '✅',
        'error': '❌',
        'redirect': '🔄',
        'info': 'ℹ️'
    };
    return icons[type] || 'ℹ️';
}

// Make functions globally available
window.closeDeleteModal = closeDeleteModal;
window.confirmDeletePost = confirmDeletePost;