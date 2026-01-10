/**
 * Vote System (Like/Unlike)
 * Handles voting on posts and comments with authentication check
 */

(function () {
  'use strict';

  let authStatusReady = false;
  let voteButtons = [];

  /**
   * Initialize vote system
   */
  document.addEventListener('DOMContentLoaded', function () {
    console.log('🔄 Initializing vote system...');

    // Wait for auth status to be loaded
    if (window.authStatus && !window.authStatus.loading) {
      authStatusReady = true;
      initializeVoteButtons();
    } else {
      // Listen for auth status loaded event
      document.addEventListener('authStatusLoaded', function () {
        authStatusReady = true;
        console.log('✅ Auth status received in vote system:', window.authStatus);
        initializeVoteButtons();
      });
    }
  });

  /**
   * Initialize all vote buttons
   */
  function initializeVoteButtons() {
    // Select ALL vote buttons including comment votes with multiple possible selectors
    voteButtons = document.querySelectorAll('.vote-btn, .vote-comment, button[data-comment-id].vote-btn, button[data-comment-id].vote-comment');
    console.log(`📊 Found ${voteButtons.length} vote buttons (posts + comments)`);

    voteButtons.forEach(button => {
      // Remove any existing listeners to prevent duplicates
      const newButton = button.cloneNode(true);
      button.parentNode.replaceChild(newButton, button);
      newButton.addEventListener('click', handleVote);

      console.log('🔘 Initialized vote button:', {
        postId: newButton.dataset.postId,
        commentId: newButton.dataset.commentId,
        classes: newButton.className
      });
    });

    // Re-query after cloning to get fresh references
    voteButtons = document.querySelectorAll('.vote-btn, .vote-comment, button[data-comment-id].vote-btn, button[data-comment-id].vote-comment');

    // Load initial vote states
    loadVoteStates();
  }

  /**
   * Handle vote button click
   */
  async function handleVote(event) {
    event.preventDefault();
    event.stopPropagation();

    const button = event.currentTarget;
    const postId = button.dataset.postId;
    const commentId = button.dataset.commentId;

    console.log('🖱️ Vote button clicked:', {
      postId,
      commentId,
      authenticated: window.authStatus?.authenticated,
      buttonClasses: button.className,
      isComment: !!commentId
    });

    // Check authentication
    if (!authStatusReady || !window.authStatus || !window.authStatus.authenticated) {
      console.log('❌ User not authenticated, showing prompt');
      showAuthPrompt();
      return;
    }

    // Prevent double-clicking
    if (button.disabled) {
      console.log('⚠️ Button already disabled, skipping');
      return;
    }

    const isVoted = button.classList.contains('voted');
    const action = isVoted ? 'unlike' : 'like';

    console.log(`📤 Sending ${action} request for post ${postId}${commentId ? `, comment ${commentId}` : ''}`);

    // Disable button during request
    button.disabled = true;
    button.classList.add('voting');

    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          postId: postId,
          commentId: commentId || null,
          action: action
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process vote');
      }

      if (data.success) {
        // Update button state
        updateVoteButton(button, data.hasVoted, data.count);
        console.log(`✅ Vote ${action} successful:`, data);
      } else {
        throw new Error(data.error || 'Vote failed');
      }

    } catch (error) {
      console.error('❌ Vote error:', error);
      showNotification(error.message || 'Failed to process vote. Please try again.', 'error');
    } finally {
      // Re-enable button
      button.disabled = false;
      button.classList.remove('voting');
    }
  }

  /**
   * Update vote button appearance
   */
  function updateVoteButton(button, isVoted, count) {
    if (isVoted) {
      button.classList.add('voted');
      button.innerHTML = `❤️ <span class="vote-count">${count}</span>`;
    } else {
      button.classList.remove('voted');
      button.innerHTML = `🤍 <span class="vote-count">${count}</span>`;
    }

    // Add animation
    button.classList.add('voting');
    setTimeout(() => {
      button.classList.remove('voting');
    }, 600);
  }

  /**
   * Load vote states for all visible posts/comments
   */
  async function loadVoteStates() {
    const postId = getPostIdFromUrl();

    if (!postId) {
      // Forum page - load votes for all visible posts
      const postButtons = document.querySelectorAll('.vote-btn[data-post-id]:not([data-comment-id])');
      console.log(`📋 Forum page: Loading votes for ${postButtons.length} posts`);

      postButtons.forEach(async (button) => {
        const postId = button.dataset.postId;
        await loadPostVotes(postId);
      });
    } else {
      // Single post page - load votes for post and comments
      console.log(`📋 Post page: Loading votes for post ${postId} and its comments`);
      await loadPostVotes(postId);
    }
  }

  /**
   * Load votes for a specific post and its comments
   */
  async function loadPostVotes(postId) {
    try {
      const response = await fetch(`/api/post/${postId}/votes`, {
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error('Failed to load votes');
      }

      const data = await response.json();
      console.log(`📊 Vote data for post ${postId}:`, data);

      // Update post vote button
      const postButton = document.querySelector(`.vote-btn[data-post-id="${postId}"]:not([data-comment-id])`);
      if (postButton && data.post) {
        updateVoteButton(postButton, data.post.hasVoted, data.post.count);
        console.log(`✅ Updated post ${postId} vote button: ${data.post.count} votes, hasVoted: ${data.post.hasVoted}`);
      }

      // Update comment vote buttons - try multiple selectors
      if (data.comments) {
        Object.keys(data.comments).forEach(commentKey => {
          const commentId = commentKey.replace('comment_', '');

          // Try multiple selectors to find comment vote buttons
          const selectors = [
            `button.vote-btn[data-post-id="${postId}"][data-comment-id="${commentId}"]`,
            `button.vote-comment[data-post-id="${postId}"][data-comment-id="${commentId}"]`,
            `.vote-btn[data-post-id="${postId}"][data-comment-id="${commentId}"]`,
            `.vote-comment[data-post-id="${postId}"][data-comment-id="${commentId}"]`,
            `[data-comment-id="${commentId}"] .vote-btn`,
            `[data-comment-id="${commentId}"] .vote-comment`,
            `button[data-comment-id="${commentId}"]`
          ];

          let commentButton = null;
          for (const selector of selectors) {
            const buttons = document.querySelectorAll(selector);
            if (buttons.length > 0) {
              // Find the button that is specifically for voting (has vote classes)
              for (const btn of buttons) {
                if (btn.classList.contains('vote-btn') || btn.classList.contains('vote-comment')) {
                  commentButton = btn;
                  console.log(`🎯 Found comment button with selector: ${selector}`);
                  break;
                }
              }
              if (commentButton) break;
            }
          }

          if (commentButton) {
            const commentData = data.comments[commentKey];
            updateVoteButton(commentButton, commentData.hasVoted, commentData.count);
            console.log(`✅ Updated comment ${commentId} vote button: ${commentData.count} votes, hasVoted: ${commentData.hasVoted}`);
          } else {
            console.warn(`⚠️ Could not find vote button for comment ${commentId}`);
            console.log('Available buttons:', document.querySelectorAll(`[data-comment-id="${commentId}"]`));
          }
        });
      }

      console.log(`✅ Loaded votes for post ${postId}`);

    } catch (error) {
      console.error(`❌ Error loading votes for post ${postId}:`, error);
    }
  }

  /**
   * Get post ID from URL
   */
  function getPostIdFromUrl() {
    const path = window.location.pathname;
    const match = path.match(/\/discussion-page\/(\d+)/);
    return match ? match[1] : null;
  }

  /**
   * Show authentication prompt
   */
  function showAuthPrompt() {
    // Remove existing prompt
    const existing = document.querySelector('.auth-prompt-overlay');
    if (existing) {
      existing.remove();
    }

    const overlay = document.createElement('div');
    overlay.className = 'auth-prompt-overlay';
    overlay.innerHTML = `
      <div class="auth-prompt">
        <h3>🔒 Login Required</h3>
        <p>You need to be logged in to like posts and comments.</p>
        <p class="auth-prompt-subtitle">Join our community to interact with posts!</p>
        <div class="auth-prompt-actions">
          <button class="btn-secondary" onclick="this.closest('.auth-prompt-overlay').remove()">
            Cancel
          </button>
          <button class="btn-primary" onclick="window.location.href='/login'">
            Login Now
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Close on overlay click
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) {
        overlay.remove();
        document.body.style.overflow = '';
      }
    });

    // Prevent body scrolling
    document.body.style.overflow = 'hidden';

    console.log('🔒 Auth prompt displayed');
  }

  /**
   * Show notification
   */
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
      <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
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
    }, 3000);
  }

  // Expose for debugging
  window.voteDebug = {
    authStatus: () => window.authStatus,
    authReady: () => authStatusReady,
    reloadVotes: () => loadVoteStates(),
    reinitialize: () => initializeVoteButtons(),
    testCommentVote: (postId, commentId) => {
      console.log('🧪 Testing comment vote:', { postId, commentId });
      const selectors = [
        `button.vote-btn[data-post-id="${postId}"][data-comment-id="${commentId}"]`,
        `button.vote-comment[data-post-id="${postId}"][data-comment-id="${commentId}"]`
      ];

      for (const selector of selectors) {
        const button = document.querySelector(selector);
        console.log(`Testing selector: ${selector}`, button);
        if (button) {
          console.log('Found button, clicking...', button);
          button.click();
          return;
        }
      }
      console.log('❌ No button found for comment vote');
    },
    listAllVoteButtons: () => {
      const all = document.querySelectorAll('.vote-btn, .vote-comment, button[data-comment-id]');
      console.log(`Total vote buttons found: ${all.length}`);
      all.forEach((btn, i) => {
        console.log(`Button ${i}:`, {
          postId: btn.dataset.postId,
          commentId: btn.dataset.commentId,
          classes: btn.className,
          text: btn.textContent.trim()
        });
      });
    }
  };

  console.log('💖 Vote system loaded');
})();
