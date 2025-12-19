document.addEventListener("DOMContentLoaded", function () {
  initializeAddPost();
});

function initializeAddPostFunctionality() {
  // Add event listeners to all add buttons
  const addButtons = document.querySelectorAll(".add-btn");

  addButtons.forEach((button) => {
    button.addEventListener("click", function (e) {
      e.preventDefault();
      checkAuthAndOpenModal();
    });
  });
}

function checkAuthAndOpenModal() {
  // Check if user is authenticated
  if (!window.isUserAuthenticated || !window.currentUser) {
    // User is not logged in - show login prompt
    showLoginPrompt();
    return;
  }

  // User is authenticated - open the modal
  openAddPostModal();
}

function showLoginPrompt() {
  // Create login prompt modal
  const promptHTML = `
    <div class="add-post-modal-overlay" id="loginPromptModal">
      <div class="add-post-modal" style="max-width: 400px;">
        <div class="modal-header">
          <h3>Login Required</h3>
          <button class="modal-close-btn" onclick="closeLoginPrompt()">&times;</button>
        </div>
        
        <div class="modal-body" style="text-align: center; padding: 30px 20px;">
          <div style="font-size: 48px; margin-bottom: 20px;">🔒</div>
          <p style="font-size: 16px; color: #666; margin-bottom: 25px;">
            You need to be logged in to create a discussion post.
          </p>
        </div>
        
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeLoginPrompt()" style="width: 100%;">
            Cancel
          </button>
          <button class="btn-primary" onclick="goToLogin()" style="width: 100%; margin-top: 10px;">
            Go to Login Page
          </button>
        </div>
      </div>
    </div>
  `;

  // Add modal to page
  document.body.insertAdjacentHTML("beforeend", promptHTML);

  // Close on escape key
  document.addEventListener("keydown", handleLoginPromptEscape);

  // Close on outside click
  document
    .getElementById("loginPromptModal")
    .addEventListener("click", function (e) {
      if (e.target === this) {
        closeLoginPrompt();
      }
    });
}

function closeLoginPrompt() {
  const modal = document.getElementById("loginPromptModal");
  if (modal) {
    modal.remove();
    document.removeEventListener("keydown", handleLoginPromptEscape);
  }
}

function handleLoginPromptEscape(e) {
  if (e.key === "Escape") {
    closeLoginPrompt();
  }
}

function goToLogin() {
  // Store current URL to redirect back after login
  sessionStorage.setItem("redirectAfterLogin", window.location.pathname);
  window.location.href = "/login";
}

function openAddPostModal() {
  console.log("Opening add post modal...");

  // Create modal HTML
  const modalHTML = `
        <div class="add-post-modal-overlay" id="addPostModal">
            <div class="add-post-modal">
                <div class="modal-header">
                    <h3>Create New Discussion Post</h3>
                    <button class="modal-close-btn" onclick="closeAddPostModal()">&times;</button>
                </div>
                
                <div class="modal-body">
                    <div class="form-group">
                        <label for="newPostTitle">Post Title *</label>
                        <input type="text" 
                               id="newPostTitle" 
                               class="form-input" 
                               placeholder="What would you like to discuss?"
                               maxlength="100">
                        <span class="char-count" id="titleCharCount">0/100</span>
                    </div>
                    
                    <div class="form-group">
                        <label for="newPostText">Post Content *</label>
                        <textarea id="newPostText" 
                                  class="form-textarea" 
                                  placeholder="Share your thoughts, questions, or experiences..."
                                  rows="6"
                                  maxlength="1000"></textarea>
                        <span class="char-count" id="textCharCount">0/1000</span>
                    </div>
                    
                    <div class="form-group">
                        <label for="postCategory">Category</label>
                        <select id="postCategory" class="form-select">
                            <option value="general">General Discussion</option>
                            <option value="skincare">Skincare</option>
                            <option value="makeup">Makeup</option>
                            <option value="haircare">Hair Care</option>
                            <option value="bodycare">Body Care</option>
                        </select>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-secondary" onclick="closeAddPostModal()">
                        Cancel
                    </button>
                    <button class="btn-primary" id="createPostBtn" onclick="createNewPost()">
                        Create Post
                    </button>
                </div>
            </div>
        </div>
    `;

  // Add modal to page
  document.body.insertAdjacentHTML("beforeend", modalHTML);

  // Initialize modal functionality
  initializeModalEvents();

  // Focus on title input
  setTimeout(() => {
    document.getElementById("newPostTitle").focus();
  }, 100);
}

function initializeModalEvents() {
  const titleInput = document.getElementById("newPostTitle");
  const textInput = document.getElementById("newPostText");
  const titleCounter = document.getElementById("titleCharCount");
  const textCounter = document.getElementById("textCharCount");

  // Character counting
  titleInput.addEventListener("input", function () {
    const count = this.value.length;
    titleCounter.textContent = `${count}/100`;
    titleCounter.style.color = count > 90 ? "#dc3545" : "#666";
  });

  textInput.addEventListener("input", function () {
    const count = this.value.length;
    textCounter.textContent = `${count}/1000`;
    textCounter.style.color = count > 950 ? "#dc3545" : "#666";
  });

  // Enter key handling
  titleInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      textInput.focus();
    }
  });

  // Escape key to close
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeAddPostModal();
    }
  });

  // Click outside to close
  document
    .getElementById("addPostModal")
    .addEventListener("click", function (e) {
      if (e.target === this) {
        closeAddPostModal();
      }
    });
}

function createNewPost() {
  console.log("Creating new post...");

  // Get form values
  const title = document.getElementById("newPostTitle").value.trim();
  const text = document.getElementById("newPostText").value.trim();
  const category = document.getElementById("postCategory").value;

  // Validate inputs
  if (!title) {
    showValidationError("Please enter a post title.");
    document.getElementById("newPostTitle").focus();
    return;
  }

  if (!text) {
    showValidationError("Please enter post content.");
    document.getElementById("newPostText").focus();
    return;
  }

  if (title.length < 5) {
    showValidationError("Post title must be at least 5 characters long.");
    document.getElementById("newPostTitle").focus();
    return;
  }

  if (text.length < 10) {
    showValidationError("Post content must be at least 10 characters long.");
    document.getElementById("newPostText").focus();
    return;
  }

  // Disable create button during submission
  const createBtn = document.getElementById("createPostBtn");
  createBtn.disabled = true;
  createBtn.textContent = "Creating...";

  // Create post data
  const postData = {
    title: title,
    text: text,
    category: category,
    timestamp: new Date().toISOString(),
  };

  // Save to server
  savePostToServer(postData)
    .then((response) => {
      console.log("Post created successfully:", response);
      closeAddPostModal();
      showSuccessNotification("Post created successfully!");

      // Reload the page after a short delay to show the new post
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    })
    .catch((error) => {
      console.error("Error creating post:", error);
      showErrorNotification(
        error.message || "Failed to create post. Please try again."
      );
      createBtn.disabled = false;
      createBtn.textContent = "Create Post";
    });
}

function addPostToPage(postData) {
  console.log("Adding post to page:", postData);

  // Use the real post ID from server
  const postId = postData.postId || postData.serverData?.postId;

  if (!postId) {
    console.error("No valid post ID received from server");
    return;
  }

  // Get current user info from window.currentUser
  const currentUsername = window.currentUser
    ? window.currentUser.username
    : "@CurrentUser";
  const currentAvatar = window.currentUser?.avatar || getRandomAvatar();
  const timeAgo = "Just now";

  // Create post HTML
  const postHTML = `
        <div class="discussion-post new-post" data-post-id="${postId}">
            <div class="post-meta">
                <span class="user-info">
                    <img src="/images/user-icon.png" alt="User Icon" class="user-icon" />
                    <span class="username">${currentUser}</span> • ${timeAgo}
                </span>
                <div class="discussion-actions">
                    <button class="action-btn edit-btn">Edit</button>
                    <button class="action-btn add-btn">Add</button>
                    <button class="action-btn delete-btn">Delete</button>
                </div>
            </div>

            <h2 class="post-title">${escapeHtml(postData.title)}</h2>
            <div>
                <p class="post-text">${escapeHtml(postData.text)}</p>
            </div>
            
            <div class="post-meta-tags">
                <span class="post-category ${
                  postData.category
                }">${formatCategory(postData.category)}</span>
            </div>

            <div class="post-actions">
                <button class="vote-btn">❤️</button>
                <button class="comment-btn">💬 Reply</button>
            </div>
        </div>
    `;

  // Add to top of discussion section
  const discussionSection = document.querySelector(".discussion-post-section");
  discussionSection.insertAdjacentHTML("afterbegin", postHTML);

  // Re-initialize event listeners for new post
  initializeAddPostFunctionality();

  // Add edit functionality if it exists
  if (typeof initializeEditFunctionality === "function") {
    initializeEditFunctionality();
  }

  // Scroll to new post
  const newPost = document.querySelector(".discussion-post.new-post");
  newPost.scrollIntoView({ behavior: "smooth", block: "center" });

  // Remove new-post class after animation
  setTimeout(() => {
    newPost.classList.remove("new-post");
  }, 3000);
}

function removeLastAddedPost() {
  const lastPost = document.querySelector(".discussion-post.new-post");
  if (lastPost) {
    lastPost.remove();
  }
}

function closeAddPostModal() {
  const modal = document.getElementById("addPostModal");
  if (modal) {
    modal.classList.add("closing");
    setTimeout(() => {
      modal.remove();
    }, 300);
  }
}

// Helper functions
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatCategory(category) {
  const categories = {
    general: "General",
    skincare: "Skincare",
    makeup: "Makeup",
    haircare: "Hair Care",
    bodycare: "Body Care",
  };
  return categories[category] || category;
}

function formatPostType(type) {
  const types = {
    question: "Question",
    review: "Review",
    tips: "Tips & Tricks",
    discussion: "Discussion",
  };
  return types[type] || type;
}

function showValidationError(message) {
  // Remove existing error
  const existingError = document.querySelector(".validation-error");
  if (existingError) {
    existingError.remove();
  }

  // Create error message
  const errorDiv = document.createElement("div");
  errorDiv.className = "validation-error";
  errorDiv.textContent = message;

  // Add to modal body
  const modalBody = document.querySelector(".modal-body");
  modalBody.insertBefore(errorDiv, modalBody.firstChild);

  // Remove after 5 seconds
  setTimeout(() => {
    errorDiv.remove();
  }, 5000);
}

function showSuccessNotification(message) {
  createNotification(message, "success");
}

function showErrorNotification(message) {
  createNotification(message, "error");
}

function createNotification(message, type) {
  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add("show");
  }, 100);

  setTimeout(() => {
    notification.classList.remove("show");
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

async function savePostToServer(postData) {
  console.log("Saving post to server:", postData);

  try {
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: postData.title,
        body: postData.text,
        category: postData.category,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error || `HTTP error! status: ${response.status}`
      );
    }

    const result = await response.json();
    console.log("✅ Post created successfully:", result);
    return result;
  } catch (error) {
    console.error("❌ Error saving post:", error);
    throw error;
  }

  // Old simulated API call:
  /*
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (Math.random() > 0.1) {
                resolve({ success: true, postId: "server_" + Date.now() });
            } else {
                reject(new Error("Server error"));
            }
        }, 1000);
    });
        
        return await response.json();
    } catch (error) {
        console.error('Server save error:', error);
        throw error;
    }
    */
}

// Make functions globally available
window.closeAddPostModal = closeAddPostModal;
window.createNewPost = createNewPost;

// Fallback toggleContent function if forum.js hasn't loaded
if (!window.toggleContent) {
  window.toggleContent = function (button, postId) {
    // Stop event propagation to prevent post redirect
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const excerpt = post.querySelector(".post-text");
    const fullContent = post.querySelector(".post-text-full");

    if (fullContent && fullContent.style.display === "none") {
      // Expand
      if (excerpt) excerpt.style.display = "none";
      fullContent.style.display = "block";
      button.textContent = "Show less";
    } else if (fullContent) {
      // Collapse
      if (excerpt) excerpt.style.display = "block";
      fullContent.style.display = "none";
      button.textContent = "Read more...";
    }
  };
}

// Initialize Add Post functionality
function initializeAddPost() {
  console.log("🚀 Initializing Add Post functionality...");

  // Listen for the new Add New Post button in sidebar
  const addNewPostBtn = document.getElementById("addNewPostBtn");

  if (addNewPostBtn) {
    addNewPostBtn.addEventListener("click", function (e) {
      e.preventDefault();
      checkAuthAndOpenModal();
    });
    console.log("✅ Add New Post button (sidebar) initialized");
  }

  // Keep support for old add buttons in posts (for backwards compatibility)
  document.addEventListener("click", function (event) {
    if (event.target.classList.contains("add-btn")) {
      event.preventDefault();
      checkAuthAndOpenModal();
    }
  });

  console.log("✅ Add Post initialization complete");
}

function getRandomAvatar() {
  const avatars = [
    "/images/avatar1.png",
    "/images/avatar2.png",
    "/images/avatar3.png",
    "/images/avatar4.png",
    "/images/avatar5.png",
  ];
  return avatars[Math.floor(Math.random() * avatars.length)];
}
