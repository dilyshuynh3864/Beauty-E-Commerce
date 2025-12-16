document.getElementById('registerForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const messageDiv = document.getElementById('message');

    if (password !== confirmPassword) {
        messageDiv.textContent = 'Passwords do not match';
        messageDiv.style.color = 'red';
        return;
    }

    const result = authManager.register(username, email, password);
    messageDiv.textContent = result.message;
    messageDiv.style.color = result.success ? 'green' : 'red';

    if (result.success) {
        setTimeout(() => {
            window.location.href = '/login';
        }, 1500);
    }
});