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
    
    // Navigate to the specific post
    window.location.href = `/discussion-page/${postId}`;
}

// Make entire post clickable
document.addEventListener('DOMContentLoaded', function() {
    const posts = document.querySelectorAll('.discussion-post');
    posts.forEach(post => {
        // Make post clickable, but exclude action buttons
        post.addEventListener('click', function(e) {
            // Don't navigate if clicking on action buttons
            if (e.target.closest('.action-btn') || 
                e.target.closest('.vote-btn') || 
                e.target.closest('.comment-btn') || 
                e.target.closest('.share-btn')) {
                return;
            }
            
            const postId = this.getAttribute('data-post-id');
            if (postId) {
                viewPost(postId);
            }
        });
        
        // Add hover effect for better UX
        post.style.cursor = 'pointer';
    });
});
