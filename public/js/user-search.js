document.addEventListener('DOMContentLoaded', function () {
    console.log('🔍 User search script loading...');

    const usernameSearchInput = document.getElementById('usernameSearchInput');
    const userSearchBtn = document.getElementById('userSearchBtn');
    const userSearchClear = document.getElementById('userSearchClear');
    const userSearchResults = document.getElementById('userSearchResults');
    const selectedUsername = document.getElementById('selectedUsername');
    const clearUserFilter = document.getElementById('clearUserFilter');
    const postsContainer = document.getElementById('postsContainer') || document.querySelector('.discussion-post-section');

    let searchTimeout = null;
    let currentUserFilter = null;
    let isUserSearchMode = false;
    let originalPosts = null;
    let foundUsers = []; // Store users found in search

    if (!usernameSearchInput || !userSearchBtn) {
        console.warn('❌ User search elements not found');
        return;
    }

    console.log('✅ User search elements found');

    // Handle real-time user search as user types
    usernameSearchInput.addEventListener('input', function (e) {
        const query = e.target.value.trim();

        // Clear previous timeout
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        // If search is empty, clear results
        if (query === '') {
            hideSuggestions();
            if (isUserSearchMode) {
                clearUserSearch();
            }
            return;
        }

        // Debounce search - wait 300ms after user stops typing
        searchTimeout = setTimeout(() => {
            if (query.length >= 2) {
                searchUsers(query);
            } else if (query.length === 1) {
                showMessage('Please enter at least 2 characters to search', 'warning');
            }
        }, 300);
    });

    // Handle search button click
    userSearchBtn.addEventListener('click', function (e) {
        e.preventDefault();
        const query = usernameSearchInput.value.trim();
        if (query.length >= 2) {
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }
            performUserPostsSearch(query);
        }
    });

    // Handle Enter key in search input
    usernameSearchInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = e.target.value.trim();
            if (query.length >= 2) {
                if (searchTimeout) {
                    clearTimeout(searchTimeout);
                }
                performUserPostsSearch(query);
            }
        }
    });

    // Handle clear button
    if (userSearchClear) {
        userSearchClear.addEventListener('click', function () {
            clearUserSearch();
        });
    }

    // Handle clear user filter
    if (clearUserFilter) {
        clearUserFilter.addEventListener('click', function () {
            clearUserSearch();
        });
    }

    async function searchUsers(query) {
        console.log('🔍 Searching users for:', query);

        try {
            const response = await fetch(`/api/users/search/${encodeURIComponent(query)}`);
            console.log('📡 User search response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('📊 User search response data:', data);

            if (data.success) {
                foundUsers = data.users; // Store found users
                displayUserSuggestions(data.users, query);
            } else {
                throw new Error(data.error || 'User search failed');
            }

        } catch (error) {
            console.error('❌ User search error:', error);
            hideSuggestions();
        }
    }

    async function performUserPostsSearch(query) {
        console.log('🔍 Performing user posts search for:', query);

        // Store original posts if this is the first search
        if (!isUserSearchMode) {
            originalPosts = postsContainer.innerHTML;
            isUserSearchMode = true;
        }

        // Show loading state
        showLoadingState();

        try {
            // First, get the users that match the query
            const usersResponse = await fetch(`/api/users/search/${encodeURIComponent(query)}`);
            if (!usersResponse.ok) {
                throw new Error(`HTTP ${usersResponse.status}: ${usersResponse.statusText}`);
            }

            const usersData = await usersResponse.json();
            if (!usersData.success || usersData.users.length === 0) {
                showNoPostsFound(query);
                return;
            }

            console.log('🔍 Found matching users:', usersData.users.map(u => ({ userId: u.userId, username: u.username })));

            // Get posts by ALL matching users
            await searchPostsByMultipleUsers(usersData.users, query);

        } catch (error) {
            console.error('❌ User posts search error:', error);
            showMessage('Search failed. Please try again. Error: ' + error.message, 'error');
            hideLoadingState();
        }
    }

    async function searchPostsByMultipleUsers(matchedUsers, originalQuery) {
        try {
            console.log('📋 Searching posts by multiple users:', matchedUsers.map(u => u.username));

            let allPosts = [];

            // Search for posts by each matching user
            for (const user of matchedUsers) {
                console.log(`🔍 Fetching posts for user: ${user.username} (${user.userId})`);

                const params = new URLSearchParams({
                    q: '*', // Wildcard search for all posts by this user
                    user: user.userId,
                    category: 'all',
                    sort: 'newest'
                });

                try {
                    const response = await fetch(`/api/posts/search?${params}`);
                    if (response.ok) {
                        const data = await response.json();
                        if (data.success && data.posts && data.posts.length > 0) {
                            console.log(`✅ Found ${data.posts.length} posts by user ${user.username}`);
                            allPosts = allPosts.concat(data.posts);
                        } else {
                            console.log(`📭 No posts found for user ${user.username}`);
                        }
                    } else {
                        console.warn(`❌ Failed to fetch posts for user ${user.username}:`, response.status);
                    }
                } catch (fetchError) {
                    console.warn(`❌ Error fetching posts for user ${user.username}:`, fetchError);
                }
            }

            console.log(`📊 Total posts found: ${allPosts.length}`);

            // Remove duplicates by post ID and sort by date
            const uniquePosts = allPosts.filter((post, index, self) =>
                index === self.findIndex(p => p.postId === post.postId)
            );

            // Sort by creation date (newest first)
            uniquePosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            console.log(`📊 Unique posts after deduplication: ${uniquePosts.length}`);

            displayUserPostsResults({
                posts: uniquePosts,
                query: originalQuery,
                matchedUsers: matchedUsers,
                totalResults: uniquePosts.length
            });

        } catch (error) {
            console.error('❌ Error searching posts by multiple users:', error);
            showMessage('Failed to search posts by users', 'error');
            hideLoadingState();
        }
    }

    function displayUserPostsResults(data) {
        hideLoadingState();
        hideSuggestions();

        if (data.posts.length === 0) {
            showNoPostsFound(data.query);
            return;
        }

        // Generate HTML for search results
        const usersList = data.matchedUsers.map(u => `@${u.username}`).join(', ');

        let resultsHtml = `
            <div class="search-results-header">
                <div class="search-info">
                    <h3>User Search Results</h3>
                    <p>Found ${data.totalResults} post${data.totalResults !== 1 ? 's' : ''} by users matching "<strong>${data.query}</strong>"</p>
                    <p class="matched-users">Showing posts by: ${usersList}</p>
                    <button class="clear-search-btn" onclick="window.clearUserSearch()">
                        ← Back to all posts
                    </button>
                </div>
            </div>
        `;

        // Add each post
        data.posts.forEach(post => {
            resultsHtml += generatePostHTML(post, false); // false since we're not highlighting content
        });

        postsContainer.innerHTML = resultsHtml;

        // Re-initialize post interactions
        setTimeout(() => {
            initializePostInteractions();
        }, 100);

        console.log(`✅ Displayed ${data.posts.length} posts by matching users`);
    }

    function displayUserSuggestions(users, query) {
        console.log('📋 Displaying user suggestions:', users.length, 'users found');

        if (users.length === 0) {
            showNoUsersFound(query);
            return;
        }

        // Create suggestions dropdown
        let suggestionsContainer = document.getElementById('userSuggestions');
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'userSuggestions';
            suggestionsContainer.className = 'user-suggestions-dropdown';
            usernameSearchInput.parentNode.insertBefore(suggestionsContainer, usernameSearchInput.nextSibling);
        }

        let suggestionsHtml = `
            <div class="suggestions-header">
                Found ${users.length} user${users.length !== 1 ? 's' : ''} - Press Enter to search posts by ALL users
            </div>
        `;

        users.forEach(user => {
            const highlightedUsername = user.username.replace(
                new RegExp(`(${query})`, 'gi'),
                '<mark>$1</mark>'
            );

            suggestionsHtml += `
                <div class="user-suggestion-item" data-user-id="${user.userId}" data-username="${user.username}">
                    <span class="suggestion-username">@${highlightedUsername}</span>
                </div>
            `;
        });

        // Add search all button
        suggestionsHtml += `
            <div class="search-all-users-btn" onclick="window.performUserPostsSearch('${query}')">
                <span>🔍 Search posts by all ${users.length} user${users.length !== 1 ? 's' : ''}</span>
            </div>
        `;

        suggestionsContainer.innerHTML = suggestionsHtml;
        suggestionsContainer.style.display = 'block';

        // Add click handlers to individual suggestions (for single user filtering)
        suggestionsContainer.querySelectorAll('.user-suggestion-item').forEach(item => {
            item.addEventListener('click', function () {
                const userId = this.getAttribute('data-user-id');
                const username = this.getAttribute('data-username');
                searchPostsBySingleUser(userId, username);
            });
        });

        // Show clear button
        if (userSearchClear) {
            userSearchClear.style.display = 'block';
        }
    }

    async function searchPostsBySingleUser(userId, username) {
        console.log('👤 Searching posts by single user:', { userId, username });

        hideSuggestions();

        // Store original posts if this is the first search
        if (!isUserSearchMode) {
            originalPosts = postsContainer.innerHTML;
            isUserSearchMode = true;
        }

        showLoadingState();

        try {
            const params = new URLSearchParams({
                q: '*', // Search all posts
                user: userId,
                category: 'all',
                sort: 'newest'
            });

            const response = await fetch(`/api/posts/search?${params}`);
            const data = await response.json();

            if (data.success) {
                displayUserPostsResults({
                    posts: data.posts,
                    query: username,
                    matchedUsers: [{ username }],
                    totalResults: data.posts.length
                });
            } else {
                throw new Error(data.error || 'Search failed');
            }

        } catch (error) {
            console.error('❌ Single user search error:', error);
            showMessage('Search failed. Please try again.', 'error');
            hideLoadingState();
        }
    }

    function generatePostHTML(post) {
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

                <h2 class="post-title" onclick="window.viewPost && window.viewPost('${post.postId}')" style="cursor: pointer;">${post.title}</h2>

                <div class="post-content" onclick="window.viewPost && window.viewPost('${post.postId}')" style="cursor: pointer;">
                    <p class="post-text">${post.excerpt}</p>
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

    function showNoPostsFound(query) {
        postsContainer.innerHTML = `
            <div class="search-results-header">
                <div class="search-info">
                    <h3>User Search Results</h3>
                    <p>No posts found by users matching "<strong>${query}</strong>"</p>
                    <button class="clear-search-btn" onclick="window.clearUserSearch()">
                        ← Back to all posts
                    </button>
                </div>
            </div>
            <div class="empty-state">
                <div class="empty-icon">👥</div>
                <h3>No Posts Found</h3>
                <p>The users matching your search haven't created any posts yet.</p>
                <div class="search-suggestions">
                    <p><strong>Suggestions:</strong></p>
                    <ul>
                        <li>Try different usernames</li>
                        <li>Check spelling</li>
                        <li>Try partial usernames like "john" instead of "johnsmith"</li>
                        <li>Use the main forum search to search post content</li>
                    </ul>
                </div>
            </div>
        `;
    }

    function showNoUsersFound(query) {
        let suggestionsContainer = document.getElementById('userSuggestions');
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'userSuggestions';
            suggestionsContainer.className = 'user-suggestions-dropdown';
            usernameSearchInput.parentNode.insertBefore(suggestionsContainer, usernameSearchInput.nextSibling);
        }

        suggestionsContainer.innerHTML = `
            <div class="no-users-found">
                <span class="no-users-icon">👤</span>
                <span class="no-users-text">No users found for "${query}"</span>
                <div class="no-users-suggestion">Try a different username or check spelling</div>
            </div>
        `;

        suggestionsContainer.style.display = 'block';
        if (userSearchClear) {
            userSearchClear.style.display = 'block';
        }
    }

    function clearUserSearch() {
        console.log('🗑️ Clearing user search');

        if (isUserSearchMode && originalPosts) {
            postsContainer.innerHTML = originalPosts;
            isUserSearchMode = false;
            originalPosts = null;
        }

        usernameSearchInput.value = '';
        hideSuggestions();

        if (userSearchClear) {
            userSearchClear.style.display = 'none';
        }
        if (userSearchResults) {
            userSearchResults.style.display = 'none';
        }

        currentUserFilter = null;
        foundUsers = [];

        // Clear any pending timeouts
        if (searchTimeout) {
            clearTimeout(searchTimeout);
            searchTimeout = null;
        }

        // Re-initialize post interactions
        setTimeout(() => {
            initializePostInteractions();
        }, 100);

        console.log('✅ Cleared user search results');
    }

    function hideSuggestions() {
        const suggestionsContainer = document.getElementById('userSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
    }

    function showLoadingState() {
        postsContainer.innerHTML = `
            <div class="search-loading">
                <div class="loading-spinner">👥</div>
                <p>Searching posts by users...</p>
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

    // Make functions globally available
    window.clearUserSearch = clearUserSearch;
    window.performUserPostsSearch = performUserPostsSearch;

    // Hide suggestions when clicking outside
    document.addEventListener('click', function (e) {
        if (!usernameSearchInput.contains(e.target) &&
            !document.getElementById('userSuggestions')?.contains(e.target)) {
            hideSuggestions();
        }
    });

    // Add visual feedback to search input
    usernameSearchInput.addEventListener('focus', function () {
        this.style.borderColor = 'var(--dark-pink, #d9756b)';
        this.style.boxShadow = '0 0 0 2px rgba(217, 117, 107, 0.2)';
    });

    usernameSearchInput.addEventListener('blur', function () {
        this.style.borderColor = '';
        this.style.boxShadow = '';
    });

    console.log('🔍 User search functionality initialized');
});

/**
 * Display user search results
 */
function displayUserResults(users) {
    userResults.innerHTML = '';

    if (users.length === 0) {
        userResults.innerHTML = '<div class="no-results">No users found</div>';
        userResults.style.display = 'block';
        return;
    }

    users.forEach(user => {
        const resultItem = document.createElement('div');
        resultItem.className = 'user-result-item';
        resultItem.dataset.userId = user.userId;

        // Only display username, no avatar
        resultItem.innerHTML = `
            <span class="username">${escapeHtml(user.username)}</span>
        `;

        resultItem.addEventListener('click', () => selectUser(user));
        userResults.appendChild(resultItem);
    });

    userResults.style.display = 'block';
}

/**
 * Select a user from search results
 */
function selectUser(user) {
    console.log('👤 User selected:', user);

    // Update the radio button for the selected user
    const customUserRadio = document.querySelector('input[name="userFilter"][value="custom"]');
    if (customUserRadio) {
        customUserRadio.checked = true;
        customUserRadio.dataset.userId = user.userId;
        customUserRadio.dataset.username = user.username;
    }

    // Update the search input to show selected username (without avatar)
    if (userSearchInput) {
        userSearchInput.value = user.username;
    }

    // Hide results
    if (userResults) {
        userResults.style.display = 'none';
    }

    // Trigger filter update
    if (window.updateForumFilters && typeof window.updateForumFilters === 'function') {
        window.updateForumFilters();
    }

    console.log('✅ User filter applied:', user.username);
}
