// Navigation functions
function viewPost(postId) {
    console.log('Navigating to post:', postId);
    // Add loading state
    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    if (postElement) {
        postElement.style.opacity = '0.7';
        postElement.style.pointerEvents = 'none';
    }
    
    // Navigate to the specific post
    window.location.href = `/discussion-page/${postId}`;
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
