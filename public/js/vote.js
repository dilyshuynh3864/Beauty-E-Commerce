document.addEventListener("DOMContentLoaded", function () {
  // Load existing vote counts on page load
  loadVoteCounts();

  /// Use event delegation for better performance and dynamic content
  document.addEventListener("click", function (e) {
    const button = e.target.closest(".vote-btn, .vote-comment");

    if (
      button &&
      (button.textContent.includes("❤️") ||
        button.textContent.includes("🤍") ||
        button.classList.contains("vote-btn") ||
        button.classList.contains("vote-comment"))
    ) {
      e.preventDefault();
      e.stopPropagation();
      handleVoteClick(button);
    }
  });

  async function handleVoteClick(button) {
    try {
      // Check if user is authenticated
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
      const postId =
        button.getAttribute("data-post-id") ||
        button.closest(".discussion-post")?.getAttribute("data-post-id") ||
        button.closest("[data-post-id]")?.getAttribute("data-post-id");

      const commentId = button.getAttribute("data-comment-id");

      if (!postId) {
        console.error("No post ID found for button:", button);
        button.innerHTML = originalContent;
        button.disabled = false;
        return;
      }

      console.log("Voting on:", {
        postId: postId,
        commentId: commentId,
        type: commentId ? "comment" : "post",
      });

      // Determine if currently voted
      const isVoted = button.classList.contains("voted");
      const action = isVoted ? "unlike" : "like";

      // Send vote to server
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
        // Update button state - NO ANIMATION
        updateVoteButton(button, data.count, data.hasVoted);

        console.log(
          `Vote ${action} successful for ${data.type} ${data.itemId}:`,
          data.count
        );

        // Simple notification without animation
        showNotification(`${data.type} ${action}d successfully!`, "success");
      } else {
        throw new Error(data.error || "Vote failed");
      }
    } catch (error) {
      console.error("Vote error:", error);
      showNotification(`Vote failed: ${error.message}`, "error");

      // Restore original button state
      button.innerHTML = originalContent;
    } finally {
      // Re-enable button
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

  // Updated updateVoteButton function for consistency
  function updateVoteButton(button, count, hasVoted) {
    // Find or create vote count span
    let countSpan = button.querySelector(".vote-count");
    if (!countSpan) {
      countSpan = document.createElement("span");
      countSpan.className = "vote-count";
      button.appendChild(countSpan);
    }

    // Update vote count
    countSpan.textContent = count || 0;

    // Update button state - consistent styling
    if (hasVoted) {
      button.classList.add("voted");
      button.title = "Click to unlike";
    } else {
      button.classList.remove("voted");
      button.title = "Click to like";
    }

    // Update heart emoji - create proper structure
    const heartEmoji = hasVoted ? "❤️" : "🤍";
    button.innerHTML = `${heartEmoji} <span class="vote-count">${
      count || 0
    }</span>`;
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

// Login prompt functions (global scope)
function showVoteLoginPrompt() {
  // Remove existing prompt if any
  const existingPrompt = document.getElementById("voteLoginPromptModal");
  if (existingPrompt) {
    existingPrompt.remove();
  }

  // Create login prompt modal
  const promptHTML = `
    <div class="add-post-modal-overlay" id="voteLoginPromptModal">
      <div class="add-post-modal" style="max-width: 400px;">
        <div class="modal-header">
          <h3>Login Required</h3>
          <button class="modal-close-btn" onclick="closeVoteLoginPrompt()">&times;</button>
        </div>
        
        <div class="modal-body" style="text-align: center; padding: 30px 20px;">
          <div style="font-size: 48px; margin-bottom: 20px;">🔒</div>
          <p style="font-size: 16px; color: #666; margin-bottom: 25px;">
            You need to be logged in to like posts and comments.
          </p>
        </div>
        
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeVoteLoginPrompt()" style="width: 100%;">
            Cancel
          </button>
          <button class="btn-primary" onclick="goToLoginFromVote()" style="width: 100%; margin-top: 10px;">
            Go to Login Page
          </button>
        </div>
      </div>
    </div>
  `;

  // Add modal to page
  document.body.insertAdjacentHTML("beforeend", promptHTML);

  // Close on escape key
  document.addEventListener("keydown", handleVoteLoginPromptEscape);

  // Close on outside click
  document
    .getElementById("voteLoginPromptModal")
    .addEventListener("click", function (e) {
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
