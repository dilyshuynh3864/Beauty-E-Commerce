// Admin Blog Management Script
// Handles create, edit, delete, restore operations for blog posts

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
  const submitBtn = document.getElementById('submit-btn');
  const statusSelect = document.getElementById('post-status');

  // Image upload elements
  const imageFileInput = document.getElementById('post-image-file');
  const imageUrlInput = document.getElementById('post-image');
  const imagePreview = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');
  const removeImageBtn = document.getElementById('remove-image-btn');
  const uploadTabs = document.querySelectorAll('.upload-tab');
  const tabContents = document.querySelectorAll('.upload-tab-content');

  // Character count elements
  const titleInput = document.getElementById('post-title');
  const summaryInput = document.getElementById('post-summary');
  const bodyInput = document.getElementById('post-body');
  const titleCount = document.getElementById('title-count');
  const summaryCount = document.getElementById('summary-count');
  const bodyCount = document.getElementById('body-count');

  // Image upload tab switching
  uploadTabs.forEach(tab => {
    tab.addEventListener('click', function() {
      const tabName = this.dataset.tab;
      
      // Update active tab
      uploadTabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      
      // Update active content
      tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === `tab-${tabName}`) {
          content.classList.add('active');
        }
      });
      
      // Clear the other input when switching tabs
      if (tabName === 'upload') {
        imageUrlInput.value = '';
      } else {
        imageFileInput.value = '';
        imagePreview.style.display = 'none';
      }
    });
  });

  // Image file preview
  if (imageFileInput) {
    imageFileInput.addEventListener('change', function() {
      const file = this.files[0];
      if (file) {
        // Validate file size (5MB max)
        if (file.size > 5 * 1024 * 1024) {
          showMessage('File size must be less than 5MB', 'error');
          this.value = '';
          return;
        }
        
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
          showMessage('Only JPEG, PNG, GIF, and WebP images are allowed', 'error');
          this.value = '';
          return;
        }
        
        // Show preview
        const reader = new FileReader();
        reader.onload = function(e) {
          previewImg.src = e.target.result;
          imagePreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
        
        // Clear URL input
        imageUrlInput.value = '';
      } else {
        imagePreview.style.display = 'none';
      }
    });
  }

  // Remove image button
  if (removeImageBtn) {
    removeImageBtn.addEventListener('click', function() {
      imageFileInput.value = '';
      imagePreview.style.display = 'none';
    });
  }

  // Character counter function
  function updateCharCount(input, countEl, max) {
    if (input && countEl) {
      const current = input.value.length;
      countEl.textContent = `(${current}/${max})`;
      if (current > max * 0.9) {
        countEl.style.color = '#dc3545';
      } else if (current > max * 0.7) {
        countEl.style.color = '#ffc107';
      } else {
        countEl.style.color = 'inherit';
      }
    }
  }

  // Initialize character counters
  if (titleInput) {
    titleInput.addEventListener('input', () => updateCharCount(titleInput, titleCount, 200));
  }
  if (summaryInput) {
    summaryInput.addEventListener('input', () => updateCharCount(summaryInput, summaryCount, 500));
  }
  if (bodyInput) {
    bodyInput.addEventListener('input', () => updateCharCount(bodyInput, bodyCount, 50000));
  }

  // Update submit button text based on status
  if (statusSelect) {
    statusSelect.addEventListener('change', function() {
      if (submitBtn) {
        if (this.value === 'draft') {
          submitBtn.textContent = 'Save as Draft';
        } else {
          submitBtn.textContent = postIdInput.value ? 'Update Post' : 'Publish Post';
        }
      }
    });
  }

  // Open create form
  if (createPostBtn) {
    createPostBtn.addEventListener('click', () => {
      postForm.reset();
      postIdInput.value = '';
      formTitle.textContent = 'Create New Blog Post';
      formMessage.style.display = 'none';
      if (submitBtn) submitBtn.textContent = 'Publish Post';
      if (statusSelect) statusSelect.value = 'published';
      // Reset character counts
      updateCharCount(titleInput, titleCount, 200);
      updateCharCount(summaryInput, summaryCount, 500);
      updateCharCount(bodyInput, bodyCount, 50000);
      // Reset image upload
      if (imageFileInput) imageFileInput.value = '';
      if (imagePreview) imagePreview.style.display = 'none';
      if (imageUrlInput) imageUrlInput.value = '';
      // Reset to upload tab
      uploadTabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      if (uploadTabs[0]) uploadTabs[0].classList.add('active');
      if (tabContents[0]) tabContents[0].classList.add('active');
      openForm();
    });
  }

  // Open edit form
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const postId = this.dataset.postId;
      const title = this.dataset.postTitle;
      const category = this.dataset.postCategory;
      const summary = this.dataset.postSummary || '';
      const image = this.dataset.postImage || '';
      const body = this.dataset.postBody;
      const status = this.dataset.postStatus || 'published';

      // Decode HTML entities
      const decodeHtml = (html) => {
        const txt = document.createElement('textarea');
        txt.innerHTML = html;
        return txt.value;
      };

      document.getElementById('post-title').value = decodeHtml(title);
      document.getElementById('post-category').value = category;
      document.getElementById('post-summary').value = decodeHtml(summary);
      document.getElementById('post-image').value = decodeHtml(image);
      document.getElementById('post-body').value = decodeHtml(body);
      if (statusSelect) statusSelect.value = status;
      postIdInput.value = postId;
      formTitle.textContent = 'Edit Blog Post';
      formMessage.style.display = 'none';
      if (submitBtn) submitBtn.textContent = status === 'draft' ? 'Save as Draft' : 'Update Post';
      
      // Update character counts
      updateCharCount(titleInput, titleCount, 200);
      updateCharCount(summaryInput, summaryCount, 500);
      updateCharCount(bodyInput, bodyCount, 50000);
      
      openForm();
    });
  });

  // Delete post (soft delete)
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async function() {
      const postId = this.dataset.postId;
      const postTitle = this.dataset.postTitle;

      if (!confirm(`Are you sure you want to delete "${postTitle}"?\n\nThis will move the post to trash. You can restore it later.`)) {
        return;
      }

      try {
        const response = await fetch(`/api/blog-posts/${postId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (response.ok) {
          alert(data.message || 'Post moved to trash');
          location.reload();
        } else {
          alert('Error: ' + (data.error || 'Failed to delete post'));
        }
      } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while deleting the post');
      }
    });
  });

  // Restore deleted post
  document.querySelectorAll('.restore-btn').forEach(btn => {
    btn.addEventListener('click', async function() {
      const postId = this.dataset.postId;
      const postTitle = this.dataset.postTitle;

      if (!confirm(`Restore "${postTitle}"?`)) {
        return;
      }

      try {
        const response = await fetch(`/api/blog-posts/${postId}/restore`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (response.ok) {
          alert(data.message || 'Post restored successfully');
          location.reload();
        } else {
          alert('Error: ' + (data.error || 'Failed to restore post'));
        }
      } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while restoring the post');
      }
    });
  });

  // Permanently delete post
  document.querySelectorAll('.delete-permanent-btn').forEach(btn => {
    btn.addEventListener('click', async function() {
      const postId = this.dataset.postId;
      const postTitle = this.dataset.postTitle;

      if (!confirm(`⚠️ PERMANENTLY DELETE "${postTitle}"?\n\nThis action CANNOT be undone. The post and all its comments will be permanently removed.`)) {
        return;
      }

      // Double confirmation for permanent delete
      if (!confirm('Are you absolutely sure? This is permanent!')) {
        return;
      }

      try {
        const response = await fetch(`/api/blog-posts/${postId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ permanent: true })
        });

        const data = await response.json();

        if (response.ok) {
          alert(data.message || 'Post permanently deleted');
          location.reload();
        } else {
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
      const title = document.getElementById('post-title').value.trim();
      const category = document.getElementById('post-category').value;
      const summary = document.getElementById('post-summary').value.trim();
      const featuredImage = document.getElementById('post-image').value.trim();
      const featuredImageFile = imageFileInput ? imageFileInput.files[0] : null;
      const body = document.getElementById('post-body').value.trim();
      const status = statusSelect ? statusSelect.value : 'published';

      // Client-side validation
      if (!title) {
        showMessage('Title is required', 'error');
        return;
      }
      if (title.length > 200) {
        showMessage('Title must be 200 characters or less', 'error');
        return;
      }
      if (!category) {
        showMessage('Please select a category', 'error');
        return;
      }
      if (!body) {
        showMessage('Post content is required', 'error');
        return;
      }
      if (body.length > 50000) {
        showMessage('Post content must be 50,000 characters or less', 'error');
        return;
      }
      if (summary && summary.length > 500) {
        showMessage('Summary must be 500 characters or less', 'error');
        return;
      }

      // Validate image URL if provided (and no file is uploaded)
      if (featuredImage && !featuredImageFile) {
        try {
          const url = new URL(featuredImage);
          if (!['http:', 'https:'].includes(url.protocol)) {
            showMessage('Image URL must use http or https', 'error');
            return;
          }
        } catch {
          showMessage('Please enter a valid image URL', 'error');
          return;
        }
      }

      // Use FormData to support file uploads
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('summary', summary);
      formData.append('body', body);
      formData.append('status', status);
      
      // Add image - either file or URL
      if (featuredImageFile) {
        formData.append('featuredImageFile', featuredImageFile);
      } else if (featuredImage) {
        formData.append('featuredImage', featuredImage);
      }

      // Disable submit button
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';
      }

      try {
        let response;
        if (postId) {
          // Update existing post
          response = await fetch(`/api/blog-posts/${postId}`, {
            method: 'PUT',
            body: formData
          });
        } else {
          // Create new post
          response = await fetch('/api/blog-posts', {
            method: 'POST',
            body: formData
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
          // Re-enable submit button
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = status === 'draft' ? 'Save as Draft' : (postId ? 'Update Post' : 'Publish Post');
          }
        }
      } catch (error) {
        console.error('Error:', error);
        showMessage('An error occurred while saving the post', 'error');
        // Re-enable submit button
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = status === 'draft' ? 'Save as Draft' : (postId ? 'Update Post' : 'Publish Post');
        }
      }
    });
  }

  function openForm() {
    formContainer.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  }

  function closeForm() {
    formContainer.classList.remove('active');
    document.body.style.overflow = ''; // Restore scrolling
  }

  if (closeFormBtn) closeFormBtn.addEventListener('click', closeForm);
  if (cancelFormBtn) cancelFormBtn.addEventListener('click', closeForm);
  if (formOverlay) formOverlay.addEventListener('click', closeForm);

  // Close form with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && formContainer.classList.contains('active')) {
      closeForm();
    }
  });

  function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = 'form-message ' + type;
    formMessage.style.display = 'block';
    
    // Scroll to message
    formMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

