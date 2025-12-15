document.addEventListener("DOMContentLoaded", function () {
    // Load existing vote counts on page load
    loadVoteCounts();

    // Initialize vote buttons based on auth status
    initializeVoteButtons();

    // Use event delegation for better performance and dynamic content
    document.addEventListener('click', function (e) {
        const button = e.target.closest('.vote-btn, .vote-comment');

        if (button && (
            button.textContent.includes("❤️") ||
            button.textContent.includes("🤍") ||
            button.classList.contains("vote-btn") ||
            button.classList.contains("vote-comment")
        )) {
            e.preventDefault();
            e.stopPropagation();
            handleVoteClick(button);
        }
    });

    async function handleVoteClick(button) {
        // Check authentication first
        if (!isUserAuthenticated()) {
            showLoginPromptForVote();
            return;
        }

        // Store original content at the beginning
        const originalContent = button.innerHTML;

        try {
            // Prevent double clicking
            if (button.disabled) return;

            // Get post ID and comment ID
            const postId = button.getAttribute('data-post-id') ||
                button.closest('.discussion-post')?.getAttribute('data-post-id') ||
                button.closest('[data-post-id]')?.getAttribute('data-post-id');

            const commentId = button.getAttribute('data-comment-id');

            if (!postId) {
                console.error('No post ID found for button:', button);
                showNotification('Unable to find post ID', 'error');
                return;
            }

            console.log('Voting on:', {
                postId: postId,
                commentId: commentId,
                type: commentId ? 'comment' : 'post'
            });

            // Show loading state
            const countSpan = button.querySelector('.vote-count');
            if (countSpan) {
                countSpan.textContent = '...';
            }
            button.disabled = true;

            // Determine if currently voted
            const isVoted = button.classList.contains("voted");
            const action = isVoted ? 'unlike' : 'like';

            // Send vote to server
            const response = await fetch('/api/vote', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    postId: parseInt(postId),
                    commentId: commentId || null,
                    action: action
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data.success) {
                // Update button state - NO ANIMATION
                updateVoteButton(button, data.count, data.hasVoted);

                console.log(`Vote ${action} successful for ${data.type} ${data.itemId}:`, data.count);

                // Simple notification without animation
                showNotification(`${data.type} ${action}d successfully!`, 'success');
            } else {
                throw new Error(data.error || 'Vote failed');
            }

        } catch (error) {
            console.error('Vote error:', error);
            showNotification(`Vote failed: ${error.message}`, 'error');

            // Restore original button state
            button.innerHTML = originalContent;
        } finally {
            // Re-enable button
            button.disabled = false;
        }
    }

    async function loadVoteCounts() {
        try {
            // Get post ID from current page
            const postElements = document.querySelectorAll('.discussion-post[data-post-id]');

            for (const postElement of postElements) {
                const postId = postElement.getAttribute('data-post-id');

                if (postId) {
                    console.log('Loading votes for post:', postId);

                    const response = await fetch(`/api/post/${postId}/votes`);
                    if (!response.ok) {
                        console.error('Failed to load votes:', response.status);
                        continue;
                    }

                    const votesData = await response.json();

                    // Update post vote button
                    const postVoteBtn = postElement.querySelector('.vote-btn[data-post-id]');
                    if (postVoteBtn && votesData.post) {
                        updateVoteButton(postVoteBtn, votesData.post.count, votesData.post.hasVoted);
                        console.log('Updated post vote button:', votesData.post);
                    }

                    // Update comment vote buttons
                    Object.keys(votesData.comments || {}).forEach(commentKey => {
                        const commentId = commentKey.replace('comment_', '');
                        const commentVoteBtn = document.querySelector(`[data-comment-id="${commentId}"]`);
                        if (commentVoteBtn && commentVoteBtn.classList.contains('vote-comment')) {
                            const commentData = votesData.comments[commentKey];
                            updateVoteButton(commentVoteBtn, commentData.count, commentData.hasVoted);
                            console.log(`Updated comment ${commentId} vote button:`, commentData);
                        }
                    });
                }
            }
        } catch (error) {
            console.error('Error loading vote counts:', error);
        }
    }

    // Function to initialize vote button for a new post
    window.initializeVoteButton = function (postId) {
        console.log('Initializing vote button for new post:', postId);

        const postElement = document.querySelector(`.discussion-post[data-post-id="${postId}"]`);
        if (!postElement) {
            console.error('Post element not found:', postId);
            return;
        }

        const voteBtn = postElement.querySelector('.vote-btn');
        if (!voteBtn) {
            console.error('Vote button not found for post:', postId);
            return;
        }

        // Ensure the button has the data-post-id attribute
        if (!voteBtn.getAttribute('data-post-id')) {
            voteBtn.setAttribute('data-post-id', postId);
        }

        // Check auth status and update button state
        if (!isUserAuthenticated()) {
            voteBtn.title = "Login to like this post";
        }

        // Initialize with default state (0 votes, not voted)
        updateVoteButton(voteBtn, 0, false);
        console.log('Vote button initialized for post:', postId);
    };

    // Updated updateVoteButton function for consistency
    function updateVoteButton(button, count, hasVoted) {
        // Update vote count
        const heartEmoji = hasVoted ? "❤️" : "🤍";
        button.innerHTML = `${heartEmoji} <span class="vote-count">${count || 0}</span>`;

        // Update button state - consistent styling
        if (hasVoted) {
            button.classList.add("voted");
            button.title = "Click to unlike";
        } else {
            button.classList.remove("voted");
            button.title = "Click to like";
        }
    }

    // Simple notification function - NO ANIMATIONS
    function showNotification(message, type = 'success') {
        // Remove existing notifications
        document.querySelectorAll('.vote-notification').forEach(notif => notif.remove());

        // Create notification element
        const notification = document.createElement('div');
        notification.classList.add('vote-notification', type);
        notification.textContent = message;

        document.body.appendChild(notification);

        // Auto remove after 2 seconds
        setTimeout(() => {
            notification.remove();
        }, 2000);
    }

    // Function to initialize vote buttons based on auth status
    function initializeVoteButtons() {
        const allVoteButtons = document.querySelectorAll('.vote-btn, .vote-comment');

        allVoteButtons.forEach(button => {
            if (!isUserAuthenticated()) {
                button.title = "Login to like this post";
                button.style.cursor = "pointer";
            }
        });
    }

    // Check if user is authenticated
    function isUserAuthenticated() {
        // Use server-provided authentication status
        if (typeof window.isUserAuthenticated !== 'undefined') {
            return window.isUserAuthenticated === true;
        }
        return false;
    }

    // Show login prompt for voting
    function showLoginPromptForVote() {
        if (confirm('You need to be logged in to vote. Would you like to login now?')) {
            // Store current URL to redirect back after login
            sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
            window.location.href = '/login';
        }
    }

    // Make loadVoteCounts available globally for refreshing after new post
    window.refreshVoteCounts = loadVoteCounts;
});