document.getElementById('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const messageDiv = document.getElementById('message');

    const result = authManager.signIn(email, password);
    messageDiv.textContent = result.message;
    messageDiv.style.color = result.success ? 'green' : 'red';

    if (result.success) {
        setTimeout(() => {
            window.location.href = '/';
        }, 1500);
    }
});