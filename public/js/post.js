function makePostsClickable() {
    const discussionPosts = document.querySelectorAll('.discussion-post');

    discussionPosts.forEach(post => {
        // Add cursor pointer style
        post.style.cursor = 'pointer';
        post.style.transition = 'all 0.3s ease';

        // Remove existing event listeners
        post.removeEventListener('mouseenter', handlePostMouseEnter);
        post.removeEventListener('mouseleave', handlePostMouseLeave);
        post.removeEventListener('click', handlePostClick);
        post.removeEventListener('mousedown', handlePostMouseDown);
        post.removeEventListener('mouseup', handlePostMouseUp);

        // Add hover effects
        post.addEventListener('mouseenter', handlePostMouseEnter);
        post.addEventListener('mouseleave', handlePostMouseLeave);

        // Add click event to navigate to discussion page
        post.addEventListener('click', handlePostClick);

        // Add press feedback
        post.addEventListener('mousedown', handlePostMouseDown);
        post.addEventListener('mouseup', handlePostMouseUp);
    });
}

function handlePostMouseEnter(e) {
    const post = e.currentTarget;
    post.style.transform = 'translateY(-2px)';
    post.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.15)';
    post.style.borderColor = 'var(--dark-pink)';
}

function handlePostMouseLeave(e) {
    const post = e.currentTarget;
    post.style.transform = 'translateY(0)';
    post.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
    post.style.borderColor = 'var(--hd-color)';
}

function handlePostClick(e) {
    // Prevent navigation if clicking on buttons or interactive elements
    if (e.target.matches('.action-btn, .vote-btn, .comment-btn, button, a, input')) {
        return;
    }

    // Prevent navigation if clicking inside action containers
    if (e.target.closest('.discussion-actions, .post-actions, .filter-section')) {
        return;
    }

    // Add click animation
    const post = e.currentTarget;
    post.style.transform = 'translateY(0) scale(0.98)';

    // Get post ID from data attribute
    const postId = post.getAttribute('data-post-id') || '1';
    console.log('Navigating to post:', postId);

    // Navigate to discussion page with a slight delay for animation
    setTimeout(() => {
        // Try the correct route based on your setup
        window.location.href = '/discussion-page';  // Make sure this route exists in index.js

        // Alternative: If you want dynamic routes
        // window.location.href = `/forum/post/${postId}`;
    }, 100);
}

function handlePostMouseDown(e) {
    if (!e.target.matches('.action-btn, .vote-btn, .comment-btn, button, a, input')) {
        const post = e.currentTarget;
        post.style.transform = 'translateY(0) scale(0.98)';
    }
}

function handlePostMouseUp(e) {
    if (!e.target.matches('.action-btn, .vote-btn, .comment-btn, button, a, input')) {
        const post = e.currentTarget;
        post.style.transform = 'translateY(-2px) scale(1)';
    }
}
