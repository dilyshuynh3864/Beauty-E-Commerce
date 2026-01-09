/**
 * Inline Post Editing Functionality
 * Handles edit, save, cancel, and delete operations for forum posts
 */

(function () {
  'use strict';

  let currentlyEditing = null;
  let originalPostData = null;

  // Global edit mode state
  window.editModeActive = false;

  /**
   * Initialize edit functionality when DOM is loaded
   */
  document.addEventListener('DOMContentLoaded', function () {
    initializeEditButtons();
    console.log('✅ Inline edit functionality initialized');
  });

  /**
   * Initialize edit buttons for all posts
   */
  function initializeEditButtons() {
    const editButtons = document.querySelectorAll('.edit-btn');
    editButtons.forEach(button => {
      button.addEventListener('click', handleEditClick);
    });
  }

  /**
   * Handle edit button click
   */
  function handleEditClick(event) {
    event.stopPropagation();
    event.preventDefault();

    const button = event.target;
    const post = button.closest('.discussion-post');

    if (!post) {
      console.error('Post element not found');
      return;
    }

    const postId = post.dataset.postId;

    if (button.classList.contains('editing')) {
      // Currently in edit mode, cancel editing
      cancelEdit(postId);
    } else {
      // Enter edit mode
      if (currentlyEditing && currentlyEditing !== postId) {
        // Cancel any other post being edited
        cancelEdit(currentlyEditing);
      }
      enterEditMode(postId);
    }
  }

  /**
   * Enter edit mode for a post
   */
  function enterEditMode(postId) {
    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const titleElement = post.querySelector('.post-title');
    const contentElement = post.querySelector('.post-text');
    const fullContentElement = post.querySelector('.post-text-full');
    const editButton = post.querySelector('.edit-btn');

    if (!titleElement || !contentElement) {
      console.error('Required post elements not found');
      return;
    }

    // Store original data
    originalPostData = {
      title: titleElement.textContent.trim(),
      content: fullContentElement ? fullContentElement.textContent.trim() : contentElement.textContent.trim()
    };

    // Add editing class and visual feedback
    post.classList.add('post-editing', 'post-edit-transition');
    editButton.classList.add('editing');
    editButton.textContent = 'Cancel';

    // Replace title with input
    const titleInput = document.createElement('textarea');
    titleInput.className = 'inline-edit-title';
    titleInput.value = originalPostData.title;
    titleInput.placeholder = 'Enter post title...';
    titleInput.rows = 1;
    titleElement.style.display = 'none';
    titleElement.parentNode.insertBefore(titleInput, titleElement);

    // Replace content with textarea
    const contentTextarea = document.createElement('textarea');
    contentTextarea.className = 'inline-edit-content';
    contentTextarea.value = originalPostData.content;
    contentTextarea.placeholder = 'Enter post content...';

    // Hide original content elements
    contentElement.style.display = 'none';
    if (fullContentElement) {
      fullContentElement.style.display = 'none';
    }

    contentElement.parentNode.insertBefore(contentTextarea, contentElement);

    // Add character counters
    addCharacterCounters(titleInput, contentTextarea);

    // Create action buttons
    const actionsContainer = createActionButtons(postId);
    contentTextarea.parentNode.insertBefore(actionsContainer, contentTextarea.nextSibling);

    // Auto-resize title input
    autoResizeTextarea(titleInput);
    titleInput.addEventListener('input', () => autoResizeTextarea(titleInput));

    // Focus on title
    titleInput.focus();
    titleInput.select();

    currentlyEditing = postId;

    // Set global edit mode state
    window.editModeActive = true;

    console.log(`📝 Entered edit mode for post ${postId}`);
  }

  /**
   * Create action buttons (Delete, Save - reordered)
   */
  function createActionButtons(postId) {
    const container = document.createElement('div');
    container.className = 'inline-edit-actions';

    container.innerHTML = `
            <button class="inline-edit-btn btn-delete" data-action="delete">
                Delete
            </button>
            <button class="inline-edit-btn btn-save" data-action="save">
                Save
            </button>
        `;

    // Add event listeners
    container.querySelector('[data-action="save"]').addEventListener('click', () => savePost(postId));
    container.querySelector('[data-action="delete"]').addEventListener('click', () => deletePost(postId));

    return container;
  }

  /**
   * Add character counters to inputs
   */
  function addCharacterCounters(titleInput, contentTextarea) {
    // Title counter
    const titleCounter = document.createElement('div');
    titleCounter.className = 'character-count';
    titleInput.parentNode.insertBefore(titleCounter, titleInput.nextSibling);

    // Content counter
    const contentCounter = document.createElement('div');
    contentCounter.className = 'character-count';
    contentTextarea.parentNode.insertBefore(contentCounter, contentTextarea.nextSibling);

    function updateCounters() {
      const titleLength = titleInput.value.length;
      const contentLength = contentTextarea.value.length;

      titleCounter.textContent = `${titleLength}/100 characters`;
      titleCounter.className = `character-count ${titleLength > 100 ? 'error' : titleLength > 80 ? 'warning' : ''}`;

      contentCounter.textContent = `${contentLength}/2000 characters`;
      contentCounter.className = `character-count ${contentLength > 2000 ? 'error' : contentLength > 1800 ? 'warning' : ''}`;
    }

    titleInput.addEventListener('input', updateCounters);
    contentTextarea.addEventListener('input', updateCounters);
    updateCounters();
  }

  /**
   * Auto-resize textarea
   */
  function autoResizeTextarea(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }

  /**
   * Save post changes
   */
  async function savePost(postId) {
    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const titleInput = post.querySelector('.inline-edit-title');
    const contentTextarea = post.querySelector('.inline-edit-content');
    const actionsContainer = post.querySelector('.inline-edit-actions');

    if (!titleInput || !contentTextarea) {
      console.error('Edit elements not found');
      return;
    }

    const title = titleInput.value.trim();
    const content = contentTextarea.value.trim();

    // Validation
    if (!title || title.length < 5) {
      showError(actionsContainer, 'Title must be at least 5 characters long');
      titleInput.focus();
      return;
    }

    if (!content || content.length < 10) {
      showError(actionsContainer, 'Content must be at least 10 characters long');
      contentTextarea.focus();
      return;
    }

    if (title.length > 100) {
      showError(actionsContainer, 'Title cannot exceed 100 characters');
      titleInput.focus();
      return;
    }

    if (content.length > 2000) {
      showError(actionsContainer, 'Content cannot exceed 2000 characters');
      contentTextarea.focus();
      return;
    }

    // Set loading state
    post.classList.add('inline-edit-loading');
    const saveButton = actionsContainer.querySelector('[data-action="save"]');
    const originalSaveText = saveButton.innerHTML;
    saveButton.innerHTML = '⏳ Saving...';
    saveButton.disabled = true;

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title,
          body: content
        })
      });

      const result = await response.json();

      if (result.success) {
        // Update the post display
        updatePostDisplay(postId, title, content);
        exitEditMode(postId);
        showNotification('Post updated successfully!', 'success');
        console.log(`✅ Post ${postId} updated successfully`);
      } else {
        throw new Error(result.error || 'Failed to update post');
      }

    } catch (error) {
      console.error('❌ Save error:', error);
      showError(actionsContainer, error.message || 'Failed to save changes');
    } finally {
      post.classList.remove('inline-edit-loading');
      saveButton.innerHTML = originalSaveText;
      saveButton.disabled = false;
    }
  }

  /**
   * Cancel edit mode
   */
  function cancelEdit(postId) {
    exitEditMode(postId);
    console.log(`❌ Cancelled editing post ${postId}`);
  }

  /**
   * Delete post
   */
  async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const actionsContainer = post.querySelector('.inline-edit-actions');
    const deleteButton = actionsContainer.querySelector('[data-action="delete"]');
    const originalDeleteText = deleteButton.innerHTML;

    // Set loading state
    post.classList.add('inline-edit-loading');
    deleteButton.innerHTML = '⏳ Deleting...';
    deleteButton.disabled = true;

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        // Animate removal
        post.style.transition = 'all 0.5s ease';
        post.style.opacity = '0';
        post.style.transform = 'translateX(-100%)';

        setTimeout(() => {
          post.remove();
          if (currentlyEditing === postId) {
            currentlyEditing = null;
            originalPostData = null;
          }
        }, 500);

        showNotification('Post deleted successfully!', 'success');
        console.log(`🗑️ Post ${postId} deleted successfully`);
      } else {
        throw new Error(result.error || 'Failed to delete post');
      }

    } catch (error) {
      console.error('❌ Delete error:', error);
      showError(actionsContainer, error.message || 'Failed to delete post');

      // Reset button
      post.classList.remove('inline-edit-loading');
      deleteButton.innerHTML = originalDeleteText;
      deleteButton.disabled = false;
    }
  }

  /**
   * Update post display after successful save
   */
  function updatePostDisplay(postId, newTitle, newContent) {
    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const titleElement = post.querySelector('.post-title');
    const contentElement = post.querySelector('.post-text');
    const fullContentElement = post.querySelector('.post-text-full');

    // Update title
    titleElement.textContent = newTitle;

    // Check if we're on discussion page (single post view) or forum page (post list)
    const isDiscussionPage = window.location.pathname.includes('discussion-page') ||
      document.querySelector('.comments-section-reddit') !== null;

    if (isDiscussionPage) {
      // Discussion page: show full content, no excerpts
      if (contentElement) {
        contentElement.textContent = newContent;
        contentElement.style.display = 'block';
      }

      if (fullContentElement) {
        fullContentElement.textContent = newContent;
        fullContentElement.style.display = 'none'; // Keep hidden as post-text shows full content
      }

      // Remove any read-more buttons that might exist
      const readMoreBtn = post.querySelector('.read-more-btn');
      if (readMoreBtn) {
        readMoreBtn.remove();
      }
    } else {
      // Forum page: use excerpt logic
      const excerpt = newContent.length > 150 ? newContent.substring(0, 150) + '...' : newContent;
      contentElement.textContent = excerpt;

      if (fullContentElement) {
        fullContentElement.textContent = newContent;
      } else if (newContent.length > 150) {
        // Create full content element if it didn't exist before
        const fullContent = document.createElement('p');
        fullContent.className = 'post-text-full';
        fullContent.style.display = 'none';
        fullContent.textContent = newContent;
        contentElement.parentNode.appendChild(fullContent);

        // Add read more button
        const readMoreBtn = document.createElement('button');
        readMoreBtn.className = 'read-more-btn';
        readMoreBtn.textContent = 'Read more...';
        readMoreBtn.onclick = function (event) {
          toggleContent(this, postId);
          event.stopPropagation();
        };
        fullContent.parentNode.appendChild(readMoreBtn);
      }
    }

    console.log(`✅ Updated post display - Discussion page: ${isDiscussionPage}, Content length: ${newContent.length}`);
  }

  /**
   * Exit edit mode
   */
  function exitEditMode(postId) {
    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const titleElement = post.querySelector('.post-title');
    const contentElement = post.querySelector('.post-text');
    const editButton = post.querySelector('.edit-btn');

    // Remove editing elements
    const titleInput = post.querySelector('.inline-edit-title');
    const contentTextarea = post.querySelector('.inline-edit-content');
    const actionsContainer = post.querySelector('.inline-edit-actions');
    const characterCounters = post.querySelectorAll('.character-count');
    const errorMessages = post.querySelectorAll('.inline-edit-error, .inline-edit-success');

    if (titleInput) titleInput.remove();
    if (contentTextarea) contentTextarea.remove();
    if (actionsContainer) actionsContainer.remove();
    characterCounters.forEach(counter => counter.remove());
    errorMessages.forEach(msg => msg.remove());

    // Restore original display
    titleElement.style.display = '';
    contentElement.style.display = '';
    const fullContentElement = post.querySelector('.post-text-full');
    if (fullContentElement) {
      fullContentElement.style.display = 'none';
    }

    // Reset classes and button
    post.classList.remove('post-editing', 'post-edit-transition', 'inline-edit-loading');
    editButton.classList.remove('editing');
    editButton.textContent = 'Edit';

    currentlyEditing = null;
    originalPostData = null;

    // Clear global edit mode state
    window.editModeActive = false;
  }

  /**
   * Show error message
   */
  function showError(container, message) {
    // Remove existing messages
    const existingMessages = container.parentNode.querySelectorAll('.inline-edit-error, .inline-edit-success');
    existingMessages.forEach(msg => msg.remove());

    const errorDiv = document.createElement('div');
    errorDiv.className = 'inline-edit-error';
    errorDiv.textContent = message;
    container.parentNode.insertBefore(errorDiv, container.nextSibling);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (errorDiv.parentNode) {
        errorDiv.remove();
      }
    }, 5000);
  }

  /**
   * Show notification
   */
  function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
            <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
            <span class="notification-text">${message}</span>
        `;

    // Add styles
    notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
            color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
            padding: 12px 20px;
            border-radius: 5px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            z-index: 1000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
        `;

    document.body.appendChild(notification);

    // Show notification
    setTimeout(() => {
      notification.style.opacity = '1';
      notification.style.transform = 'translateX(0)';
    }, 100);

    // Hide and remove notification
    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // Make functions globally available if needed
  window.initializeEditButtons = initializeEditButtons;

  console.log('📝 Inline edit module loaded');
})();
