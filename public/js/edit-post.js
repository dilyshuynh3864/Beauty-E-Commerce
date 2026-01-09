/**
 * Inline Post Editing Functionality
 * Handles edit, save, cancel, and delete operations for forum posts and comments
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
    setupMutationObserver();
    console.log('✅ Inline edit functionality initialized');
  });

  /**
   * Initialize edit buttons for all posts and comments
   */
  function initializeEditButtons() {
    const editButtons = document.querySelectorAll('.edit-btn:not([data-edit-initialized])');
    editButtons.forEach(button => {
      button.addEventListener('click', handleEditClick);
      button.setAttribute('data-edit-initialized', 'true');
    });

    // Also initialize comment edit buttons
    const commentEditButtons = document.querySelectorAll('.edit-comment:not([data-edit-initialized])');
    commentEditButtons.forEach(button => {
      button.addEventListener('click', handleCommentEditClick);
      button.setAttribute('data-edit-initialized', 'true');
    });

    console.log(`✅ Initialized ${editButtons.length} post edit buttons and ${commentEditButtons.length} comment edit buttons`);
  }

  /**
   * Reinitialize edit buttons for newly added content
   */
  function reinitializeEditButtons() {
    initializeEditButtons();
  }

  /**
   * Observer to watch for new comments being added to the DOM
   */
  function setupMutationObserver() {
    const observer = new MutationObserver(function (mutations) {
      let shouldReinitialize = false;

      mutations.forEach(function (mutation) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(function (node) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Check if the added node contains comment elements or edit buttons
              if (node.classList?.contains('comment-thread') ||
                node.classList?.contains('comment-reply') ||
                node.querySelector?.('.edit-comment') ||
                node.querySelector?.('.edit-btn')) {
                shouldReinitialize = true;
              }
            }
          });
        }
      });

      if (shouldReinitialize) {
        console.log('🔄 New comments detected, reinitializing edit buttons...');
        reinitializeEditButtons();
      }
    });

    // Start observing the comments section
    const commentsSection = document.querySelector('.comments-section-reddit');
    if (commentsSection) {
      observer.observe(commentsSection, {
        childList: true,
        subtree: true
      });
    }

    // Also observe the main discussion section for post changes
    const discussionSection = document.querySelector('.discussion-post-section');
    if (discussionSection) {
      observer.observe(discussionSection, {
        childList: true,
        subtree: true
      });
    }

    console.log('👁️ Mutation observer set up to watch for new comments');
  }

  /**
   * Handle edit button click
   */
  function handleEditClick(event) {
    event.stopPropagation();
    event.preventDefault();

    const button = event.target;

    // Check if this is a comment edit button
    if (button.classList.contains('edit-comment')) {
      handleCommentEditClick(event);
      return;
    }

    // Handle post edit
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
        if (currentlyEditing.includes('comment_')) {
          cancelCommentEdit(currentlyEditing.replace('comment_', ''));
        } else {
          cancelEdit(currentlyEditing);
        }
      }
      enterEditMode(postId);
    }
  }

  /**
   * Handle comment edit button click
   */
  function handleCommentEditClick(event) {
    event.stopPropagation();
    event.preventDefault();

    const button = event.target;
    const commentElement = button.closest('.comment-thread, .comment-reply');

    if (!commentElement) {
      console.error('Comment element not found for button:', button);
      console.log('Available comment elements:', document.querySelectorAll('.comment-thread, .comment-reply'));
      return;
    }

    const commentId = commentElement.dataset.commentId;
    console.log('Found comment element with ID:', commentId);

    if (button.classList.contains('editing')) {
      // Currently in edit mode, cancel editing
      cancelCommentEdit(commentId);
    } else {
      // Enter edit mode
      if (currentlyEditing && currentlyEditing !== `comment_${commentId}`) {
        // Cancel any other comment being edited
        if (currentlyEditing.includes('comment_')) {
          cancelCommentEdit(currentlyEditing.replace('comment_', ''));
        } else {
          cancelEdit(currentlyEditing);
        }
      }
      enterCommentEditMode(commentId);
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
   * Enter edit mode for a comment
   */
  function enterCommentEditMode(commentId) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (!commentElement) return;

    const commentBody = commentElement.querySelector('.comment-body p');
    const editButton = commentElement.querySelector('.edit-comment');

    if (!commentBody) {
      console.error('Required comment elements not found');
      return;
    }

    // Store original data
    originalPostData = {
      content: commentBody.textContent.trim()
    };

    // Add editing class and visual feedback
    commentElement.classList.add('comment-editing', 'post-edit-transition');
    editButton.classList.add('editing');
    editButton.textContent = 'Cancel';

    // Replace content with textarea
    const contentTextarea = document.createElement('textarea');
    contentTextarea.className = 'inline-edit-content inline-edit-comment';
    contentTextarea.value = originalPostData.content;
    contentTextarea.placeholder = 'Enter comment text...';
    contentTextarea.rows = 3;

    // Hide original content
    commentBody.style.display = 'none';
    commentBody.parentNode.insertBefore(contentTextarea, commentBody);

    // Add character counter
    addCommentCharacterCounter(contentTextarea);

    // Create action buttons for comment
    const actionsContainer = createCommentActionButtons(commentId);
    contentTextarea.parentNode.insertBefore(actionsContainer, contentTextarea.nextSibling);

    // Auto-resize textarea
    autoResizeTextarea(contentTextarea);
    contentTextarea.addEventListener('input', () => autoResizeTextarea(contentTextarea));

    // Focus on textarea
    contentTextarea.focus();
    contentTextarea.select();

    currentlyEditing = `comment_${commentId}`;

    // Set global edit mode state
    window.editModeActive = true;

    console.log(`📝 Entered edit mode for comment ${commentId}`);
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
   * Create action buttons for comments
   */
  function createCommentActionButtons(commentId) {
    const container = document.createElement('div');
    container.className = 'inline-edit-actions comment-edit-actions';

    container.innerHTML = `
            <button class="inline-edit-btn btn-delete" data-action="delete">
                Delete
            </button>
            <button class="inline-edit-btn btn-save" data-action="save">
                Save
            </button>
        `;

    // Add event listeners
    container.querySelector('[data-action="save"]').addEventListener('click', () => saveComment(commentId));
    container.querySelector('[data-action="delete"]').addEventListener('click', () => deleteComment(commentId));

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
   * Add character counter for comments
   */
  function addCommentCharacterCounter(contentTextarea) {
    const contentCounter = document.createElement('div');
    contentCounter.className = 'character-count';
    contentTextarea.parentNode.insertBefore(contentCounter, contentTextarea.nextSibling);

    function updateCounter() {
      const contentLength = contentTextarea.value.length;
      contentCounter.textContent = `${contentLength}/500 characters`;
      contentCounter.className = `character-count ${contentLength > 500 ? 'error' : contentLength > 450 ? 'warning' : ''}`;
    }

    contentTextarea.addEventListener('input', updateCounter);
    updateCounter();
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
   * Save comment changes
   */
  async function saveComment(commentId) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (!commentElement) return;

    const contentTextarea = commentElement.querySelector('.inline-edit-comment');
    const actionsContainer = commentElement.querySelector('.comment-edit-actions');

    if (!contentTextarea) {
      console.error('Comment edit elements not found');
      return;
    }

    const content = contentTextarea.value.trim();

    // Validation
    if (!content || content.length < 3) {
      showError(actionsContainer, 'Comment must be at least 3 characters long');
      contentTextarea.focus();
      return;
    }

    if (content.length > 500) {
      showError(actionsContainer, 'Comment cannot exceed 500 characters');
      contentTextarea.focus();
      return;
    }

    // Get post ID from URL or data attribute
    const postId = getPostIdFromPage();
    if (!postId) {
      showError(actionsContainer, 'Unable to determine post ID');
      return;
    }

    // Set loading state
    commentElement.classList.add('inline-edit-loading');
    const saveButton = actionsContainer.querySelector('[data-action="save"]');
    const originalSaveText = saveButton.innerHTML;
    saveButton.innerHTML = '⏳ Saving...';
    saveButton.disabled = true;

    try {
      const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: content
        })
      });

      const result = await response.json();

      if (result.success) {
        // Update the comment display
        updateCommentDisplay(commentId, content);
        exitCommentEditMode(commentId);
        showNotification('Comment updated successfully!', 'success');
        console.log(`✅ Comment ${commentId} updated successfully`);
      } else {
        throw new Error(result.error || 'Failed to update comment');
      }

    } catch (error) {
      console.error('❌ Save comment error:', error);
      showError(actionsContainer, error.message || 'Failed to save comment');
    } finally {
      commentElement.classList.remove('inline-edit-loading');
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
   * Cancel comment edit mode
   */
  function cancelCommentEdit(commentId) {
    exitCommentEditMode(commentId);
    console.log(`❌ Cancelled editing comment ${commentId}`);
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
   * Delete comment
   */
  async function deleteComment(commentId) {
    if (!confirm('Are you sure you want to delete this comment? This action cannot be undone.')) {
      return;
    }

    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (!commentElement) return;

    const postId = getPostIdFromPage();
    if (!postId) {
      console.error('Unable to determine post ID');
      return;
    }

    const actionsContainer = commentElement.querySelector('.comment-edit-actions');
    const deleteButton = actionsContainer.querySelector('[data-action="delete"]');
    const originalDeleteText = deleteButton.innerHTML;

    // Set loading state
    commentElement.classList.add('inline-edit-loading');
    deleteButton.innerHTML = '⏳ Deleting...';
    deleteButton.disabled = true;

    try {
      const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        // Animate removal
        commentElement.style.transition = 'all 0.5s ease';
        commentElement.style.opacity = '0';
        commentElement.style.transform = 'translateX(-100%)';

        setTimeout(() => {
          commentElement.remove();
          if (currentlyEditing === `comment_${commentId}`) {
            currentlyEditing = null;
            originalPostData = null;
            window.editModeActive = false;
          }

          // Update comment count in header
          updateCommentCount(-1);
        }, 500);

        showNotification('Comment deleted successfully!', 'success');
        console.log(`🗑️ Comment ${commentId} deleted successfully`);
      } else {
        throw new Error(result.error || 'Failed to delete comment');
      }

    } catch (error) {
      console.error('❌ Delete comment error:', error);
      showError(actionsContainer, error.message || 'Failed to delete comment');

      // Reset button
      commentElement.classList.remove('inline-edit-loading');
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
   * Update comment display after successful save
   */
  function updateCommentDisplay(commentId, newContent) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (!commentElement) return;

    const commentBody = commentElement.querySelector('.comment-body p');
    if (commentBody) {
      commentBody.textContent = newContent;
    }

    console.log(`✅ Updated comment display for comment ${commentId}`);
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
   * Exit comment edit mode
   */
  function exitCommentEditMode(commentId) {
    const commentElement = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (!commentElement) return;

    const commentBody = commentElement.querySelector('.comment-body p');
    const editButton = commentElement.querySelector('.edit-comment');

    // Remove editing elements
    const contentTextarea = commentElement.querySelector('.inline-edit-comment');
    const actionsContainer = commentElement.querySelector('.comment-edit-actions');
    const characterCounters = commentElement.querySelectorAll('.character-count');
    const errorMessages = commentElement.querySelectorAll('.inline-edit-error, .inline-edit-success');

    if (contentTextarea) contentTextarea.remove();
    if (actionsContainer) actionsContainer.remove();
    characterCounters.forEach(counter => counter.remove());
    errorMessages.forEach(msg => msg.remove());

    // Restore original display
    if (commentBody) {
      commentBody.style.display = '';
    }

    // Reset classes and button
    commentElement.classList.remove('comment-editing', 'post-edit-transition', 'inline-edit-loading');
    if (editButton) {
      editButton.classList.remove('editing');
      editButton.textContent = 'Edit';
    }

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

  /**
   * Get post ID from current page
   */
  function getPostIdFromPage() {
    // Try to get from URL first (for discussion page)
    const pathMatch = window.location.pathname.match(/\/discussion-page\/(\d+)/);
    if (pathMatch) {
      return pathMatch[1];
    }

    // Try to get from post element
    const postElement = document.querySelector('.discussion-post[data-post-id]');
    if (postElement) {
      return postElement.dataset.postId;
    }

    return null;
  }

  /**
   * Update comment count in the page header
   */
  function updateCommentCount(delta) {
    const commentHeader = document.querySelector('.comments-header h3');
    if (commentHeader) {
      const currentText = commentHeader.textContent;
      const currentCount = parseInt(currentText.match(/\d+/)?.[0] || '0');
      const newCount = Math.max(0, currentCount + delta);
      commentHeader.textContent = `Comments (${newCount})`;
    }
  }

  // Make functions globally available if needed
  window.initializeEditButtons = initializeEditButtons;
  window.reinitializeEditButtons = reinitializeEditButtons;

  console.log('📝 Inline edit module loaded');
})();
