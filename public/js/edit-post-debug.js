console.log("🚀 EDIT POST DEBUG - Script loaded");

document.addEventListener("DOMContentLoaded", function () {
    console.log("🚀 EDIT POST DEBUG - DOM ready, initializing...");

    // Wait for auth-status.js to complete AND listen for auth updates
    let authCheckAttempts = 0;
    const maxAuthChecks = 5;

    function waitForAuth() {
        authCheckAttempts++;
        console.log(`🔄 Auth check attempt ${authCheckAttempts}/${maxAuthChecks}`);

        if (window.isUserAuthenticated !== undefined && window.currentUser !== undefined) {
            console.log("✅ Auth status loaded, running debug checks...");
            runDebugChecks();
        } else if (authCheckAttempts < maxAuthChecks) {
            setTimeout(waitForAuth, 500);
        } else {
            console.log("⚠️ Auth status not loaded after max attempts, running debug anyway...");
            runDebugChecks();
        }
    }

    // Also listen for auth status updates
    document.addEventListener('authStatusUpdated', function (e) {
        console.log("🔔 Auth status updated event received:", e.detail);
        runDebugChecks();
    });

    // Start waiting for auth
    setTimeout(waitForAuth, 100);
});

function runDebugChecks() {
    console.log("=== COMPREHENSIVE DEBUG CHECK ===");

    // 1. Check current page
    console.log("📍 Page Info:", {
        pathname: window.location.pathname,
        href: window.location.href,
        isForumPage: window.location.pathname === '/forum'
    });

    // 2. Check authentication status (multiple methods)
    console.log("🔐 Auth Status Check:");
    console.log("  window.isUserAuthenticated:", window.isUserAuthenticated);
    console.log("  window.currentUser:", window.currentUser);

    // Try to get session info from any global variables
    if (typeof sessionUser !== 'undefined') {
        console.log("  sessionUser:", sessionUser);
    }
    if (typeof user !== 'undefined') {
        console.log("  user:", user);
    }

    // 3. Count edit buttons
    const editButtons = document.querySelectorAll('.edit-btn');
    console.log("🔘 Edit Buttons Found:", editButtons.length);

    // 4. Check specific posts and their ownership
    const posts = document.querySelectorAll('.discussion-post');
    console.log("📝 Posts Found:", posts.length);

    posts.forEach((post, index) => {
        const postId = post.getAttribute('data-post-id');
        const userId = post.getAttribute('data-user-id');
        const username = post.querySelector('.username')?.textContent;
        const editBtn = post.querySelector('.edit-btn');

        console.log(`  Post ${index + 1}:`, {
            postId,
            userId,
            username,
            hasEditButton: !!editBtn,
            userMatches: window.currentUser ? (userId === window.currentUser.userId) : 'no auth'
        });

        // For the test post (Mock Test 1 from Eve)
        if (username === '@Eve' || userId === 'U2052') {
            console.log(`  🎯 FOUND EVE'S POST (ID: ${postId}):`, {
                postElement: post,
                hasEditButton: !!editBtn,
                editButton: editBtn,
                currentUserID: window.currentUser?.userId,
                postUserID: userId,
                shouldShowEdit: window.currentUser?.userId === userId
            });

            // If no edit button, check why
            if (!editBtn) {
                console.log("  ❌ No edit button found for Eve's post - checking template conditions...");
                const discussionActions = post.querySelector('.discussion-actions');
                console.log("    .discussion-actions element:", discussionActions);

                // Check what the server rendered
                const postMeta = post.querySelector('.post-meta-right');
                console.log("    .post-meta-right HTML:", postMeta?.innerHTML);
            }
        }
    });

    // 5. Try to manually add edit button for testing
    if (window.currentUser && window.currentUser.userId === 'U2052') {
        console.log("🔧 User is Eve, trying to add edit button manually...");
        const evePost = Array.from(posts).find(post =>
            post.getAttribute('data-user-id') === 'U2052'
        );

        if (evePost && !evePost.querySelector('.edit-btn')) {
            console.log("🔧 Adding manual edit button to Eve's post...");
            addManualEditButton(evePost);
        }
    }

    // 6. Add test function
    window.manualEditTest = function () {
        console.log("🧪 Manual Edit Test - Finding Eve's post...");
        const evePost = document.querySelector('[data-user-id="U2052"]');
        if (evePost) {
            console.log("Found Eve's post, adding edit functionality...");
            addManualEditButton(evePost);
        } else {
            console.log("Eve's post not found");
        }
    };

    console.log("=== DEBUG CHECK COMPLETE ===");
    console.log("🧪 Run 'manualEditTest()' in console to manually add edit button");
}

function addManualEditButton(postElement) {
    const postMetaRight = postElement.querySelector('.post-meta-right');
    if (postMetaRight) {
        // Create discussion actions if it doesn't exist
        let discussionActions = postElement.querySelector('.discussion-actions');
        if (!discussionActions) {
            discussionActions = document.createElement('div');
            discussionActions.className = 'discussion-actions';
            postMetaRight.appendChild(discussionActions);
        }

        // Create edit button
        const editBtn = document.createElement('button');
        editBtn.className = 'action-btn edit-btn';
        editBtn.textContent = 'Edit';
        editBtn.title = 'Edit Post';
        editBtn.setAttribute('data-post-id', postElement.getAttribute('data-post-id'));

        // Add click handler
        editBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            console.log("🎯 Manual edit button clicked!");

            // Simple test - change button style
            this.style.backgroundColor = 'green';
            this.textContent = 'EDIT WORKS!';

            // Try the actual edit functionality
            startSimpleEdit(postElement, this);
        });

        discussionActions.appendChild(editBtn);
        console.log("✅ Manual edit button added!");
    }
}

function startSimpleEdit(postElement, button) {
    console.log("🔧 Starting simple edit mode...");

    const titleElement = postElement.querySelector('.post-title');
    const textElement = postElement.querySelector('.post-text') || postElement.querySelector('.post-text-full');

    if (!titleElement || !textElement) {
        console.error("❌ Required elements not found");
        return;
    }

    const originalTitle = titleElement.textContent.trim();
    const originalText = textElement.textContent.trim();

    console.log("📝 Original content:", { title: originalTitle.substring(0, 30), text: originalText.substring(0, 50) });

    // Replace with inputs
    const titleInput = document.createElement('input');
    titleInput.value = originalTitle;
    titleInput.style.cssText = 'width: 100%; padding: 10px; font-size: 16px; border: 2px solid blue;';

    const textTextarea = document.createElement('textarea');
    textTextarea.value = originalText;
    textTextarea.rows = 5;
    textTextarea.style.cssText = 'width: 100%; padding: 10px; font-size: 14px; border: 2px solid blue; resize: vertical;';

    // Hide originals and show inputs
    titleElement.style.display = 'none';
    textElement.style.display = 'none';

    titleElement.parentNode.insertBefore(titleInput, titleElement);
    textElement.parentNode.insertBefore(textTextarea, textElement);

    // Change button
    button.textContent = 'Save';
    button.style.backgroundColor = 'orange';

    // Add cancel button
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = 'margin-left: 10px; padding: 6px 12px; background: gray; color: white; border: none; border-radius: 4px;';
    cancelBtn.addEventListener('click', function () {
        // Restore original
        titleElement.style.display = 'block';
        textElement.style.display = 'block';
        titleInput.remove();
        textTextarea.remove();
        button.textContent = 'Edit';
        button.style.backgroundColor = '';
        cancelBtn.remove();
        console.log("✅ Edit cancelled");
    });

    button.parentNode.appendChild(cancelBtn);

    // Focus on title
    titleInput.focus();

    console.log("✅ Simple edit mode activated!");
}

console.log("🚀 EDIT POST DEBUG - Script fully loaded");
