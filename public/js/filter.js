document.addEventListener('DOMContentLoaded', function () {
  initializeFilter();
});

function initializeFilter() {
  const filterToggle = document.getElementById('filterToggle');
  const filterDropdown = document.getElementById('filterDropdown');
  const applyFilter = document.getElementById('applyFilter');
  const clearFilter = document.getElementById('clearFilter');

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

  // Apply filters button (optional - for manual apply)
  if (applyFilter) {
    applyFilter.addEventListener('click', function (e) {
      e.preventDefault();
      const filters = collectFilterData();
      console.log('Manually applying filters:', filters);
      applyDiscussionFilters(filters);
    });
  }

  // Clear filters
  if (clearFilter) {
    clearFilter.addEventListener('click', function (e) {
      e.preventDefault();
      clearAllFilters();
    });
  }

  // Remove the "click outside to close" functionality since it's now static
  // No longer needed for static filter
}

// Apply fuzzy user filter with similar matches
async function applyFuzzyUserFilter(searchTerm) {
  const userSearchResults = document.getElementById('userSearchResults');
  const selectedUsername = document.getElementById('selectedUsername');
  const usernameSearchInput = document.getElementById('usernameSearchInput');

  console.log(`🔍 Fuzzy searching for username: "${searchTerm}"`);

  // Find similar usernames
  const matches = await findSimilarUsernames(searchTerm, 0.5);

  if (matches.length === 0) {
    // Hide all posts when no users are found
    const posts = document.querySelectorAll('.discussion-post');
    posts.forEach(post => {
      post.style.display = 'none';
      post.style.opacity = '0.3';
      post.classList.add('filtered-out');
      post.classList.add('user-filtered-out');
    });

    // Update UI
    if (userSearchResults) {
      userSearchResults.style.display = 'none';
    }

    // Show only the feedback message
    showNoResultsMessage(`No users found similar to: @${searchTerm}`);
    updateResultsCounter(0);
    return;
  }

  // If exact match or very high similarity, apply filter directly
  const bestMatch = matches[0];

  if (bestMatch.similarity >= 0.9) {
    // Apply filter for best match
    applyUserFilter(bestMatch.username, false);

    // Update UI to show the matched username
    if (selectedUsername) {
      const similarityInfo = bestMatch.similarity === 1 ? '' : ' (closest match)';
      selectedUsername.textContent = `@${bestMatch.username}${similarityInfo}`;
    }
    if (usernameSearchInput) {
      usernameSearchInput.value = bestMatch.username;
    }

    console.log(`✅ Applied filter for best match: ${bestMatch.username} (${Math.round(bestMatch.similarity * 100)}% match)`);
  } else {
    // Show multiple matches for user to choose from
    showMultipleMatches(searchTerm, matches.slice(0, 5));
  }
}

// Show multiple username matches for user to select
function showMultipleMatches(searchTerm, matches) {
  const message = `
    <div class="no-results-icon">🔍</div>
    <h3>Did you mean one of these?</h3>
    <p>We found ${matches.length} similar username${matches.length > 1 ? 's' : ''} for "${searchTerm}":</p>
    <div class="username-matches">
      ${matches.map(match => `
        <button class="username-match-btn" onclick="applyUserFilter('${match.username}')">
          <span class="match-username">@${match.username}</span>
          <span class="match-similarity">${Math.round(match.similarity * 100)}% match</span>
        </button>
      `).join('')}
    </div>
    <button class="btn-primary btn-show-all" onclick="clearUserFilterSelection()">Show All Posts</button>
  `;

  showNoResultsMessage(message);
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

  // Show all posts and remove user-filter class
  const posts = document.querySelectorAll('.discussion-post');
  posts.forEach(post => {
    post.style.display = 'block';
    post.style.opacity = '1';
    post.classList.remove('filtered-out');
    post.classList.remove('user-filtered-out'); // Remove user filter class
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
      post.classList.add('user-filtered-out'); // Add special class for user filtering
      return;
    }

    const postUsername = usernameElement.textContent.toLowerCase().replace('@', '').trim();
    const matches = postUsername === normalizedUsername;

    if (matches) {
      post.style.display = 'block';
      post.style.opacity = '1';
      post.classList.remove('filtered-out');
      post.classList.remove('user-filtered-out');
      matchCount++;
    } else {
      post.style.display = 'none';
      post.style.opacity = '0.3';
      post.classList.add('filtered-out');
      post.classList.add('user-filtered-out'); // Add special class for user filtering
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
      // Clear any existing content first to prevent layout shifts
      const existingNoResults = postsContainer.querySelector('.no-user-results');
      if (existingNoResults) {
        existingNoResults.remove();
      }
      postsContainer.insertBefore(noResultsDiv, postsContainer.firstChild);
    }
  }

  // Hide "Load More Posts" button when showing no results
  const loadMoreContainer = document.querySelector('.load-more-container');
  if (loadMoreContainer) {
    loadMoreContainer.style.display = 'none';
  }

  // Check if message contains HTML (for multiple matches) or is plain text
  const isPlainTextMessage = !message.includes('<');

  if (isPlainTextMessage) {
    // Simple "no users found" message
    noResultsDiv.innerHTML = `
      <div class="no-results-icon">🔍</div>
      <h3>${message}</h3>
      <p>Try searching for a different username or view all posts.</p>
      <button class="btn-primary btn-show-all" onclick="clearUserFilterSelection()">Show All Posts</button>
    `;
  } else {
    // Multiple matches message (with HTML buttons)
    noResultsDiv.innerHTML = message;
  }

  noResultsDiv.style.display = 'flex'; // Changed from 'block' to 'flex'
}

// Hide no results message
function hideNoResultsMessage() {
  const noResultsDiv = document.querySelector('.no-user-results');
  if (noResultsDiv) {
    noResultsDiv.style.display = 'none';
    // Optionally remove it completely to prevent layout issues
    noResultsDiv.remove();
  }

  // Show "Load More Posts" button again when hiding no results
  const loadMoreContainer = document.querySelector('.load-more-container');
  if (loadMoreContainer) {
    loadMoreContainer.style.display = 'block';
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

  // Apply date sorting if specified
  if (filters.dateFilter) {
    sortPostsByDate(filters.dateFilter);
  }

  // Apply category and post type filtering
  posts.forEach(post => {
    let shouldShow = true;

    // Check category filter
    if (filters.category && filters.category.length > 0 && !filters.category.includes('all')) {
      const postCategory = post.getAttribute('data-category') || getPostCategory(post);
      if (!filters.category.includes(postCategory)) {
        shouldShow = false;
      }
    }

    // Check post type filter
    if (filters.postType && filters.postType.length > 0) {
      const postType = getPostType(post);
      if (!filters.postType.includes(postType)) {
        shouldShow = false;
      }
    }

    // Show/hide post with animation
    if (shouldShow) {
      post.style.display = 'block';
      post.style.opacity = '1';
      post.classList.remove('filtered-out');
    } else {
      post.style.opacity = '0.3';
      post.classList.add('filtered-out');
      // Don't hide completely, just fade for better UX
    }
  });

  // Update results counter
  updateResultsCounter();
}

// Add results counter function
function updateResultsCounter() {
  const visiblePosts = document.querySelectorAll('.discussion-post:not(.filtered-out)').length;
  let counter = document.querySelector('.filter-results-counter');

  if (!counter) {
    counter = document.createElement('div');
    counter.className = 'filter-results-counter';
    const filterSection = document.querySelector('.filter-section') || document.querySelector('#filterDropdown');
    if (filterSection) {
      filterSection.appendChild(counter);
    }
  }

  counter.textContent = `Showing ${visiblePosts} posts`;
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

function sortPostsByDate(order) {
  const container = document.querySelector('.discussion-post-section');
  if (!container) return;

  const posts = Array.from(container.querySelectorAll('.discussion-post'));
  const loadMoreContainer = container.querySelector('.load-more-container');

  posts.sort((a, b) => {
    const dateA = getPostDate(a);
    const dateB = getPostDate(b);

    if (order === 'newest' || order === 'recent') {
      return dateB - dateA; // Newest first
    } else {
      return dateA - dateB; // Oldest first
    }
  });

  // Re-append sorted posts (before load more button)
  posts.forEach(post => {
    if (loadMoreContainer) {
      container.insertBefore(post, loadMoreContainer);
    } else {
      container.appendChild(post);
    }
  });
}

function getPostDate(post) {
  // Try to get from time element or data attribute first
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

  return new Date(); // Default to now
}