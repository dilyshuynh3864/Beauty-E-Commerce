document.addEventListener('DOMContentLoaded', function () {
    console.log('🔍 User search script loading...');

    const usernameSearchInput = document.getElementById('usernameSearchInput');
    const userSearchBtn = document.getElementById('userSearchBtn');
    const userSearchClear = document.getElementById('userSearchClear');
    const userSearchResults = document.getElementById('userSearchResults');
    const selectedUsername = document.getElementById('selectedUsername');
    const clearUserFilter = document.getElementById('clearUserFilter');

    let searchTimeout = null;
    let currentUserFilter = null;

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

        // If search is empty, hide suggestions
        if (query === '') {
            hideSuggestions();
            return;
        }

        // Debounce search - wait 300ms after user stops typing
        searchTimeout = setTimeout(() => {
            if (query.length >= 2) {
                searchUsers(query);
            }
        }, 300);
    });

    // Handle search button click
    userSearchBtn.addEventListener('click', function (e) {
        e.preventDefault();
        const query = usernameSearchInput.value.trim();
        if (query.length >= 2) {
            searchUsers(query);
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
                searchUsers(query);
            }
        }
    });

    // Handle clear button
    userSearchClear.addEventListener('click', function () {
        clearUserSearch();
    });

    // Handle clear user filter
    clearUserFilter.addEventListener('click', function () {
        clearUserSearch();
        // Also trigger a new search to show all posts
        if (window.clearForumSearch) {
            window.clearForumSearch();
        }
    });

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
                displayUserSuggestions(data.users, query);
            } else {
                throw new Error(data.error || 'User search failed');
            }

        } catch (error) {
            console.error('❌ User search error:', error);
            hideSuggestions();
        }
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

        let suggestionsHtml = '<div class="suggestions-header">Found Users:</div>';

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

        suggestionsContainer.innerHTML = suggestionsHtml;
        suggestionsContainer.style.display = 'block';

        // Add click handlers to suggestions
        suggestionsContainer.querySelectorAll('.user-suggestion-item').forEach(item => {
            item.addEventListener('click', function () {
                const userId = this.getAttribute('data-user-id');
                const username = this.getAttribute('data-username');
                selectUser(userId, username);
            });
        });

        // Show clear button
        userSearchClear.style.display = 'block';
    }

    function selectUser(userId, username) {
        console.log('👤 Selected user:', { userId, username });

        currentUserFilter = { userId, username };

        // Update the input and hide suggestions
        usernameSearchInput.value = username;
        hideSuggestions();

        // Show the selected user info
        selectedUsername.textContent = `@${username}`;
        userSearchResults.style.display = 'block';

        // Hide the search input area
        usernameSearchInput.parentNode.style.display = 'none';

        // Trigger a search with this user filter
        filterPostsByUser(userId, username);
    }

    function filterPostsByUser(userId, username) {
        console.log('🔍 Filtering posts by user:', { userId, username });

        // If forum search is active, trigger it with the user filter
        if (window.handleForumSearchWithUserFilter) {
            window.handleForumSearchWithUserFilter(userId);
        } else {
            // Otherwise, reload the page with user filter
            const urlParams = new URLSearchParams(window.location.search);
            urlParams.set('user', userId);
            window.location.href = `${window.location.pathname}?${urlParams.toString()}`;
        }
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
        userSearchClear.style.display = 'block';
    }

    function hideSuggestions() {
        const suggestionsContainer = document.getElementById('userSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
    }

    function clearUserSearch() {
        console.log('🗑️ Clearing user search');

        usernameSearchInput.value = '';
        hideSuggestions();
        userSearchClear.style.display = 'none';
        userSearchResults.style.display = 'none';
        usernameSearchInput.parentNode.style.display = 'block';

        currentUserFilter = null;

        // Clear any pending timeouts
        if (searchTimeout) {
            clearTimeout(searchTimeout);
            searchTimeout = null;
        }

        // Reset user filter radio buttons
        const userFilterRadios = document.querySelectorAll('input[name="userFilter"]');
        userFilterRadios.forEach(radio => {
            if (radio.value === 'all') {
                radio.checked = true;
            } else {
                radio.checked = false;
            }
        });
    }

    // Make functions globally available
    window.selectUserFromSearch = selectUser;
    window.clearUserSearch = clearUserSearch;
    window.getCurrentUserFilter = function () {
        return currentUserFilter;
    };

    // Hide suggestions when clicking outside
    document.addEventListener('click', function (e) {
        if (!usernameSearchInput.contains(e.target) && !document.getElementById('userSuggestions')?.contains(e.target)) {
            hideSuggestions();
        }
    });

    console.log('🔍 User search functionality initialized');
});
