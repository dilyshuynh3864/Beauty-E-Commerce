document.addEventListener("DOMContentLoaded", function () {
  // Load existing vote counts on page load
  loadVoteCounts();

  // Use event delegation for better performance and dynamic content
  document.addEventListener("click", function (e) {
    const button = e.target.closest(".vote-btn, .vote-comment");

    if (button && (button.classList.contains("vote-btn") || button.classList.contains("vote-comment"))) {
      e.preventDefault();
      e.stopPropagation();
      handleVoteClick(button);
    }
  });

  async function handleVoteClick(button) {
    try {
      // Check if user is authenticated - show login prompt if not
      if (!window.isUserAuthenticated || !window.currentUser) {
        showVoteLoginPrompt();
        return;
      }

      // Prevent double clicking
      if (button.disabled) return;

      // Show loading state
      const originalContent = button.innerHTML;
      const countSpan = button.querySelector(".vote-count");
      if (countSpan) {
        countSpan.textContent = "...";
      }
      button.disabled = true;

      // Get post ID and comment ID
      const postId = button.getAttribute("data-post-id") ||
        button.closest(".discussion-post")?.getAttribute("data-post-id") ||
        button.closest("[data-post-id]")?.getAttribute("data-post-id");

      const commentId = button.getAttribute("data-comment-id");

      if (!postId) {
        console.error("No post ID found for button:", button);
        button.innerHTML = originalContent;
        button.disabled = false;
        return;
      }

      // Determine if currently voted
      const isVoted = button.classList.contains("voted");
      const action = isVoted ? "unlike" : "like";

      // Send vote to server - now saves to database
      const response = await fetch("/api/vote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          postId: parseInt(postId),
          commentId: commentId || null,
          action: action,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Update button state with color change and count
        updateVoteButton(button, data.count, data.hasVoted);
        showNotification(`${data.type} ${action}d successfully!`, "success");
      } else {
        throw new Error(data.error || "Vote failed");
      }
    } catch (error) {
      console.error("Vote error:", error);
      showNotification(`Vote failed: ${error.message}`, "error");

      // Restore original content on error
      const countSpan = button.querySelector(".vote-count");
      if (countSpan) {
        const originalCount = button.getAttribute("data-original-count") || "0";
        countSpan.textContent = originalCount;
      }
    } finally {
      button.disabled = false;
    }
  }

  async function loadVoteCounts() {
    try {
      // Get post ID from current page
      const postElements = document.querySelectorAll(
        ".discussion-post[data-post-id]"
      );

      for (const postElement of postElements) {
        const postId = postElement.getAttribute("data-post-id");

        if (postId) {
          console.log("Loading votes for post:", postId);

          const response = await fetch(`/api/post/${postId}/votes`);
          if (!response.ok) {
            console.error("Failed to load votes:", response.status);
            continue;
          }

          const votesData = await response.json();

          // Update post vote button
          const postVoteBtn = postElement.querySelector(
            ".vote-btn[data-post-id]"
          );
          if (postVoteBtn && votesData.post) {
            updateVoteButton(
              postVoteBtn,
              votesData.post.count,
              votesData.post.hasVoted
            );
            // Store original count for error recovery
            postVoteBtn.setAttribute("data-original-count", votesData.post.count);
            console.log("Updated post vote button:", votesData.post);
          }

          // Update comment vote buttons
          Object.keys(votesData.comments || {}).forEach((commentKey) => {
            const commentId = commentKey.replace("comment_", "");
            const commentVoteBtn = document.querySelector(
              `[data-comment-id="${commentId}"]`
            );
            if (
              commentVoteBtn &&
              commentVoteBtn.classList.contains("vote-comment")
            ) {
              const commentData = votesData.comments[commentKey];
              updateVoteButton(
                commentVoteBtn,
                commentData.count,
                commentData.hasVoted
              );
              // Store original count for error recovery
              commentVoteBtn.setAttribute("data-original-count", commentData.count);
              console.log(
                `Updated comment ${commentId} vote button:`,
                commentData
              );
            }
          });
        }
      }
    } catch (error) {
      console.error("Error loading vote counts:", error);
    }
  }

  // Updated updateVoteButton function with proper color styling
  function updateVoteButton(button, count, hasVoted) {
    let countSpan = button.querySelector(".vote-count");
    if (!countSpan) {
      countSpan = document.createElement("span");
      countSpan.className = "vote-count";
      button.appendChild(countSpan);
    }

    // Update vote count
    countSpan.textContent = count || 0;

    // Update button state with color changes
    if (hasVoted) {
      button.classList.add("voted");
      button.style.color = "#ff4757"; // Red color for liked state
      button.title = "Click to unlike";
    } else {
      button.classList.remove("voted");
      button.style.color = "#666"; // Gray color for unliked state
      button.title = "Click to like";
    }

    // Update heart emoji with proper structure
    const heartEmoji = hasVoted ? "❤️" : "🤍";
    button.innerHTML = `${heartEmoji} <span class="vote-count">${count || 0}</span>`;
  }

  // Simple notification function - NO ANIMATIONS
  function showNotification(message, type = "success") {
    // Remove existing notifications
    document
      .querySelectorAll(".vote-notification")
      .forEach((notif) => notif.remove());

    // Create notification element
    const notification = document.createElement("div");
    notification.classList.add("vote-notification", type);
    notification.textContent = message;

    document.body.appendChild(notification);

    // Auto remove after 2 seconds
    setTimeout(() => {
      notification.remove();
    }, 2000);
  }
});

// Enhanced login prompt with better styling
function showVoteLoginPrompt() {
  const existingPrompt = document.getElementById("voteLoginPromptModal");
  if (existingPrompt) {
    existingPrompt.remove();
  }

  const promptHTML = `
    <div class="vote-login-modal-overlay" id="voteLoginPromptModal">
      <div class="vote-login-modal">
        <div class="modal-header">
          <h3>🔒 Login Required</h3>
          <button class="modal-close-btn" onclick="closeVoteLoginPrompt()">&times;</button>
        </div>
        
        <div class="modal-body">
          <div class="login-prompt-content">
            <div class="login-icon">❤️</div>
            <p>You need to be logged in to like posts and comments.</p>
            <p class="login-subtext">Join our community to interact with posts!</p>
          </div>
        </div>
        
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeVoteLoginPrompt()">
            Cancel
          </button>
          <button class="btn-primary" onclick="goToLoginFromVote()">
            Login Now
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", promptHTML);

  document.addEventListener("keydown", handleVoteLoginPromptEscape);
  document.getElementById("voteLoginPromptModal").addEventListener("click", function (e) {
    if (e.target === this) {
      closeVoteLoginPrompt();
    }
  });
}

function closeVoteLoginPrompt() {
  const modal = document.getElementById("voteLoginPromptModal");
  if (modal) {
    modal.remove();
    document.removeEventListener("keydown", handleVoteLoginPromptEscape);
  }
}

function handleVoteLoginPromptEscape(e) {
  if (e.key === "Escape") {
    closeVoteLoginPrompt();
  }
}

function goToLoginFromVote() {
  // Store current URL to redirect back after login
  sessionStorage.setItem("redirectAfterLogin", window.location.pathname);
  window.location.href = "/login";
}
