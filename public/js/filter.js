document.addEventListener('DOMContentLoaded', function () {
  initializeFilter();
});

function initializeFilter() {
  const filterToggle = document.getElementById('filterToggle');
  const filterDropdown = document.getElementById('filterDropdown');
  const applyFilter = document.getElementById('applyFilter');
  const clearFilter = document.getElementById('clearFilter');

  if (!filterToggle || !filterDropdown) {
    console.log('Filter elements not found');
    return;
  }

  // Toggle filter dropdown
  filterToggle.addEventListener('click', function (e) {
    e.preventDefault();
    filterDropdown.classList.toggle('active');

    const arrow = filterToggle.querySelector('span');
    if (arrow) {
      arrow.textContent = filterDropdown.classList.contains('active') ? '▲' : '▼';
    }
  });

  // Apply filters
  if (applyFilter) {
    applyFilter.addEventListener('click', function (e) {
      e.preventDefault();
      const filters = collectFilterData();
      console.log('Applying filters:', filters);
      applyDiscussionFilters(filters);
      filterDropdown.classList.remove('active');
    });
  }

  // Clear filters
  if (clearFilter) {
    clearFilter.addEventListener('click', function (e) {
      e.preventDefault();
      clearAllFilters();
    });
  }

  // Close when clicking outside
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.filter-section')) {
      filterDropdown.classList.remove('active');
      const arrow = filterToggle.querySelector('span');
      if (arrow) arrow.textContent = '▼';
    }
  });
}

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

  // Uncheck ALL checkboxes
  filterDropdown.querySelectorAll('input[type="checkbox"]').forEach(input => {
    input.checked = false;
    console.log(`Unchecked checkbox: ${input.name} = ${input.value}`);
  });

  // Detect current page and apply appropriate clearing
  const currentPath = window.location.pathname;
  console.log('Current page:', currentPath);

  if (currentPath.includes('/discussion') || currentPath.includes('/discussion-forum')) {
    // Discussion page clearing
    console.log('Applying discussion filters clearing...');
    applyDiscussionFilters({});
    
    // Show all discussion posts
    showAllElements(['.discussion-post']);

  } else if (currentPath === '/' || currentPath.includes('/home')) {
    // Home page clearing - Use showAllElements function
    console.log('Clearing home page - using showAllElements()...');
    
    // Show all home page elements first
    showAllElements([
      '.product-card',
      '.product-item', 
      '.recommendation-item',
      '.featured-product'
    ]);
    
    // Apply default home filters (Best Sellers + Low to High)
    applyHomeFilters({
      collection: 'bestsellers',
      priceSort: 'price_asc'
    });

    // Reset product grid to original order
    resetProductOrder();
    
    console.log('Home page cleared and reset to defaults using showAllElements()');
    
  } else {
    // Generic clearing for other pages
    console.log('Applying generic clearing...');
    showAllElements([
      '.discussion-post',
      '.product-card', 
      '.product-item',
      '.blog-article',
      '.user-row'
    ]);
  }
  
  console.log('All filters cleared successfully!');
}

// Function to apply discussion filters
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
    if (filters.category && filters.category.length > 0) {
      const postCategory = getPostCategory(post);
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

    // Show/hide post
    post.style.display = shouldShow ? 'block' : 'none';
  });
}

// Helper function to show all elements of different types - Recommendations
function showAllElements(selectors) {
  console.log('Showing all elements for selectors:', selectors);
  
  selectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    console.log(`Found ${elements.length} elements for selector: ${selector}`);
    
    elements.forEach(element => {
      element.style.display = 'block';
      element.style.opacity = '1';
      element.style.visibility = 'visible';
      
      // Remove any filter-applied classes if they exist
      element.classList.remove('hidden-by-filter', 'filtered-out');
    });
  });
  
  console.log('All elements shown successfully');
}

// Reset product grid to original order (for home page)
function resetProductOrder() {
  const productGrids = document.querySelectorAll('.products-grid, .product-grid');
  
  productGrids.forEach(grid => {
      const products = Array.from(grid.querySelectorAll('.product-card'));
      
      // Sort by original data order (assuming you have data-index attribute)
      products.sort((a, b) => {
          const indexA = parseInt(a.getAttribute('data-index') || '0');
          const indexB = parseInt(b.getAttribute('data-index') || '0');
          return indexA - indexB;
      });
      
      // Re-append in original order
      products.forEach(product => grid.appendChild(product));
  });
}

// Home page specific filter application
function applyHomeFilters(filters) {
  console.log('Applying home page filters:', filters);
  
  const productCards = document.querySelectorAll('.product-card');
  
  productCards.forEach(card => {
      let shouldShow = true;
      
      // Apply collection filter
      if (filters.collection && filters.collection !== 'bestsellers') {
          shouldShow = filterByCollection(card, filters.collection);
      }
      
      // Apply price sorting
      if (filters.priceSort) {
          // Price sorting will be handled separately
      }
      
      // Show/hide product
      card.style.display = shouldShow ? 'block' : 'none';
  });
  
  // Handle price sorting if specified
  if (filters.priceSort) {
      sortProductsByPrice(filters.priceSort);
  }
}

function filterByCollection(card, collection) {
  const productName = card.querySelector('h3, .product-name')?.textContent.toLowerCase() || '';
  const price = parseFloat(card.querySelector('.product-price')?.textContent.replace(/[$,]/g, '') || '0');
  
  switch (collection) {
      case 'bestsellers':
          return true; // Show all for bestsellers (default state)
          
      case 'new':
          // Show newer/featured products
          return productName.includes('new') || 
                 productName.includes('face') || 
                 productName.includes('perfume') ||
                 price > 50;
                 
      case 'limited':
          // Show limited edition items
          return productName.includes('limited') ||
                 productName.includes('set') || 
                 productName.includes('detox') ||
                 price >= 55;
                 
      default:
          return true;
  }
}

function sortProductsByPrice(order) {
  const productGrids = document.querySelectorAll('.products-grid, .product-grid');
  
  productGrids.forEach(grid => {
      const products = Array.from(grid.querySelectorAll('.product-card'));
      
      products.sort((a, b) => {
          const priceA = parseFloat(a.querySelector('.product-price')?.textContent.replace(/[$,]/g, '') || '0');
          const priceB = parseFloat(b.querySelector('.product-price')?.textContent.replace(/[$,]/g, '') || '0');
          
          if (order === 'price_asc') {
              return priceA - priceB; // Low to high
          } else {
              return priceB - priceA; // High to low
          }
      });
      
      // Re-append sorted products
      products.forEach(product => grid.appendChild(product));
  });
}

function getPostCategory(post) {
  // Determine category based on content keywords
  const content = post.textContent.toLowerCase();
  if (content.includes('skincare') || content.includes('serum') || content.includes('routine')) return 'skincare';
  if (content.includes('makeup') || content.includes('smokey') || content.includes('eye')) return 'makeup';
  if (content.includes('hair')) return 'haircare';
  if (content.includes('body')) return 'bodycare';
  return 'skincare'; // default
}

function getPostType(post) {
  // Determine post type based on content
  const content = post.textContent.toLowerCase();
  if (content.includes('?') || content.includes('question')) return 'question';
  if (content.includes('review') || content.includes('recommend')) return 'review';
  return 'tips'; // default
}

function sortPostsByDate(order) {
  const container = document.querySelector('.discussion-post-section');
  const posts = Array.from(container.querySelectorAll('.discussion-post'));

  posts.sort((a, b) => {
    const dateA = getPostDate(a);
    const dateB = getPostDate(b);

    if (order === 'recent') {
      return dateB - dateA; // Newest first
    } else {
      return dateA - dateB; // Oldest first
    }
  });

  // Re-append sorted posts
  posts.forEach(post => container.appendChild(post));
}

function getPostDate(post) {
  const timeText = post.querySelector('.username')?.textContent || '';

  if (timeText.includes('hr. ago')) {
    const hours = parseInt(timeText.match(/(\d+) hr\. ago/)?.[1] || '0');
    return new Date(Date.now() - (hours * 60 * 60 * 1000));
  } else if (timeText.includes('/')) {
    const dateMatch = timeText.match(/(\d{2}\/\d{2}\/\d{4})/);
    if (dateMatch) {
      return new Date(dateMatch[1]);
    }
  }

  return new Date(); // Default to now
}