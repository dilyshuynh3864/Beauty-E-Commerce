document.addEventListener('DOMContentLoaded', function () {
  initializeFilter();
  initializeUserFilter();
});

function initializeFilter() {
  const filterToggle = document.getElementById('filterToggle');
  const filterDropdown = document.getElementById('filterDropdown');

  if (!filterDropdown) {
    console.log('Filter elements not found');
    return;
  }

  // Make filter always visible (static)
  filterDropdown.classList.add('static-filter', 'active');

  // Remove/hide toggle button if it exists
  if (filterToggle) {
    filterToggle.style.display = 'none';
  }

  // Apply filters on input change (real-time filtering)
  const filterInputs = filterDropdown.querySelectorAll('input[type="radio"], input[type="checkbox"]');
  filterInputs.forEach(input => {
    input.addEventListener('change', function () {
      const filters = collectFilterData();
      console.log('Auto-applying filters:', filters);
      applyDiscussionFilters(filters);
    });
  });
}

// Initialize user filter functionality
function initializeUserFilter() {
  const usernameSearchInput = document.getElementById('usernameSearchInput');
  const userSearchBtn = document.getElementById('userSearchBtn');
  const userSearchClear = document.getElementById('userSearchClear');
  const clearUserFilter = document.getElementById('clearUserFilter');
  const userSearchResults = document.getElementById('userSearchResults');
  const selectedUsername = document.getElementById('selectedUsername');

  if (!usernameSearchInput) return;

  // Search button click
  if (userSearchBtn) {
    userSearchBtn.addEventListener('click', function () {
      const username = usernameSearchInput.value.trim();
      if (username) {
        applyUserFilter(username);
      }
    });
  }

  // Enter key in search input
  usernameSearchInput.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const username = this.value.trim();
      if (username) {
        applyUserFilter(username);
      }
    }
  });

  // Show/hide clear button based on input
  usernameSearchInput.addEventListener('input', function () {
    if (userSearchClear) {
      if (this.value) {
        userSearchClear.classList.add('visible');
      } else {
        userSearchClear.classList.remove('visible');
      }
    }
  });

  // Clear search input
  if (userSearchClear) {
    userSearchClear.addEventListener('click', function () {
      usernameSearchInput.value = '';
      this.classList.remove('visible');
      usernameSearchInput.focus();
    });
  }

  // Clear user filter
  if (clearUserFilter) {
    clearUserFilter.addEventListener('click', function () {
      clearUserFilterSelection();
    });
  }

  // Radio button changes - "All Users" and "My Posts"
  const userFilterRadios = document.querySelectorAll('input[name="userFilter"]');
  userFilterRadios.forEach(radio => {
    radio.addEventListener('change', function () {
      if (this.value === 'all') {
        // Show all users' posts
        showAllUserPosts();
      } else if (this.value === 'me') {
        // Show only logged-in user's posts
        const currentUser = this.getAttribute('data-username');
        if (currentUser) {
          applyUserFilter(currentUser, true);
        } else {
          alert('Please log in to view your posts');
          document.querySelector('input[name="userFilter"][value="all"]').checked = true;
        }
      }
    });
  });
}

// Show all users' posts
function showAllUserPosts() {
  const userSearchResults = document.getElementById('userSearchResults');
  const usernameSearchInput = document.getElementById('usernameSearchInput');
  const userSearchClear = document.getElementById('userSearchClear');

  // Reset UI
  if (userSearchResults) {
    userSearchResults.style.display = 'none';
  }
  if (usernameSearchInput) {
    usernameSearchInput.value = '';
  }
  if (userSearchClear) {
    userSearchClear.classList.remove('visible');
  }

  // Show all posts
  const posts = document.querySelectorAll('.discussion-post');
  posts.forEach(post => {
    post.style.display = 'block';
    post.style.opacity = '1';
    post.classList.remove('filtered-out');
  });

  console.log('🔍 Showing all users\' posts');

  // Re-apply other filters (category, date, etc.)
  const filters = collectFilterData();
  applyDiscussionFilters(filters);
}

// Apply user filter to posts
function applyUserFilter(username, isCurrentUser = false) {
  const userSearchResults = document.getElementById('userSearchResults');
  const selectedUsername = document.getElementById('selectedUsername');
  const usernameSearchInput = document.getElementById('usernameSearchInput');
  const userSearchClear = document.getElementById('userSearchClear');

  // Normalize username (remove @ if present)
  const normalizedUsername = username.toLowerCase().replace('@', '').trim();

  // Update UI
  if (selectedUsername) {
    selectedUsername.textContent = isCurrentUser ? `${username} (You)` : `@${username}`;
  }
  if (userSearchResults) {
    userSearchResults.style.display = 'flex';
  }
  if (!isCurrentUser && usernameSearchInput) {
    usernameSearchInput.value = username;
    if (userSearchClear) {
      userSearchClear.classList.add('visible');
    }
  }

  // Filter posts by matching username
  const posts = document.querySelectorAll('.discussion-post');
  let matchCount = 0;

  posts.forEach(post => {
    // Get username from post (it's displayed as @username)
    const usernameElement = post.querySelector('.username');
    if (!usernameElement) {
      post.style.display = 'none';
      post.style.opacity = '0.3';
      post.classList.add('filtered-out');
      return;
    }

    const postUsername = usernameElement.textContent.toLowerCase().replace('@', '').trim();
    const matches = postUsername === normalizedUsername;

    if (matches) {
      post.style.display = 'block';
      post.style.opacity = '1';
      post.classList.remove('filtered-out');
      matchCount++;
    } else {
      post.style.display = 'none';
      post.style.opacity = '0.3';
      post.classList.add('filtered-out');
    }
  });

  console.log(`🔍 User filter applied for: ${username}, found ${matchCount} posts`);

  // Show message if no posts found
  if (matchCount === 0) {
    showNoResultsMessage(`No posts found for user: @${username}`);
  } else {
    hideNoResultsMessage();
  }

  // Update results counter
  updateResultsCounter(matchCount);

  // Add active animation to search container
  const userSearchContainer = document.querySelector('.user-search-container');
  if (userSearchContainer) {
    userSearchContainer.classList.add('active');
    setTimeout(() => userSearchContainer.classList.remove('active'), 500);
  }

  // Uncheck "All Users" radio if a specific user is selected
  const allUsersRadio = document.querySelector('input[name="userFilter"][value="all"]');
  if (allUsersRadio && !isCurrentUser) {
    allUsersRadio.checked = false;
  }
}

// Clear user filter
function clearUserFilterSelection() {
  const userSearchResults = document.getElementById('userSearchResults');
  const usernameSearchInput = document.getElementById('usernameSearchInput');
  const userSearchClear = document.getElementById('userSearchClear');
  const allUsersRadio = document.querySelector('input[name="userFilter"][value="all"]');

  // Reset UI
  if (userSearchResults) {
    userSearchResults.style.display = 'none';
  }
  if (usernameSearchInput) {
    usernameSearchInput.value = '';
  }
  if (userSearchClear) {
    userSearchClear.classList.remove('visible');
  }
  if (allUsersRadio) {
    allUsersRadio.checked = true;
  }

  // Show all posts
  showAllUserPosts();

  console.log('🔍 User filter cleared');
}

// Show no results message
function showNoResultsMessage(message) {
  let noResultsDiv = document.querySelector('.no-user-results');

  if (!noResultsDiv) {
    noResultsDiv = document.createElement('div');
    noResultsDiv.className = 'no-user-results';
    const postsContainer = document.getElementById('postsContainer');
    if (postsContainer) {
      postsContainer.insertBefore(noResultsDiv, postsContainer.firstChild);
    }
  }

  noResultsDiv.innerHTML = `
    <div class="no-results-icon">🔍</div>
    <h3>${message}</h3>
    <p>Try searching for a different username or view all posts.</p>
    <button class="btn-primary" onclick="clearUserFilterSelection()">Show All Posts</button>
  `;
  noResultsDiv.style.display = 'block';
}

// Hide no results message
function hideNoResultsMessage() {
  const noResultsDiv = document.querySelector('.no-user-results');
  if (noResultsDiv) {
    noResultsDiv.style.display = 'none';
  }
}

// Update results counter
function updateResultsCounter(count) {
  let counter = document.querySelector('.filter-results-counter');

  if (!counter) {
    counter = document.createElement('div');
    counter.className = 'filter-results-counter';
    const filterSection = document.querySelector('.filter-section') || document.querySelector('#filterDropdown');
    if (filterSection) {
      filterSection.appendChild(counter);
    }
  }

  if (count !== undefined) {
    counter.textContent = `Showing ${count} post${count !== 1 ? 's' : ''}`;
  } else {
    const visiblePosts = document.querySelectorAll('.discussion-post:not(.filtered-out)').length;
    counter.textContent = `Showing ${visiblePosts} post${visiblePosts !== 1 ? 's' : ''}`;
  }
}

// Make clearUserFilterSelection available globally
window.clearUserFilterSelection = clearUserFilterSelection;

function collectFilterData() {
  const filters = {};

  // Collect radio button values
  const radioInputs = document.querySelectorAll('input[type="radio"]:checked');
  radioInputs.forEach(input => {
    filters[input.name] = input.value;

    // Special handling for user filter
    if (input.name === 'userFilter') {
      filters.username = input.value === 'me' ? input.getAttribute('data-username') : null;
    }
  });

  // Collect checkbox values
  const checkboxInputs = document.querySelectorAll('input[type="checkbox"]:checked');
  checkboxInputs.forEach(input => {
    if (!filters[input.name]) filters[input.name] = [];
    filters[input.name].push(input.value);
  });

  return filters;
}

// Function to clear all filters - Discussion and Home Page
function clearAllFilters() {
  console.log('Clearing all filters...');

  // Clear user filter
  clearUserFilterSelection();

  // Find all inputs within the filter dropdown specifically
  const filterDropdown = document.getElementById('filterDropdown');
  if (!filterDropdown) {
    console.log('Filter dropdown not found');
    return;
  }

  // Reset radio buttons to first option in each group
  const radioGroups = {};
  filterDropdown.querySelectorAll('input[type="radio"]').forEach(input => {
    if (!radioGroups[input.name]) {
      radioGroups[input.name] = true;
      input.checked = true;
      console.log(`Set ${input.name} to ${input.value} (first option)`);
    } else {
      input.checked = false;
    }
  });

  // Uncheck ALL checkboxes except "All Categories"
  filterDropdown.querySelectorAll('input[type="checkbox"]').forEach(input => {
    if (input.value === 'all') {
      input.checked = true; // Keep "All Categories" checked
    } else {
      input.checked = false;
    }
    console.log(`Reset checkbox: ${input.name} = ${input.value}`);
  });

  // Apply cleared filters
  const clearedFilters = collectFilterData();
  applyDiscussionFilters(clearedFilters);

  console.log('All filters cleared successfully!');
}

// Apply real-time filtering for discussion posts
function applyDiscussionFilters(filters) {
  const posts = document.querySelectorAll('.discussion-post');

  // Apply date/popularity sorting if specified
  if (filters.dateFilter) {
    if (filters.dateFilter === 'popular') {
      sortPostsByPopularity();
    } else {
      sortPostsByDate(filters.dateFilter);
    }
  }

  // Apply category filtering
  posts.forEach(post => {
    let shouldShow = true;

    // Skip user filtering here - it's handled separately
    // Only apply category filter if post is not already filtered by user
    if (!post.classList.contains('filtered-out')) {
      // Check category filter
      if (filters.category && filters.category.length > 0 && !filters.category.includes('all')) {
        const postCategory = post.getAttribute('data-category') || getPostCategory(post);
        if (!filters.category.includes(postCategory)) {
          shouldShow = false;
        }
      }

      // Show/hide post with animation
      if (shouldShow) {
        post.style.display = 'block';
        post.style.opacity = '1';
        post.classList.remove('filtered-out');
      } else {
        post.style.display = 'none';
        post.style.opacity = '0.3';
        post.classList.add('filtered-out');
      }
    }
  });

  // Update results counter
  updateResultsCounter();
}

// Sort posts by date (newest or oldest)
async function sortPostsByDate(order) {
  const container = document.querySelector('.discussion-post-section');
  if (!container) return;

  const posts = Array.from(container.querySelectorAll('.discussion-post'));
  const loadMoreContainer = container.querySelector('.load-more-container');
  const emptyState = container.querySelector('.empty-state');
  const errorState = container.querySelector('.error-state');

  try {
    // Fetch posts data from JSON
    const response = await fetch('/data/posts.json');
    const postsData = await response.json();

    // Create a map of post_id to created_date for quick lookup
    const postDateMap = new Map();
    postsData.forEach(post => {
      postDateMap.set(post.post_id.toString(), new Date(post.created_date));
    });

    // Sort posts using actual created_date from JSON
    posts.sort((a, b) => {
      const postIdA = a.getAttribute('data-post-id');
      const postIdB = b.getAttribute('data-post-id');

      const dateA = postDateMap.get(postIdA) || new Date(0);
      const dateB = postDateMap.get(postIdB) || new Date(0);

      if (order === 'newest') {
        return dateB - dateA; // Newest first (descending)
      } else if (order === 'oldest') {
        return dateA - dateB; // Oldest first (ascending)
      }
      return 0;
    });

    // Re-append sorted posts
    posts.forEach(post => {
      if (loadMoreContainer) {
        container.insertBefore(post, loadMoreContainer);
      } else if (emptyState) {
        container.insertBefore(post, emptyState);
      } else if (errorState) {
        container.insertBefore(post, errorState);
      } else {
        container.appendChild(post);
      }
    });

    console.log(`📅 Posts sorted by date: ${order}`);
  } catch (error) {
    console.error('Error sorting posts by date:', error);
    // Fallback to existing method if fetch fails
    sortPostsByDateFallback(order, posts, container, loadMoreContainer, emptyState, errorState);
  }
}

// Fallback sorting method using DOM data
function sortPostsByDateFallback(order, posts, container, loadMoreContainer, emptyState, errorState) {
  posts.sort((a, b) => {
    const dateA = getPostDate(a);
    const dateB = getPostDate(b);

    if (order === 'newest') {
      return dateB - dateA;
    } else if (order === 'oldest') {
      return dateA - dateB;
    }
    return 0;
  });

  posts.forEach(post => {
    if (loadMoreContainer) {
      container.insertBefore(post, loadMoreContainer);
    } else if (emptyState) {
      container.insertBefore(post, emptyState);
    } else if (errorState) {
      container.insertBefore(post, errorState);
    } else {
      container.appendChild(post);
    }
  });
}

// Sort posts by popularity (number of likes), then by date
async function sortPostsByPopularity() {
  const container = document.querySelector('.discussion-post-section');
  if (!container) return;

  const posts = Array.from(container.querySelectorAll('.discussion-post'));
  const loadMoreContainer = container.querySelector('.load-more-container');
  const emptyState = container.querySelector('.empty-state');
  const errorState = container.querySelector('.error-state');

  try {
    // Fetch posts data from JSON
    const response = await fetch('/data/posts.json');
    const postsData = await response.json();

    // Create a map of post_id to created_date for quick lookup
    const postDateMap = new Map();
    postsData.forEach(post => {
      postDateMap.set(post.post_id.toString(), new Date(post.created_date));
    });

    posts.sort((a, b) => {
      // Get like counts from vote buttons
      const likesA = getPostLikeCount(a);
      const likesB = getPostLikeCount(b);

      // First, sort by likes (descending - most popular first)
      if (likesB !== likesA) {
        return likesB - likesA;
      }

      // If likes are equal, sort by date using created_date from JSON (newest first)
      const postIdA = a.getAttribute('data-post-id');
      const postIdB = b.getAttribute('data-post-id');

      const dateA = postDateMap.get(postIdA) || new Date(0);
      const dateB = postDateMap.get(postIdB) || new Date(0);

      return dateB - dateA; // Newest first when likes are equal
    });

    // Re-append sorted posts
    posts.forEach(post => {
      if (loadMoreContainer) {
        container.insertBefore(post, loadMoreContainer);
      } else if (emptyState) {
        container.insertBefore(post, emptyState);
      } else if (errorState) {
        container.insertBefore(post, errorState);
      } else {
        container.appendChild(post);
      }
    });

    console.log(`❤️ Posts sorted by popularity (likes + created_date from JSON)`);
  } catch (error) {
    console.error('Error sorting posts by popularity:', error);
    // Fallback to existing method if fetch fails
    sortPostsByPopularityFallback(posts, container, loadMoreContainer, emptyState, errorState);
  }
}

// Fallback sorting method using DOM data
function sortPostsByPopularityFallback(posts, container, loadMoreContainer, emptyState, errorState) {
  posts.sort((a, b) => {
    const likesA = getPostLikeCount(a);
    const likesB = getPostLikeCount(b);

    if (likesB !== likesA) {
      return likesB - likesA;
    }

    const dateA = getPostDate(a);
    const dateB = getPostDate(b);
    return dateB - dateA;
  });

  posts.forEach(post => {
    if (loadMoreContainer) {
      container.insertBefore(post, loadMoreContainer);
    } else if (emptyState) {
      container.insertBefore(post, emptyState);
    } else if (errorState) {
      container.insertBefore(post, errorState);
    } else {
      container.appendChild(post);
    }
  });
}

// Get like count from a post
function getPostLikeCount(post) {
  const voteCountElement = post.querySelector('.vote-count');
  if (voteCountElement) {
    const count = parseInt(voteCountElement.textContent) || 0;
    return count;
  }
  return 0;
}

// Get post date from various possible sources
function getPostDate(post) {
  // Try to get from data-created-date attribute first
  const createdDateAttr = post.getAttribute('data-created-date');
  if (createdDateAttr) {
    const date = new Date(createdDateAttr);
    if (!isNaN(date.getTime())) {
      return date;
    }
  }

  // Try to get from user-info span with date text
  const userInfo = post.querySelector('.user-info');
  if (userInfo) {
    // Look for date text in format "Jan 10, 2025" or similar
    const dateText = userInfo.textContent.match(/([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})/);
    if (dateText && dateText[1]) {
      const date = new Date(dateText[1]);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  // Try to get from time element or data attribute
  const timeElement = post.querySelector('.post-time');
  if (timeElement) {
    const timeText = timeElement.textContent;

    if (timeText.includes('hr') && timeText.includes('ago')) {
      const hours = parseInt(timeText.match(/(\d+)\s*hr/)?.[1] || '0');
      return new Date(Date.now() - (hours * 60 * 60 * 1000));
    } else if (timeText.includes('day') && timeText.includes('ago')) {
      const days = parseInt(timeText.match(/(\d+)\s*day/)?.[1] || '0');
      return new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
    }
  }

  // Try to get from date display
  const dateElement = post.querySelector('.post-date');
  if (dateElement) {
    const dateText = dateElement.textContent.replace('📅 ', '');
    const parsedDate = new Date(dateText);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate;
    }
  }

  // Last resort: try to parse any date-like text in the post meta
  const postMeta = post.querySelector('.post-meta');
  if (postMeta) {
    const metaText = postMeta.textContent;
    const dateMatch = metaText.match(/\d{4}-\d{2}-\d{2}/);
    if (dateMatch) {
      const date = new Date(dateMatch[0]);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  return new Date(0); // Default to epoch if no date found
}

// Rest of your existing functions...
function getPostCategory(post) {
  // First try to get from data attribute
  const dataCategory = post.getAttribute('data-category');
  if (dataCategory) return dataCategory;

  // Fallback to content analysis
  const content = post.textContent.toLowerCase();
  if (content.includes('skincare') || content.includes('serum') || content.includes('routine')) return 'skincare';
  if (content.includes('makeup') || content.includes('smokey') || content.includes('eye')) return 'makeup';
  if (content.includes('hair')) return 'haircare';
  if (content.includes('body')) return 'bodycare';
  return 'general';
}

function getPostType(post) {
  const content = post.textContent.toLowerCase();
  if (content.includes('?') || content.includes('question')) return 'question';
  if (content.includes('review') || content.includes('recommend')) return 'review';
  return 'tips';
}