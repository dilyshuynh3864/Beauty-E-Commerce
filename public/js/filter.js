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

// Rest of your existing functions remain the same...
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