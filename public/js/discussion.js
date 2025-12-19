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
}

// Login prompt modal functions
function openLoginPromptModal() {
  document.getElementById("loginPromptModal").style.display = "flex";
}

function closeLoginPromptModal() {
  document.getElementById("loginPromptModal").style.display = "none";
}

function goToLogin() {
  window.location.href = "/login";
}

// Add comment functionality
document.addEventListener("DOMContentLoaded", function () {
  const addCommentBtn = document.getElementById("addCommentBtn");
  const addFirstCommentBtn = document.getElementById("addFirstCommentBtn");
  const commentForm = document.getElementById("commentForm");
  const closeBtn = document.querySelector(".close-comment-modal");
  const closeLoginPromptBtn = document.querySelector(
    ".close-login-prompt-modal"
  );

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
          // Send comment to server
          const response = await fetch(`/api/posts/${postId}/comments`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ commentText: commentText }),
          });

          const data = await response.json();

          if (response.ok && data.success) {
            // Add the comment to the page
            addCommentToPage(data.comment);

            // Update comment count
            updateCommentCount();

            showNotification("Comment posted successfully!", "success");
            closeCommentModal();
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
  document
    .getElementById("commentModal")
    .addEventListener("click", function (e) {
      if (e.target === this) {
        closeCommentModal();
      }
    });

  document
    .getElementById("loginPromptModal")
    .addEventListener("click", function (e) {
      if (e.target === this) {
        closeLoginPromptModal();
      }
    });

  // Reply functionality for comments
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("reply-comment")) {
      // Check if user is authenticated
      if (!window.isUserAuthenticated) {
        openLoginPromptModal();
        return;
      }

      const commentId = e.target.getAttribute("data-comment-id");
      console.log("Replying to comment:", commentId);
      // Open the comment modal for reply
      openCommentModal();
    }

    if (e.target.classList.contains("edit-comment")) {
      const commentId = e.target.getAttribute("data-comment-id");
      console.log("Editing comment:", commentId);
      showNotification("Edit comment feature coming soon!", "info");
    }

    if (e.target.classList.contains("delete-comment")) {
      const commentId = e.target.getAttribute("data-comment-id");
      if (confirm("Are you sure you want to delete this comment?")) {
        console.log("Deleting comment:", commentId);
        showNotification("Delete comment feature coming soon!", "info");
      }
    }
  });
});

// Function to add a comment to the page dynamically
function addCommentToPage(commentData) {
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

  // Create comment HTML
  const commentHTML = `
    <div class="comment-thread" data-comment-id="${commentData.comment_id}">
      <div class="comment-header">
        <img
          src="${commentData.user.avatar}"
          alt="${commentData.user.username} Avatar"
          class="comment-avatar"
        />
        <span class="comment-username">${commentData.user.username}</span>
        <span class="comment-time">${timeAgo}</span>
        <span class="comment-date">• ${formattedDate}</span>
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
        <button
          class="share-btn edit-comment"
          data-comment-id="${commentData.comment_id}"
        >
          ✏️ Edit
        </button>
      </div>
    </div>
  `;

  // Insert the new comment at the end of comments section (before any footer/pagination)
  const commentsHeader = commentsSection.querySelector(".comments-header");
  if (commentsHeader) {
    commentsHeader.insertAdjacentHTML("afterend", commentHTML);
  } else {
    commentsSection.insertAdjacentHTML("beforeend", commentHTML);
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
        <span class="notification-icon">${
          type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️"
        }</span>
        <span class="notification-text">${message}</span>
    `;

  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1001;
        background: ${
          type === "success"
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
