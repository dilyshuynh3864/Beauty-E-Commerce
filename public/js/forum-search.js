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
                displaySearchResults(data.posts, query);
            } else {
                throw new Error(data.error || 'Search failed');
            }

        } catch (error) {
            console.error('❌ Search error:', error);
            showMessage('Search failed. Please try again. Error: ' + error.message, 'error');
            hideLoadingState();
        }
    }

    function displaySearchResults(posts, query) {
        if (!postsContainer) {
            console.error('Posts container not found');
            return;
        }

        // Clear existing posts
        postsContainer.innerHTML = '';

        // Add search results header
        const resultsHeader = document.createElement('div');
        resultsHeader.className = 'search-results-header';
        resultsHeader.innerHTML = `
            <h2>👥 Search Results</h2>
            <p>Found ${posts.length} result${posts.length !== 1 ? 's' : ''} for "${escapeHtml(query)}"</p>
            <button class="btn-secondary back-to-posts" onclick="clearSearch()">
                ← Back to all posts
            </button>
        `;
        postsContainer.appendChild(resultsHeader);

        // Display each post
        posts.forEach(post => {
            const postElement = createSearchResultPost(post);
            postsContainer.appendChild(postElement);
        });
    }

    /**
     * Create a search result post element
     */
    function createSearchResultPost(post) {
        const postDiv = document.createElement('div');
        postDiv.className = 'discussion-post';
        postDiv.setAttribute('data-post-id', post.postId);
        postDiv.setAttribute('data-category', post.category.slug);
        postDiv.setAttribute('data-user-id', post.userId);
        postDiv.setAttribute('data-created-date', post.createdAt);

        // Make post clickable
        postDiv.addEventListener('click', function (e) {
            if (e.target.closest('button, .action-btn, .vote-btn, .comment-btn, .share-btn')) {
                return;
            }
            window.location.href = `/discussion-page/${post.postId}`;
        });

        // Extract just the username without @ symbol if it exists
        const displayUsername = post.user && post.user.username
            ? (post.user.username.startsWith('@') ? post.user.username : `@${post.user.username}`)
            : '@Unknown';

        postDiv.innerHTML = `
            <div class="post-meta" onclick="event.stopPropagation();">
                <div class="post-header">
                    <span class="user-info">
                        <span class="username">${escapeHtml(displayUsername)}</span>
                        ${post.formattedDate || new Date(post.createdAt).toLocaleDateString()}
                    </span>
                </div>

                <div class="post-meta-right">
                    <span class="post-category ${post.category.slug}">
                        ${post.category.icon} ${post.category.name}
                    </span>

                    <div class="discussion-actions">
                        ${getUserActionsHTML(post)}
                    </div>
                </div>
            </div>

            <h2 class="post-title post-clickable" title="View full post">${post.highlightedTitle || escapeHtml(post.title)}</h2>

            <div class="post-content post-clickable" title="View full post">
                <p class="post-text">${post.highlightedExcerpt || escapeHtml(post.excerpt)}</p>
                ${post.body && post.body.length > 150 ? `
                    <p class="post-text-full" style="display: none;">${escapeHtml(post.body)}</p>
                    <button class="read-more-btn" onclick="toggleContent(this, '${post.postId}'); event.stopPropagation();">
                        Read more...
                    </button>
                ` : ''}
            </div>

            <div class="post-actions">
                <button class="vote-btn" data-post-id="${post.postId}" title="${window.isUserAuthenticated ? 'Like this post' : 'Login to like this post'}">
                    🤍 <span class="vote-count">${post.voteCount || 0}</span>
                </button>
                <button class="comment-btn" onclick="viewPost('${post.postId}')">
                    💬 ${post.commentCount || 0}
                </button>
                <button class="share-btn" onclick="sharePost('${post.postId}')">
                    Share
                </button>
            </div>
        `;

        return postDiv;
    }

    /**
     * Get user-specific action buttons HTML
     */
    function getUserActionsHTML(post) {
        if (!window.isUserAuthenticated || !window.currentUser) {
            return '';
        }

        let actionsHTML = '';

        if (window.currentUser.isAdmin) {
            actionsHTML = `<button class="action-btn delete-btn" title="Delete Post" data-post-id="${post.postId}">Delete</button>`;
        } else if (window.currentUser.userId === post.userId) {
            actionsHTML = `<button class="action-btn edit-btn" title="Edit Post" data-post-id="${post.postId}">Edit</button>`;
        }

        return actionsHTML;
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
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
