/**
 * Password visibility toggle functionality
 * Provides a consistent way to show/hide password fields across all pages
 */

// Function to toggle password visibility
function togglePasswordVisibility(inputId) {
    const passwordInput = document.getElementById(inputId);
    const toggleButton = passwordInput?.parentElement?.querySelector('.password-toggle-btn');
    const eyeIcon = toggleButton?.querySelector('.password-eye-icon');

    if (!passwordInput || !toggleButton || !eyeIcon) {
        console.warn(`Password toggle elements not found for input: ${inputId}`);
        return;
    }

    // Toggle the input type between 'password' and 'text'
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';

    // Update the eye icon to reflect current state
    eyeIcon.textContent = isPassword ? '🙈' : '👁️';

    // Update aria-label for accessibility
    toggleButton.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');

    // Add visual feedback with a brief highlight
    toggleButton.classList.add('password-toggle-active');
    setTimeout(() => {
        toggleButton.classList.remove('password-toggle-active');
    }, 150);

    // Focus back on the input field
    passwordInput.focus();

    // Move cursor to the end of the input
    setTimeout(() => {
        const length = passwordInput.value.length;
        passwordInput.setSelectionRange(length, length);
    }, 10);
}

// Initialize password toggles when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
    console.log('🔑 Password toggle functionality initialized');

    // Add keyboard support for password toggles
    document.addEventListener('keydown', function (e) {
        if (e.target.classList.contains('password-toggle-btn')) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.target.click();
            }
        }
    });

    // Initialize all password toggle buttons
    const toggleButtons = document.querySelectorAll('.password-toggle-btn');
    toggleButtons.forEach(button => {
        // Set initial aria-label
        button.setAttribute('aria-label', 'Show password');
        button.setAttribute('tabindex', '0');

        // Add hover effect
        button.addEventListener('mouseenter', function () {
            this.style.opacity = '0.8';
        });

        button.addEventListener('mouseleave', function () {
            this.style.opacity = '1';
        });
    });

    console.log(`✅ Initialized ${toggleButtons.length} password toggle buttons`);
});

// Export for module usage if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { togglePasswordVisibility };
}
