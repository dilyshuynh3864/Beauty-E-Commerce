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
    commentForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const commentText = document.getElementById("commentText").value.trim();

      if (commentText) {
        // Here you would normally send the comment to the server
        console.log("New comment:", commentText);
        showNotification("Comment feature coming soon!", "info");
        closeCommentModal();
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
      const commentId = e.target.getAttribute("data-comment-id");
      console.log("Replying to comment:", commentId);
      showNotification("Reply feature coming soon!", "info");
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
