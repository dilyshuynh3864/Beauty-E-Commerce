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
      // Store the parent comment ID in a global variable
      window.replyingToCommentId = commentId;
      // Update modal title to indicate it's a reply
      const modalTitle = document.querySelector(
        "#commentModal .modal-header h3"
      );
      if (modalTitle) {
        modalTitle.textContent = "Add a Reply";
      }
      // Open the comment modal for reply
      openCommentModal();
    }

    if (e.target.classList.contains("edit-comment")) {
      const commentId = e.target.getAttribute("data-comment-id");
      const commentThread = e.target.closest(".comment-thread");
      console.log("Editing comment:", commentId);
      toggleCommentEditMode(commentThread);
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

  // Create comment HTML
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

// Comment edit functionality
function toggleCommentEditMode(commentThread) {
  const isEditing = commentThread.classList.contains("editing");

  if (!isEditing) {
    enterCommentEditMode(commentThread);
  } else {
    saveCommentEditChanges(commentThread);
  }
}

function enterCommentEditMode(commentThread) {
  console.log("Entering comment edit mode...");

  // Add editing class
  commentThread.classList.add("editing");

  // Get current content
  const commentBody = commentThread.querySelector(".comment-body p");
  const editButton = commentThread.querySelector(".edit-comment");

  // Store original content
  const originalText = commentBody.textContent;
  commentBody.setAttribute("data-original-text", originalText);

  // Replace text with textarea
  const textTextarea = document.createElement("textarea");
  textTextarea.value = originalText.trim();
  textTextarea.className = "edit-comment-input";
  textTextarea.rows = 3;
  commentBody.style.display = "none";
  commentBody.parentNode.insertBefore(textTextarea, commentBody);

  // Change button text and add cancel button
  editButton.textContent = "Save";
  editButton.classList.add("save-comment");

  // Add cancel button
  const cancelButton = document.createElement("button");
  cancelButton.textContent = "Cancel";
  cancelButton.className = "action-btn cancel-btn cancel-comment";
  cancelButton.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    cancelCommentEdit(commentThread);
  });

  editButton.parentNode.insertBefore(cancelButton, editButton.nextSibling);

  // Add delete button
  const deleteButton = document.createElement("button");
  deleteButton.textContent = "Delete";
  deleteButton.className = "action-btn delete-btn-edit delete-comment-btn";
  deleteButton.style.backgroundColor = "#dc3545";
  deleteButton.style.marginLeft = "10px";
  deleteButton.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    deleteCommentFromEdit(commentThread);
  });

  cancelButton.parentNode.insertBefore(deleteButton, cancelButton.nextSibling);

  // Focus on textarea
  textTextarea.focus();
  textTextarea.select();

  console.log("Comment edit mode activated");
}

function saveCommentEditChanges(commentThread) {
  console.log("Saving comment changes...");

  // Get input elements
  const textTextarea = commentThread.querySelector(".edit-comment-input");
  const commentBody = commentThread.querySelector(".comment-body p");
  const editButton = commentThread.querySelector(".edit-comment");
  const cancelButton = commentThread.querySelector(".cancel-comment");

  // Get new value
  const newText = textTextarea.value.trim();

  // Validate input
  if (!newText) {
    showNotification("Comment text cannot be empty", "error");
    return;
  }

  if (newText.length < 3) {
    showNotification("Comment must be at least 3 characters long", "error");
    return;
  }

  // Get comment and post IDs
  const commentId = commentThread.getAttribute("data-comment-id");
  const postElement = document.querySelector(".discussion-post");
  const postId = postElement ? postElement.getAttribute("data-post-id") : null;

  if (!postId || !commentId) {
    showNotification("Error: Could not identify comment", "error");
    return;
  }

  // Save to server
  saveCommentToServer(postId, commentId, newText, commentThread, {
    textTextarea,
    commentBody,
    editButton,
    cancelButton,
  });
}

function cancelCommentEdit(commentThread) {
  console.log("Canceling comment edit...");

  // Get input elements
  const textTextarea = commentThread.querySelector(".edit-comment-input");
  const commentBody = commentThread.querySelector(".comment-body p");
  const editButton = commentThread.querySelector(".edit-comment");
  const cancelButton = commentThread.querySelector(".cancel-comment");
  const deleteButton = commentThread.querySelector(".delete-comment-btn");

  // Show original element
  commentBody.style.display = "block";

  // Remove input element
  if (textTextarea) textTextarea.remove();

  // Reset button
  editButton.textContent = "Edit";
  editButton.classList.remove("save-comment");

  // Remove cancel and delete buttons
  if (cancelButton) cancelButton.remove();
  if (deleteButton) deleteButton.remove();

  // Remove editing class
  commentThread.classList.remove("editing");

  console.log("Comment edit canceled");
}

function saveCommentToServer(postId, commentId, text, commentThread, elements) {
  const { textTextarea, commentBody, editButton, cancelButton } = elements;

  fetch(`/api/posts/${postId}/comments/${commentId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        // Update content
        commentBody.textContent = text;

        // Show original element
        commentBody.style.display = "block";

        // Remove input element
        if (textTextarea) textTextarea.remove();

        // Reset button
        editButton.textContent = "Edit";
        editButton.classList.remove("save-comment");

        // Remove cancel button
        if (cancelButton) cancelButton.remove();

        // Remove editing class
        commentThread.classList.remove("editing");

        // Add visual feedback
        commentThread.classList.add("just-edited");
        setTimeout(() => {
          commentThread.classList.remove("just-edited");
        }, 2000);

        showNotification("Comment updated successfully!", "success");
        console.log("Comment saved successfully");
      } else {
        showNotification(
          data.error || "Failed to update comment. Please try again.",
          "error"
        );
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      showNotification(
        "An error occurred while updating the comment.",
        "error"
      );
    });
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

function deleteCommentFromEdit(commentThread) {
  const commentId = commentThread.getAttribute("data-comment-id");
  const postElement = document.querySelector(".discussion-post");
  const postId = postElement ? postElement.getAttribute("data-post-id") : null;
  const commentText =
    commentThread.querySelector(".comment-body p").textContent;

  if (!postId || !commentId) {
    showNotification("Error: Could not identify comment", "error");
    return;
  }

  const confirmMsg = `Are you sure you want to permanently delete this comment?\n\n"${commentText.substring(
    0,
    100
  )}${commentText.length > 100 ? "..." : ""}"\n\nThis action cannot be undone.`;

  if (confirm(confirmMsg)) {
    // Show deleting state
    commentThread.style.opacity = "0.5";
    commentThread.style.pointerEvents = "none";

    fetch(`/api/posts/${postId}/comments/${commentId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          // Animate removal
          commentThread.style.transition = "all 0.3s ease-out";
          commentThread.style.height = "0";
          commentThread.style.margin = "0";
          commentThread.style.padding = "0";
          commentThread.style.opacity = "0";
          commentThread.style.transform = "translateX(-100%)";

          setTimeout(() => {
            commentThread.remove();
            updateCommentCount();
            showNotification("Comment deleted successfully", "success");
          }, 300);
        } else {
          commentThread.style.opacity = "1";
          commentThread.style.pointerEvents = "auto";
          showNotification(data.error || "Failed to delete comment", "error");
        }
      })
      .catch((error) => {
        console.error("Error deleting comment:", error);
        commentThread.style.opacity = "1";
        commentThread.style.pointerEvents = "auto";
        showNotification(
          "An error occurred while deleting the comment",
          "error"
        );
      });
  }
}
