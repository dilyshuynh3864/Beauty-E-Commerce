// Navigation functions
function scrollToComments() {
  document.getElementById("commentsSection").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function sharePost(postId) {
  const url = `${window.location.origin}/discussion-page/${postId}`;
  const title = document.querySelector(".post-title").textContent;

  if (navigator.share) {
    navigator
      .share({
        title: `Beauty Discussion: ${title}`,
        text: "Check out this beauty discussion!",
        url: url,
      })
      .catch((err) => console.log("Error sharing:", err));
  } else {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        showNotification("Link copied to clipboard!", "success");
      })
      .catch(() => {
        console.log("Share URL:", url);
        showNotification("Unable to copy link", "error");
      });
  }
}

// Image modal functions
function openImageModal(imageSrc) {
  const modal = document.getElementById("imageModal");
  const modalImg = document.getElementById("modalImage");
  modal.style.display = "block";
  modalImg.src = imageSrc;
}

function closeImageModal() {
  document.getElementById("imageModal").style.display = "none";
}

// Comment modal functions
function openCommentModal() {
  // Check if user is authenticated
  if (!window.isUserAuthenticated) {
    openLoginPromptModal();
    return;
  }

  document.getElementById("commentModal").style.display = "flex";
  document.getElementById("commentText").focus();
}

function closeCommentModal() {
  document.getElementById("commentModal").style.display = "none";
  document.getElementById("commentForm").reset();

  // Reset reply state
  window.replyingToCommentId = null;

  // Reset modal title
  const modalTitle = document.querySelector("#commentModal .modal-header h3");
  if (modalTitle) {
    modalTitle.textContent = "Add a Comment";
  }
}

// Login prompt modal functions
function openLoginPromptModal() {
  const loginModal = document.getElementById("loginPromptModal");
  if (loginModal) {
    loginModal.style.display = "flex";
  }
}

function closeLoginPromptModal() {
  const loginModal = document.getElementById("loginPromptModal");
  if (loginModal) {
    loginModal.style.display = "none";
  }
}

function goToLogin() {
  window.location.href = "/login";
}

// Add comment functionality
document.addEventListener("DOMContentLoaded", function () {
  // Check authentication status when page loads
  checkAuthenticationStatus();

  const addCommentBtn = document.getElementById("addCommentBtn");
  const addFirstCommentBtn = document.getElementById("addFirstCommentBtn");
  const commentForm = document.getElementById("commentForm");
  const closeBtn = document.querySelector(".close-comment-modal");
  const closeLoginPromptBtn = document.querySelector(".close-login-prompt-modal");

  if (addCommentBtn) {
    addCommentBtn.addEventListener("click", openCommentModal);
  }

  if (addFirstCommentBtn) {
    addFirstCommentBtn.addEventListener("click", openCommentModal);
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", closeCommentModal);
  }

  if (closeLoginPromptBtn) {
    closeLoginPromptBtn.addEventListener("click", closeLoginPromptModal);
  }

  if (commentForm) {
    commentForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const commentText = document.getElementById("commentText").value.trim();

      if (commentText) {
        // Get the post ID from the page
        const postElement = document.querySelector(".discussion-post");
        const postId = postElement?.getAttribute("data-post-id");

        if (!postId) {
          showNotification("Could not find post ID", "error");
          return;
        }

        try {
          // Prepare request body
          const requestBody = { commentText: commentText };

          // Add parent comment ID if this is a reply
          if (window.replyingToCommentId) {
            requestBody.parentCommentId = window.replyingToCommentId;
          }

          // Send comment to server
          const response = await fetch(`/api/posts/${postId}/comments`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(requestBody),
          });

          const data = await response.json();

          if (response.ok && data.success) {
            // Add the comment to the page
            addCommentToPage(data.comment, window.replyingToCommentId);

            // Update comment count
            updateCommentCount();

            showNotification(
              window.replyingToCommentId
                ? "Reply posted successfully!"
                : "Comment posted successfully!",
              "success"
            );

            // Reset reply state
            window.replyingToCommentId = null;

            closeCommentModal();

            // Reinitialize edit buttons for the new comment
            if (window.reinitializeEditButtons) {
              setTimeout(() => {
                window.reinitializeEditButtons();
              }, 100);
            }
          } else {
            showNotification(data.error || "Failed to post comment", "error");
          }
        } catch (error) {
          console.error("Error posting comment:", error);
          showNotification(
            "Failed to post comment. Please try again.",
            "error"
          );
        }
      }
    });
  }

  // Close modal when clicking outside
  const commentModal = document.getElementById("commentModal");
  if (commentModal) {
    commentModal.addEventListener("click", function (e) {
      if (e.target === this) {
        closeCommentModal();
      }
    });
  }

  const loginPromptModal = document.getElementById("loginPromptModal");
  if (loginPromptModal) {
    loginPromptModal.addEventListener("click", function (e) {
      if (e.target === this) {
        closeLoginPromptModal();
      }
    });
  }

  // Reply functionality for comments - only handle reply buttons, let edit-post.js handle edit buttons
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("reply-comment")) {
      // Check if user is authenticated
      if (!window.isUserAuthenticated) {
        openLoginPromptModal();
        return;
      }

      const commentId = e.target.getAttribute("data-comment-id");
      console.log("Replying to comment:", commentId);
      // Store the parent comment ID in a global variable
      window.replyingToCommentId = commentId;
      // Update modal title to indicate it's a reply
      const modalTitle = document.querySelector("#commentModal .modal-header h3");
      if (modalTitle) {
        modalTitle.textContent = "Add a Reply";
      }
      // Open the comment modal for reply
      openCommentModal();
    }
  });
});

/**
 * Check authentication status from server
 */
async function checkAuthenticationStatus() {
  try {
    const response = await fetch('/api/check-auth');
    const data = await response.json();

    // Set global authentication status
    window.isUserAuthenticated = data.authenticated || false;
    window.currentUser = data.user || null;

    console.log('Authentication status:', window.isUserAuthenticated ? 'Logged in' : 'Not logged in');

    // Update UI based on authentication status
    updateUIForAuthStatus();
  } catch (error) {
    console.error('Failed to check authentication status:', error);
    window.isUserAuthenticated = false;
    window.currentUser = null;
  }
}

/**
 * Update UI elements based on authentication status
 */
function updateUIForAuthStatus() {
  const addCommentBtn = document.getElementById("addCommentBtn");
  const addFirstCommentBtn = document.getElementById("addFirstCommentBtn");
  const replyButtons = document.querySelectorAll(".reply-comment");

  if (!window.isUserAuthenticated) {
    // Update button text to indicate login required
    if (addCommentBtn) {
      addCommentBtn.innerHTML = '🔐 Login to Comment';
      addCommentBtn.title = 'You must be logged in to leave a comment';
    }

    if (addFirstCommentBtn) {
      addFirstCommentBtn.innerHTML = '🔐 Login to Comment';
      addFirstCommentBtn.title = 'You must be logged in to leave a comment';
    }

    // Update reply buttons
    replyButtons.forEach(btn => {
      btn.innerHTML = '🔐 Login to Reply';
      btn.title = 'You must be logged in to reply';
    });
  } else {
    // Restore original button text for authenticated users
    if (addCommentBtn) {
      addCommentBtn.innerHTML = '💬 Add Comment';
      addCommentBtn.title = 'Add a comment to this discussion';
    }

    if (addFirstCommentBtn) {
      addFirstCommentBtn.innerHTML = '💬 Add the first comment';
      addFirstCommentBtn.title = 'Be the first to comment on this post';
    }

    // Update reply buttons
    replyButtons.forEach(btn => {
      btn.innerHTML = '💬 Reply';
      btn.title = 'Reply to this comment';
    });
  }
}

// Function to add a comment to the page dynamically
function addCommentToPage(commentData, parentCommentId) {
  const commentsSection = document.getElementById("commentsSection");

  // Remove "no comments" message if it exists
  const noComments = commentsSection.querySelector(".no-comments");
  if (noComments) {
    noComments.remove();
  }

  // Format the timestamp
  const timestamp = new Date(commentData.timestamp);
  const timeAgo = getTimeAgo(timestamp);
  const formattedDate = timestamp.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // Create comment HTML with proper edit button classes
  const commentHTML = `
    <div class="comment-reply" data-comment-id="${commentData.comment_id}">
      <div class="comment-header">
        <div class="comment-header-left">
          <img
            src="${commentData.user.avatar}"
            alt="${commentData.user.username} Avatar"
            class="comment-avatar"
          />
          <span class="comment-username">${commentData.user.username}</span>
          <span class="comment-time">${timeAgo}</span>
          <span class="comment-date">• ${formattedDate}</span>
        </div>
        <div class="comment-header-right">
          <button
            class="action-btn edit-btn edit-comment"
            data-comment-id="${commentData.comment_id}"
            title="Edit Comment"
          >
            Edit
          </button>
        </div>
      </div>
      <div class="comment-body">
        <p>${escapeHtml(commentData.comment_text)}</p>
      </div>
      <div class="comment-actions">
        <button
          class="vote-btn vote-comment"
          data-post-id="${commentData.post_id}"
          data-comment-id="${commentData.comment_id}"
          title="Like this comment"
        >
          🤍 <span class="vote-count">0</span>
        </button>
        <button
          class="comment-btn reply-comment"
          data-comment-id="${commentData.comment_id}"
        >
          💬 Reply
        </button>
      </div>
    </div>
  `;

  // If this is a reply to an existing comment
  if (parentCommentId) {
    const parentComment = document.querySelector(
      `.comment-thread[data-comment-id="${parentCommentId}"]`
    );
    if (parentComment) {
      // Find or create the replies container
      let repliesContainer = parentComment.querySelector(".comment-replies");
      if (!repliesContainer) {
        repliesContainer = document.createElement("div");
        repliesContainer.className = "comment-replies";
        parentComment.appendChild(repliesContainer);
      }
      // Add the reply to the replies container
      repliesContainer.insertAdjacentHTML("beforeend", commentHTML);
      return;
    }
  }

  // If not a reply or parent not found, add as a top-level comment
  const topLevelCommentHTML = commentHTML.replace(
    'class="comment-reply"',
    'class="comment-thread"'
  );

  // Insert the new comment at the end of comments section (before any footer/pagination)
  const commentsHeader = commentsSection.querySelector(".comments-header");
  if (commentsHeader) {
    commentsHeader.insertAdjacentHTML("afterend", topLevelCommentHTML);
  } else {
    commentsSection.insertAdjacentHTML("beforeend", topLevelCommentHTML);
  }

  // Reinitialize edit buttons for the new comment
  if (window.reinitializeEditButtons) {
    setTimeout(() => {
      window.reinitializeEditButtons();
    }, 100);
  }
}

// Function to update comment count
function updateCommentCount() {
  const commentThreads = document.querySelectorAll(".comment-thread");
  const count = commentThreads.length;

  // Update in comments header
  const commentsHeader = document.querySelector(".comments-header h3");
  if (commentsHeader) {
    commentsHeader.textContent = `Comments (${count})`;
  }

  // Update in post actions
  const commentBtn = document.querySelector(".post-actions .comment-btn");
  if (commentBtn) {
    commentBtn.innerHTML = `💬 ${count}`;
  }
}

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Helper function to get time ago string
function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString();
}

// Notification system
function showNotification(message, type = "info") {
  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.innerHTML = `
        <span class="notification-icon">${type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️"}</span>
        <span class="notification-text">${message}</span>
    `;

  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1001;
        background: ${type === "success"
      ? "#28a745"
      : type === "error"
        ? "#dc3545"
        : "#17a2b8"
    };
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        transform: translateX(100%);
        transition: transform 0.3s ease;
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 500;
    `;

  document.body.appendChild(notification);

  setTimeout(() => (notification.style.transform = "translateX(0)"), 100);

  setTimeout(() => {
    notification.style.transform = "translateX(100%)";
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}
