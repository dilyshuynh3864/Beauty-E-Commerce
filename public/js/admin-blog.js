// Admin Blog Management Script
// Handles create, edit, delete operations for blog posts

document.addEventListener('DOMContentLoaded', function() {
  const formContainer = document.getElementById('post-form-container');
  const formOverlay = document.getElementById('post-form-overlay');
  const createPostBtn = document.getElementById('create-post-btn');
  const closeFormBtn = document.getElementById('close-form-btn');
  const cancelFormBtn = document.getElementById('cancel-form-btn');
  const postForm = document.getElementById('post-form');
  const formTitle = document.getElementById('form-title');
  const postIdInput = document.getElementById('post-id');
  const formMessage = document.getElementById('form-message');

  // Open create form
  if (createPostBtn) {
    createPostBtn.addEventListener('click', () => {
      postForm.reset();
      postIdInput.value = '';
      formTitle.textContent = 'Create New Blog Post';
      formMessage.style.display = 'none';
      openForm();
    });
  }

  // Open edit form
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const postId = this.dataset.postId;
      const title = this.dataset.postTitle;
      const category = this.dataset.postCategory;
      const summary = this.dataset.postSummary;
      const image = this.dataset.postImage;
      const bodyBase64 = this.dataset.postBody;
      
      // Decode base64 body
      const body = atob(bodyBase64);

      document.getElementById('post-title').value = title;
      document.getElementById('post-category').value = category;
      document.getElementById('post-summary').value = summary;
      document.getElementById('post-image').value = image;
      document.getElementById('post-body').value = body;
      postIdInput.value = postId;
      formTitle.textContent = 'Edit Blog Post';
      formMessage.style.display = 'none';
      openForm();
    });
  });

  // Delete post
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async function() {
      const postId = this.dataset.postId;
      const postTitle = this.dataset.postTitle;

      if (!confirm(`Are you sure you want to delete "${postTitle}"? This cannot be undone.`)) {
        return;
      }

      try {
        const response = await fetch(`/api/blog-posts/${postId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          alert('Post deleted successfully');
          location.reload();
        } else {
          const data = await response.json();
          alert('Error: ' + (data.error || 'Failed to delete post'));
        }
      } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while deleting the post');
      }
    });
  });

  // Form submission
  if (postForm) {
    postForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const postId = postIdInput.value;
      const formData = {
        title: document.getElementById('post-title').value,
        category: document.getElementById('post-category').value,
        summary: document.getElementById('post-summary').value,
        featuredImage: document.getElementById('post-image').value,
        body: document.getElementById('post-body').value
      };

      try {
        let response;
        if (postId) {
          // Update existing post
          response = await fetch(`/api/blog-posts/${postId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
          });
        } else {
          // Create new post
          response = await fetch('/api/blog-posts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
          });
        }

        const data = await response.json();

        if (response.ok) {
          showMessage(data.message, 'success');
          setTimeout(() => {
            location.reload();
          }, 1500);
        } else {
          showMessage('Error: ' + (data.error || 'Failed to save post'), 'error');
        }
      } catch (error) {
        console.error('Error:', error);
        showMessage('An error occurred while saving the post', 'error');
      }
    });
  }

  function openForm() {
    formContainer.style.display = 'block';
    setTimeout(() => {
      formContainer.classList.add('active');
    }, 10);
  }

  function closeForm() {
    formContainer.classList.remove('active');
    setTimeout(() => {
      formContainer.style.display = 'none';
    }, 300);
  }

  if (closeFormBtn) closeFormBtn.addEventListener('click', closeForm);
  if (cancelFormBtn) cancelFormBtn.addEventListener('click', closeForm);
  if (formOverlay) formOverlay.addEventListener('click', closeForm);

  function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = 'form-message ' + type;
    formMessage.style.display = 'block';
  }
});

