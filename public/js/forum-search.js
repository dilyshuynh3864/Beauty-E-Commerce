document.addEventListener('DOMContentLoaded', function () {
    console.log('🔍 Forum search script loading...');

    // Use your existing search input
    const searchInput = document.getElementById('forumSearchInput');
    const postsContainer = document.getElementById('postsContainer') || document.querySelector('.discussion-post-section');

    console.log('🔍 Search elements found:', {
        searchInput: !!searchInput,
        postsContainer: !!postsContainer
    });

    if (!searchInput) {
        console.warn('❌ Search input #forumSearchInput not found');
        return;
    }

    if (!postsContainer) {
        console.warn('❌ Posts container not found');
        return;
    }

    let isSearchMode = false;
    let originalPosts = null;
    let searchTimeout = null;

    // Handle real-time search as user types
    searchInput.addEventListener('input', function (e) {
        const query = e.target.value.trim();

        // Clear previous timeout
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        // If search is empty, clear results immediately
        if (query === '') {
            clearSearch();
            return;
        }

        // Debounce search - wait 500ms after user stops typing
        searchTimeout = setTimeout(() => {
            if (query.length >= 2) {
                handleSearch(query);
            } else if (query.length === 1) {
                showMessage('Please enter at least 2 characters to search', 'warning');
            }
        }, 500);
    });

    // Handle Enter key in search input
    searchInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = e.target.value.trim();
            if (query.length >= 2) {
                // Clear timeout and search immediately
                if (searchTimeout) {
                    clearTimeout(searchTimeout);
                }
                handleSearch(query);
            }
        }
    });

    async function handleSearch(query) {
        console.log('🔍 Handling search for query:', query);

        // Store original posts if this is the first search
        if (!isSearchMode) {
            originalPosts = postsContainer.innerHTML;
            isSearchMode = true;
        }

        // Show loading state
        showLoadingState();

        try {
            // Get current filter values
            const categoryFilter = getCurrentCategoryFilter();
            const userFilter = getCurrentUserFilter();
            const sortFilter = getCurrentSortFilter();

            // Build search URL with filters
            const params = new URLSearchParams({
                q: query,
                category: categoryFilter,
                user: userFilter,
                sort: sortFilter
            });

            const searchUrl = `/api/posts/search?${params}`;
            console.log('📡 Making search request to:', searchUrl);

            const response = await fetch(searchUrl);
            console.log('📡 Search response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('📊 Search response data:', data);

            if (data.success) {
                displaySearchResults(data);
            } else {
                throw new Error(data.error || 'Search failed');
            }

        } catch (error) {
            console.error('❌ Search error:', error);
            showMessage('Search failed. Please try again. Error: ' + error.message, 'error');
            hideLoadingState();
        }
    }

    function displaySearchResults(data) {
        console.log('📋 Displaying search results:', data.posts.length, 'posts');
        hideLoadingState();

        if (data.posts.length === 0) {
            showEmptySearchResults(data.query);
            return;
        }

        // Generate HTML for search results
        let resultsHtml = `
            <div class="search-results-header">
                <div class="search-info">
                    <h3>Search Results</h3>
                    <p>Found ${data.totalResults} result${data.totalResults !== 1 ? 's' : ''} for "<strong>${data.query}</strong>"</p>
                    <button class="clear-search-btn" onclick="window.clearForumSearch()">
                        ← Back to all posts
                    </button>
                </div>
            </div>
        `;

        // Add each post
        data.posts.forEach(post => {
            resultsHtml += generatePostHTML(post, true);
        });

        postsContainer.innerHTML = resultsHtml;

        // Re-initialize post interactions
        setTimeout(() => {
            initializePostInteractions();
        }, 100);

        console.log(`✅ Displayed ${data.posts.length} search results`);
    }

    function generatePostHTML(post, isSearchResult = false) {
        const titleContent = isSearchResult ? post.highlightedTitle : post.title;
        const excerptContent = isSearchResult ? post.highlightedExcerpt : post.excerpt;

        return `
            <div class="discussion-post" data-post-id="${post.postId}" 
                 data-category="${post.category.slug}" 
                 data-user-id="${post.userId}" 
                 data-created-date="${post.createdAt}">
                
                <div class="post-meta" onclick="event.stopPropagation();">
                    <div class="post-header">
                        <span class="user-info">
                            <img src="${post.user.avatar}" alt="User Icon" class="user-icon" />
                            <span class="username">${post.user.username}</span>
                            ${post.formattedDate}
                        </span>
                    </div>
                    
                    <div class="post-meta-right">
                        <span class="post-category ${post.category.slug}">
                            ${post.category.icon} ${post.category.name}
                        </span>
                        ${window.currentUser && (window.currentUser.userId === post.userId || window.currentUser.isAdmin) ? `
                            <div class="discussion-actions">
                                <button class="action-btn edit-btn" title="Edit Post">Edit</button>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <h2 class="post-title" onclick="window.viewPost && window.viewPost('${post.postId}')" style="cursor: pointer;">${titleContent}</h2>

                <div class="post-content" onclick="window.viewPost && window.viewPost('${post.postId}')" style="cursor: pointer;">
                    <p class="post-text">${excerptContent}</p>
                    ${post.body && post.body.length > 150 ? `
                        <button class="read-more-btn" onclick="event.stopPropagation(); window.toggleContent && window.toggleContent(this, '${post.postId}');">
                            Read more...
                        </button>
                    ` : ''}
                </div>

                <div class="post-actions">
                    <button class="vote-btn" data-post-id="${post.postId}" title="${window.currentUser ? 'Like this post' : 'Login to like this post'}">
                        🤍 <span class="vote-count">0</span>
                    </button>
                    <button class="comment-btn" onclick="window.viewPost && window.viewPost('${post.postId}')">
                        💬 ${post.commentCount}
                    </button>
                    <button class="share-btn" onclick="window.sharePost && window.sharePost('${post.postId}')">
                        Share
                    </button>
                </div>
            </div>
        `;
    }

    function showEmptySearchResults(query) {
        postsContainer.innerHTML = `
            <div class="search-results-header">
                <div class="search-info">
                    <h3>Search Results</h3>
                    <p>No results found for "<strong>${query}</strong>"</p>
                    <button class="clear-search-btn" onclick="window.clearForumSearch()">
                        ← Back to all posts
                    </button>
                </div>
            </div>
            <div class="empty-state">
                <div class="empty-icon">🔍</div>
                <h3>No Posts Found</h3>
                <p>Try different keywords or check your spelling.</p>
                <div class="search-suggestions">
                    <p><strong>Suggestions:</strong></p>
                    <ul>
                        <li>Use different or fewer keywords</li>
                        <li>Check for typos</li>
                        <li>Try more general terms like "hair", "skin", "makeup"</li>
                        <li>Clear filters and try again</li>
                    </ul>
                </div>
            </div>
        `;
    }

    function clearSearch() {
        console.log('🗑️ Clearing search results');
        if (isSearchMode && originalPosts) {
            postsContainer.innerHTML = originalPosts;
            searchInput.value = '';
            isSearchMode = false;
            originalPosts = null;

            // Clear any pending timeouts
            if (searchTimeout) {
                clearTimeout(searchTimeout);
                searchTimeout = null;
            }

            // Re-initialize post interactions
            setTimeout(() => {
                initializePostInteractions();
            }, 100);

            console.log('✅ Cleared search results');
        }
    }

    // Make clearSearch globally available with a specific name
    window.clearForumSearch = clearSearch;

    function showLoadingState() {
        postsContainer.innerHTML = `
            <div class="search-loading">
                <div class="loading-spinner">🔍</div>
                <p>Searching posts...</p>
                <div class="loading-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        `;
    }

    function hideLoadingState() {
        // Loading state will be replaced by results or error
    }

    function showMessage(message, type = 'info') {
        console.log('💬 Showing message:', message, type);

        // Remove existing message
        const existingMessage = document.querySelector('.search-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // Create message element
        const messageEl = document.createElement('div');
        messageEl.className = `search-message ${type}`;
        messageEl.innerHTML = `
            <span>${message}</span>
            <button class="message-close" onclick="this.parentElement.remove()">×</button>
        `;

        // Insert message at the top of the posts container
        postsContainer.insertBefore(messageEl, postsContainer.firstChild);

        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (messageEl && messageEl.parentNode) {
                messageEl.remove();
            }
        }, 5000);
    }

    // Helper functions to get current filter values
    function getCurrentCategoryFilter() {
        const categoryRadios = document.querySelectorAll('input[name="category"]:checked');
        return categoryRadios.length > 0 ? categoryRadios[0].value : 'all';
    }

    function getCurrentUserFilter() {
        const userRadios = document.querySelectorAll('input[name="userFilter"]:checked');
        return userRadios.length > 0 ? userRadios[0].value : 'all';
    }

    function getCurrentSortFilter() {
        const sortRadios = document.querySelectorAll('input[name="dateFilter"]:checked');
        return sortRadios.length > 0 ? sortRadios[0].value : 'newest';
    }

    function initializePostInteractions() {
        // Re-initialize any post-specific JavaScript functionality
        if (typeof initializeVoteButtons === 'function') {
            initializeVoteButtons();
        }
        if (typeof initializeEditButtons === 'function') {
            initializeEditButtons();
        }
        // Initialize any other forum functionality
        if (window.forum && typeof window.forum.init === 'function') {
            window.forum.init();
        }
    }

    // Add visual feedback to search input
    searchInput.addEventListener('focus', function () {
        this.style.borderColor = 'var(--dark-pink, #d9756b)';
        this.style.boxShadow = '0 0 0 2px rgba(217, 117, 107, 0.2)';
    });

    searchInput.addEventListener('blur', function () {
        this.style.borderColor = '';
        this.style.boxShadow = '';
    });

    console.log('🔍 Forum search functionality initialized with existing search box');
});
