document.addEventListener("DOMContentLoaded", function () {
  initializeEditFunctionality();
});

function initializeEditFunctionality() {
  // Add event listeners to all edit buttons
  const editButtons = document.querySelectorAll(".edit-btn");

  editButtons.forEach((button) => {
    button.addEventListener("click", function (e) {
      e.preventDefault();
      const discussionPost = this.closest(".discussion-post");
      toggleEditMode(discussionPost);
    });
  });
}

function toggleEditMode(postElement) {
  const isEditing = postElement.classList.contains("editing");

  if (!isEditing) {
    // Enter edit mode
    enterEditMode(postElement);
  } else {
    // Exit edit mode (save changes)
    saveEditChanges(postElement);
  }
}

function enterEditMode(postElement) {
  console.log("Entering edit mode...");

  // Add editing class
  postElement.classList.add("editing");

  // Get current content
  const titleElement = postElement.querySelector(".post-title");
  const textElement = postElement.querySelector(".post-text");
  const editButton = postElement.querySelector(".edit-btn");

  // Store original content
  const originalTitle = titleElement.textContent;
  const originalText = textElement.textContent;

  // Store original content as data attributes
  titleElement.setAttribute("data-original-title", originalTitle);
  textElement.setAttribute("data-original-text", originalText);

  // Replace title with input
  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.value = originalTitle.trim();
  titleInput.className = "edit-title-input";
  titleElement.style.display = "none";
  titleElement.parentNode.insertBefore(titleInput, titleElement);

  // Replace text with textarea
  const textTextarea = document.createElement("textarea");
  textTextarea.value = originalText.trim();
  textTextarea.className = "edit-text-input";
  textTextarea.rows = 4;
  textElement.style.display = "none";
  textElement.parentNode.insertBefore(textTextarea, textElement);

  // Change button text and add cancel button
  editButton.textContent = "Save";
  editButton.classList.add("save-btn");

  // Add cancel button
  const cancelButton = document.createElement("button");
  cancelButton.textContent = "Cancel";
  cancelButton.className = "action-btn cancel-btn";
  cancelButton.addEventListener("click", function (e) {
    e.preventDefault();
    cancelEdit(postElement);
  });

  editButton.parentNode.insertBefore(cancelButton, editButton.nextSibling);

  // Add delete button
  const deleteButton = document.createElement("button");
  deleteButton.textContent = "Delete";
  deleteButton.className = "action-btn delete-btn-edit";
  deleteButton.style.backgroundColor = "#dc3545";
  deleteButton.style.marginLeft = "10px";
  deleteButton.addEventListener("click", function (e) {
    e.preventDefault();
    deletePostFromEdit(postElement);
  });

  cancelButton.parentNode.insertBefore(deleteButton, cancelButton.nextSibling);

  // Focus on title input
  titleInput.focus();
  titleInput.select();

  console.log("Edit mode activated");
}

function saveEditChanges(postElement) {
  console.log("Saving changes...");

  // Get input elements
  const titleInput = postElement.querySelector(".edit-title-input");
  const textTextarea = postElement.querySelector(".edit-text-input");
  const titleElement = postElement.querySelector(".post-title");
  const textElement = postElement.querySelector(".post-text");
  const editButton = postElement.querySelector(".edit-btn");
  const cancelButton = postElement.querySelector(".cancel-btn");

  // Get new values
  const newTitle = titleInput.value.trim();
  const newText = textTextarea.value.trim();

  // Validate inputs
  if (!newTitle || !newText) {
    alert("Please fill in both title and text fields.");
    return;
  }

  // Update content
  titleElement.textContent = newTitle;
  textElement.textContent = newText;

  // Show original elements
  titleElement.style.display = "block";
  textElement.style.display = "block";

  // Remove input elements
  titleInput.remove();
  textTextarea.remove();

  // Reset button
  editButton.textContent = "Edit";
  editButton.classList.remove("save-btn");

  // Remove cancel button
  if (cancelButton) {
    cancelButton.remove();
  }

  // Remove editing class
  postElement.classList.remove("editing");

  // Add visual feedback
  postElement.classList.add("just-edited");
  setTimeout(() => {
    postElement.classList.remove("just-edited");
  }, 2000);

  // Here you would typically send the updated data to the server
  saveToServer(postElement, newTitle, newText);

  console.log("Changes saved successfully");
}

function cancelEdit(postElement) {
  console.log("Canceling edit...");

  // Get input elements
  const titleInput = postElement.querySelector(".edit-title-input");
  const textTextarea = postElement.querySelector(".edit-text-input");
  const titleElement = postElement.querySelector(".post-title");
  const textElement = postElement.querySelector(".post-text");
  const editButton = postElement.querySelector(".edit-btn");
  const cancelButton = postElement.querySelector(".cancel-btn");
  const deleteButton = postElement.querySelector(".delete-btn-edit");

  // Show original elements
  titleElement.style.display = "block";
  textElement.style.display = "block";

  // Remove input elements
  titleInput.remove();
  textTextarea.remove();

  // Reset button
  editButton.textContent = "Edit";
  editButton.classList.remove("save-btn");

  // Remove cancel and delete buttons
  if (cancelButton) {
    cancelButton.remove();
  }
  if (deleteButton) {
    deleteButton.remove();
  }

  // Remove editing class
  postElement.classList.remove("editing");

  console.log("Edit canceled");
}

function saveToServer(postElement, title, text) {
  // Get post identifier (you might need to add data attributes to posts)
  const postId = postElement.getAttribute("data-post-id") || "unknown";
  const username = postElement.querySelector(".username").textContent;

  console.log("Saving to server:", { postId, title, text, username });

  // Example AJAX call (you'll need to implement the server endpoint)
  /*
    fetch('/api/posts/update', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            postId: postId,
            title: title,
            text: text
        })
    })
    .then(response => response.json())
    .then(data => {
        console.log('Server response:', data);
        if (data.success) {
            showSuccessMessage('Post updated successfully!');
        } else {
            showErrorMessage('Failed to update post. Please try again.');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showErrorMessage('An error occurred while updating the post.');
    });
    */
}

function showSuccessMessage(message) {
  // Create and show success notification
  const notification = document.createElement("div");
  notification.className = "notification success";
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}

function showErrorMessage(message) {
  // Create and show error notification
  const notification = document.createElement("div");
  notification.className = "notification error";
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}

function deletePostFromEdit(postElement) {
  const postId = postElement.getAttribute("data-post-id");
  const postTitle = postElement.querySelector(".post-title").textContent;

  if (
    confirm(
      `Are you sure you want to permanently delete this post?\n\n"${postTitle}"\n\nThis action cannot be undone.`
    )
  ) {
    // Use existing delete functionality from delete-post.js if available
    if (typeof confirmDeletePost === "function") {
      // Cancel edit mode first
      cancelEdit(postElement);
      // Call the delete function
      confirmDeletePost(postId);
    } else {
      // Fallback: direct API call
      deletePostDirectly(postId, postElement);
    }
  }
}

function deletePostDirectly(postId, postElement) {
  fetch(`/api/posts/${postId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        postElement.style.transition = "all 0.3s ease-out";
        postElement.style.opacity = "0";
        postElement.style.transform = "translateX(-100%)";

        setTimeout(() => {
          postElement.remove();
          showSuccessMessage("Post deleted successfully");

          // Check if on single post page and redirect
          if (window.location.pathname.includes("/discussion-page/")) {
            setTimeout(() => {
              window.location.href = "/forum";
            }, 1000);
          }
        }, 300);
      } else {
        showErrorMessage(data.error || "Failed to delete post");
      }
    })
    .catch((error) => {
      console.error("Error deleting post:", error);
      showErrorMessage("An error occurred while deleting the post");
    });
}
