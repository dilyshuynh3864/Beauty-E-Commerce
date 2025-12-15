// Check if user is logged in on page load
document.addEventListener('DOMContentLoaded', function () {
    if (authManager.isLoggedIn()) {
        const user = authManager.getCurrentUser();
        console.log('Logged in as:', user.username);
        updateUIForLoggedInUser(user);
    }
});

function updateUIForLoggedInUser(user) {
    const userDisplay = document.getElementById('userDisplay');
    if (userDisplay) {
        userDisplay.textContent = `Welcome, ${user.username}`;
    }

    // Show/hide login/logout buttons
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    if (loginBtn) loginBtn.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'block';
}

function logout() {
    authManager.signOut();
    window.location.href = '/login';
}