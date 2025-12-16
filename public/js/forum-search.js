
// Forum Search Functionality
document.addEventListener('DOMContentLoaded', function () {
    const searchInput = document.getElementById('forumSearchInput');
    const searchBtn = document.getElementById('searchBtn');
    const searchClearBtn = document.getElementById('searchClearBtn');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const searchResultsInfo = document.getElementById('searchResultsInfo');
    const searchResultsCount = document.getElementById('searchResultsCount');
    const searchTerm = document.getElementById('searchTerm');
    const postsContainer = document.getElementById('postsContainer');

    let allPosts = [];
    let isSearchActive = false;

    // Initialize: Store all posts for searching
    function initializePosts() {
        const postElements = document.querySelectorAll('.discussion-post');
        allPosts = Array.from(postElements).map(post => {
            return {
                element: post,
                title: post.querySelector('.post-title')?.textContent.toLowerCase() || '',
                content: post.querySelector('.post-text')?.textContent.toLowerCase() || '',
                username: post.querySelector('.username')?.textContent.toLowerCase() || '',
                category: post.getAttribute('data-category') || ''
            };
        });
    }

    // Perform search
    function performSearch(query) {
        if (!query || query.trim() === '') {
            clearSearch();
            return;
        }

        const searchQuery = query.toLowerCase().trim();
        isSearchActive = true;

        let matchCount = 0;

        allPosts.forEach(post => {
            const matchesTitle = post.title.includes(searchQuery);
            const matchesContent = post.content.includes(searchQuery);
            const matchesUsername = post.username.includes(searchQuery);
            const matchesCategory = post.category.includes(searchQuery);

            const isMatch = matchesTitle || matchesContent || matchesUsername || matchesCategory;

            if (isMatch) {
                post.element.style.display = 'block';
                highlightText(post.element, searchQuery);
                matchCount++;
            } else {
                post.element.style.display = 'none';
            }
        });

        // Update search results info
        updateSearchResults(matchCount, searchQuery);

        // Show "no results" message if needed
        if (matchCount === 0) {
            showNoResultsMessage(searchQuery);
        } else {
            hideNoResultsMessage();
        }

        // Show clear button
        searchClearBtn.classList.add('visible');

        // Scroll to top of results
        postsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Highlight search terms in posts
    function highlightText(postElement, query) {
        // Remove previous highlights
        removeHighlights(postElement);

        const title = postElement.querySelector('.post-title');
        const content = postElement.querySelector('.post-text');

        if (title) highlightInElement(title, query);
        if (content) highlightInElement(content, query);
    }

    // Highlight text in specific element
    function highlightInElement(element, query) {
        const text = element.textContent;
        const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
        const highlightedText = text.replace(regex, '<span class="search-highlight">$1</span>');

        if (text !== highlightedText) {
            element.innerHTML = highlightedText;
        }
    }

    // Remove all highlights from post
    function removeHighlights(postElement) {
        const highlights = postElement.querySelectorAll('.search-highlight');
        highlights.forEach(span => {
            const text = span.textContent;
            span.replaceWith(text);
        });
    }

    // Escape special regex characters
    function escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Update search results display
    function updateSearchResults(count, query) {
        searchResultsCount.textContent = count;
        searchTerm.textContent = query;
        searchResultsInfo.classList.add('visible');
    }

    // Clear search
    function clearSearch() {
        isSearchActive = false;
        searchInput.value = '';
        searchClearBtn.classList.remove('visible');
        searchResultsInfo.classList.remove('visible');
        hideNoResultsMessage();

        // Show all posts and remove highlights
        allPosts.forEach(post => {
            post.element.style.display = 'block';
            removeHighlights(post.element);
        });

        // Re-apply any active filters
        if (window.applyFilters && typeof window.applyFilters === 'function') {
            window.applyFilters();
        }
    }

    // Show "no results" message
    function showNoResultsMessage(query) {
        let noResultsDiv = document.querySelector('.no-search-results');

        if (!noResultsDiv) {
            noResultsDiv = document.createElement('div');
            noResultsDiv.className = 'no-search-results';
            noResultsDiv.innerHTML = `
                <div class="search-icon">🔍</div>
                <h3>No Results Found</h3>
                <p>No discussions match your search for "<span class="search-term">${query}</span>"</p>
                <p>Try different keywords or browse all discussions.</p>
            `;

            // Insert after search results info or at the beginning of posts container
            const firstPost = postsContainer.querySelector('.discussion-post');
            if (firstPost) {
                postsContainer.insertBefore(noResultsDiv, firstPost);
            } else {
                postsContainer.appendChild(noResultsDiv);
            }
        } else {
            noResultsDiv.style.display = 'block';
            noResultsDiv.querySelector('.search-term').textContent = query;
        }
    }

    // Hide "no results" message
    function hideNoResultsMessage() {
        const noResultsDiv = document.querySelector('.no-search-results');
        if (noResultsDiv) {
            noResultsDiv.style.display = 'none';
        }
    }

    // Event Listeners
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            performSearch(searchInput.value);
        });
    }

    if (searchInput) {
        // Search on Enter key
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                performSearch(searchInput.value);
            }
        });

        // Real-time search (debounced)
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (searchInput.value.trim() === '') {
                    clearSearch();
                } else if (searchInput.value.length >= 2) {
                    performSearch(searchInput.value);
                }
            }, 300); // Debounce delay
        });
    }

    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', clearSearch);
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', clearSearch);
    }

    // Initialize on page load
    initializePosts();

    // Make clearSearch available globally for filters
    window.clearForumSearch = clearSearch;
    window.isForumSearchActive = () => isSearchActive;

    console.log('✅ Forum search initialized');
});
