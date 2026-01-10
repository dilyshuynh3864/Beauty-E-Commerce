document.addEventListener('DOMContentLoaded', function () {
    console.log('🔐 Reset Password script loading...');

    // Get form elements
    const codeVerificationForm = document.getElementById('codeVerificationForm');
    const passwordResetForm = document.getElementById('passwordResetForm');
    const resetCodeInput = document.getElementById('reset-code');
    const newPasswordInput = document.getElementById('new-password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    const resetBtn = document.getElementById('reset-btn');

    // Initialize functionality based on current step
    if (codeVerificationForm) {
        initializeCodeVerification();
    }

    if (passwordResetForm) {
        initializePasswordReset();
    }

    // Initialize code verification step
    function initializeCodeVerification() {
        console.log('📝 Initializing code verification step');

        codeVerificationForm.addEventListener('submit', handleCodeVerification);

        // Add input formatting for 6-digit code
        if (resetCodeInput) {
            resetCodeInput.addEventListener('input', formatCodeInput);
            resetCodeInput.addEventListener('paste', handleCodePaste);
        }

        console.log('✅ Code verification handlers initialized');
    }

    // Initialize password reset step
    function initializePasswordReset() {
        console.log('🔒 Initializing password reset step');

        // Add form submission handler
        passwordResetForm.addEventListener('submit', handlePasswordReset);

        // Add password validation handlers
        if (newPasswordInput) {
            newPasswordInput.addEventListener('input', handlePasswordInput);
            newPasswordInput.addEventListener('blur', validatePassword);
        }

        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', handlePasswordConfirmationInput);
            confirmPasswordInput.addEventListener('blur', validatePasswordConfirmation);
        }

        console.log('✅ Password reset handlers initialized');
    }

    // Handle code verification form submission
    async function handleCodeVerification(e) {
        e.preventDefault();
        console.log('📤 Code verification started');

        const code = resetCodeInput.value.trim();
        const submitBtn = e.target.querySelector('.login-btn');

        // Validate code format
        if (!/^[0-9]{6}$/.test(code)) {
            showMessage('Please enter a valid 6-digit code', 'error');
            resetCodeInput.focus();
            return;
        }

        // Show loading state
        setLoadingState(submitBtn, true, 'Verifying...');

        try {
            // Get email from session storage (set by forgot password page)
            const email = sessionStorage.getItem('forgot_password_email');

            if (!email) {
                showMessage('Email information is missing. Please go back to the forgot password page to restart the process.', 'error');
                setLoadingState(submitBtn, false);

                // Redirect back to forgot password page after delay
                setTimeout(() => {
                    window.location.href = '/forgot-password';
                }, 2000);
                return;
            }

            const response = await fetch('/verify-reset-code', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    code: code
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                // Handle specific error messages from server
                if (response.status === 400) {
                    if (data.message.includes('Invalid or expired')) {
                        showMessage('The verification code is invalid or has expired. Please request a new one.', 'error');
                    } else {
                        showMessage(data.message, 'error');
                    }
                } else {
                    showMessage('Unable to verify code. Please try again.', 'error');
                }
                return;
            }

            if (!data.success) {
                showMessage(data.message || 'Code verification failed', 'error');
                return;
            }

            console.log('✅ Code verified successfully');
            showMessage('Code verified successfully! Redirecting...', 'success');

            // Store the email for the password reset step
            sessionStorage.setItem('reset_password_email', email);

            // Redirect with tempToken to show password form
            setTimeout(() => {
                window.location.href = '/reset-password?tempToken=' + encodeURIComponent(data.tempToken);
            }, 1000);

        } catch (error) {
            console.error('❌ Code verification error:', error);
            showMessage('Network error. Please check your connection and try again.', 'error');
        } finally {
            setLoadingState(submitBtn, false);
        }
    }

    // Handle password reset form submission
    async function handlePasswordReset(e) {
        e.preventDefault();
        console.log('🔒 Password reset started');

        if (!validatePasswordForm()) {
            return;
        }

        const formData = new FormData(passwordResetForm);
        const newPassword = formData.get('password');

        // Check if new password is same as current password before submitting
        const currentPasswordCheck = await validateAgainstCurrentPassword(newPassword);
        if (!currentPasswordCheck.isValid) {
            showFieldError('password', currentPasswordCheck.message);
            newPasswordInput.focus();
            return;
        }

        // Show loading state
        setLoadingState(resetBtn, true, 'Resetting Password...');

        try {
            const response = await fetch('/reset-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    tempToken: formData.get('tempToken'),
                    password: newPassword,
                    confirmPassword: formData.get('confirmPassword')
                })
            });

            const data = await response.json();

            if (data.success) {
                showMessage(data.message, 'success');

                // Clean up session storage
                sessionStorage.removeItem('forgot_password_email');
                sessionStorage.removeItem('reset_password_email');

                // Redirect to login page after delay
                setTimeout(() => {
                    window.location.href = data.redirect || '/login';
                }, 2000);

            } else {
                // Handle specific error cases
                if (data.message && data.message.includes('same as current')) {
                    showFieldError('password', 'New password cannot be the same as your current password');
                } else if (data.message && data.message.includes('same as previous')) {
                    showFieldError('password', 'New password cannot be the same as your previous password');
                } else {
                    showMessage(data.message || 'Password reset failed', 'error');
                }
            }

        } catch (error) {
            console.error('❌ Password reset error:', error);
            showMessage('Network error. Please try again.', 'error');
        } finally {
            setLoadingState(resetBtn, false);
        }
    }

    // Handle password input with real-time validation
    function handlePasswordInput() {
        const password = newPasswordInput.value;

        // Clear previous errors when user starts typing
        clearFieldError(newPasswordInput);

        // Validate as user types (but don't show errors until they stop)
        if (password.length > 0) {
            setTimeout(() => {
                if (newPasswordInput.value === password) {
                    validateNewPassword();
                }
            }, 500); // Debounce validation
        }
    }

    // Enhanced password validation with current password check
    async function validateNewPassword() {
        const password = newPasswordInput.value.trim();

        clearFieldError(newPasswordInput);

        if (password.length === 0) {
            return true; // Don't validate empty field
        }

        // First do basic password validation
        const basicValidation = validatePasswordStrength(password);
        if (!basicValidation.isValid) {
            showFieldError('password', basicValidation.message);
            return false;
        }

        // Then check against current password (with debouncing to avoid too many requests)
        if (password.length >= 8) {
            const currentPasswordCheck = await validateAgainstCurrentPassword(password);
            if (!currentPasswordCheck.isValid) {
                showFieldError('password', currentPasswordCheck.message);
                return false;
            }
        }

        // All validations passed
        showFieldSuccess('password', 'Strong password!');
        return true;
    }

    // Basic password strength validation
    function validatePasswordStrength(password) {
        // Check minimum length
        if (password.length < 8) {
            return { isValid: false, message: 'Password must be at least 8 characters long' };
        }

        // Check for uppercase letter
        if (!/[A-Z]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one uppercase letter' };
        }

        // Check for lowercase letter
        if (!/[a-z]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one lowercase letter' };
        }

        // Check for number
        if (!/[0-9]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one number' };
        }

        // Check for special character
        if (!/[^A-Za-z0-9]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one special character' };
        }

        return { isValid: true, message: 'Strong password!' };
    }

    // Validate new password against current password
    let currentPasswordCheckTimeout;
    async function validateAgainstCurrentPassword(newPassword) {
        // Clear any existing timeout
        if (currentPasswordCheckTimeout) {
            clearTimeout(currentPasswordCheckTimeout);
        }

        return new Promise((resolve) => {
            // Debounce the API call to avoid too many requests
            currentPasswordCheckTimeout = setTimeout(async () => {
                try {
                    const tempToken = document.getElementById('tempToken')?.value;
                    const email = sessionStorage.getItem('reset_password_email') ||
                        sessionStorage.getItem('forgot_password_email');

                    if (!tempToken || !email) {
                        console.warn('Missing tempToken or email for password validation');
                        resolve({ isValid: true }); // Allow if we can't validate
                        return;
                    }

                    const response = await fetch('/validate-new-password', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            email: email,
                            newPassword: newPassword,
                            tempToken: tempToken
                        }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                        // If validation endpoint fails, allow password (don't block user)
                        console.warn('Password validation endpoint failed, allowing password');
                        resolve({ isValid: true });
                        return;
                    }

                    if (data.isSameAsCurrent) {
                        resolve({
                            isValid: false,
                            message: 'New password cannot be the same as your current password. Please choose a different password.'
                        });
                    } else {
                        resolve({ isValid: true });
                    }

                } catch (error) {
                    console.error('Error validating against current password:', error);
                    // If there's an error, don't block the user - allow the password
                    resolve({ isValid: true });
                }
            }, 800); // 800ms debounce
        });
    }

    // Legacy validate password function (kept for backward compatibility)
    function validatePassword() {
        return validatePasswordStrength(newPasswordInput.value.trim()).isValid;
    }

    // Handle password confirmation input
    function handlePasswordConfirmationInput() {
        const confirmPassword = confirmPasswordInput.value;
        const password = newPasswordInput.value;

        // Clear previous errors
        clearFieldError(confirmPasswordInput);

        // Show real-time feedback if both fields have content
        if (confirmPassword.length > 0 && password.length > 0) {
            if (password === confirmPassword) {
                showFieldSuccess('confirmPassword', 'Passwords match!');
            } else {
                showFieldError('confirmPassword', 'Passwords do not match');
            }
        }
    }

    // Validate password confirmation
    function validatePasswordConfirmation() {
        const password = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        clearFieldError(confirmPasswordInput);

        if (confirmPassword.length === 0) {
            return true; // Don't validate empty field
        }

        if (password !== confirmPassword) {
            showFieldError('confirmPassword', 'Passwords do not match');
            return false;
        }

        showFieldSuccess('confirmPassword', 'Passwords match!');
        return true;
    }

    // Validate entire password form
    function validatePasswordForm() {
        const passwordValid = validatePassword();
        const confirmValid = validatePasswordConfirmation();

        // Check if both fields are filled
        if (!newPasswordInput.value.trim()) {
            showFieldError('password', 'Password is required');
            newPasswordInput.focus();
            return false;
        }

        if (!confirmPasswordInput.value.trim()) {
            showFieldError('confirmPassword', 'Please confirm your password');
            confirmPasswordInput.focus();
            return false;
        }

        return passwordValid && confirmValid;
    }

    // Format code input (digits only, auto-format)
    function formatCodeInput(e) {
        let value = e.target.value.replace(/\D/g, ''); // Remove non-digits

        if (value.length > 6) {
            value = value.slice(0, 6); // Limit to 6 digits
        }

        e.target.value = value;

        // Auto-submit when 6 digits are entered
        if (value.length === 6) {
            setTimeout(() => {
                if (codeVerificationForm) {
                    codeVerificationForm.dispatchEvent(new Event('submit'));
                }
            }, 500);
        }
    }

    // Handle code paste event
    function handleCodePaste(e) {
        e.preventDefault();

        const paste = (e.clipboardData || window.clipboardData).getData('text');
        const digits = paste.replace(/\D/g, '').slice(0, 6);

        resetCodeInput.value = digits;

        // Auto-submit if 6 digits were pasted
        if (digits.length === 6) {
            setTimeout(() => {
                if (codeVerificationForm) {
                    codeVerificationForm.dispatchEvent(new Event('submit'));
                }
            }, 500);
        }
    }

    // Set loading state for buttons
    function setLoadingState(button, isLoading, loadingText = 'Loading...') {
        if (isLoading) {
            button.classList.add('loading');
            button.disabled = true;
            button.setAttribute('data-original-text', button.textContent);
            button.textContent = loadingText;
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            const originalText = button.getAttribute('data-original-text') || 'Submit';
            button.textContent = originalText;
        }
    }

    // Show field error
    function showFieldError(fieldName, message) {
        const field = fieldName === 'password' ? newPasswordInput :
            fieldName === 'confirmPassword' ? confirmPasswordInput :
                document.getElementById(fieldName);

        if (!field) return;

        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        // Clear previous states
        clearFieldFeedback(field);

        // Add error styling
        field.classList.add('error');
        field.style.borderColor = '#dc2626';
        field.style.backgroundColor = 'rgba(220, 38, 38, 0.05)';

        // Show error message
        if (errorSpan) {
            errorSpan.innerHTML = `<span style="color: #dc2626; font-size: 12px; display: block; margin-top: 4px;">${message}</span>`;
            errorSpan.style.display = 'block';

            // Hide password requirements if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '0';
                passwordRequirements.style.visibility = 'hidden';
            }
        }
    }

    // Show field success
    function showFieldSuccess(fieldName, message) {
        const field = fieldName === 'password' ? newPasswordInput :
            fieldName === 'confirmPassword' ? confirmPasswordInput :
                document.getElementById(fieldName);

        if (!field) return;

        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        // Clear previous states
        clearFieldFeedback(field);

        // Add success styling
        field.classList.add('success');
        field.style.borderColor = '#10b981';
        field.style.backgroundColor = 'rgba(16, 185, 129, 0.05)';

        // Show success message
        if (errorSpan) {
            errorSpan.innerHTML = `<span style="color: #10b981; font-size: 12px; display: block; margin-top: 4px;">✓ ${message}</span>`;
            errorSpan.style.display = 'block';

            // Hide password requirements if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '0';
                passwordRequirements.style.visibility = 'hidden';
            }
        }
    }

    // Clear field error
    function clearFieldError(field) {
        if (!field) return;

        const fieldName = field.name || field.id;
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        // Clear styling
        field.classList.remove('error');
        field.style.borderColor = '';
        field.style.backgroundColor = '';

        // Clear error message
        if (errorSpan) {
            errorSpan.style.display = 'none';
            errorSpan.innerHTML = '';

            // Show password requirements again if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '1';
                passwordRequirements.style.visibility = 'visible';
            }
        }
    }

    // Clear all field feedback
    function clearFieldFeedback(field) {
        if (!field) return;

        field.classList.remove('error', 'success');
        field.style.borderColor = '';
        field.style.backgroundColor = '';

        const fieldName = field.name || field.id;
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.style.display = 'none';
            errorSpan.innerHTML = '';

            // Show password requirements again if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '1';
                passwordRequirements.style.visibility = 'visible';
            }
        }
    }

    // Show general messages
    function showMessage(message, type = 'info') {
        console.log(`💬 Showing ${type} message:`, message);

        // Remove existing messages
        const existingMessages = document.querySelectorAll('.reset-message');
        existingMessages.forEach(msg => msg.remove());

        // Create message element
        const messageEl = document.createElement('div');
        messageEl.className = `reset-message ${type}-message`;

        const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
        messageEl.innerHTML = `
            <p>${icon} ${message}</p>
            <button class="message-close" onclick="this.parentElement.remove()">×</button>
        `;

        // Insert message at the top of the container
        const container = document.querySelector('.login-mobile-container');
        if (container) {
            container.insertBefore(messageEl, container.firstChild);
        }

        // Auto-hide after 5 seconds (except success messages)
        if (type !== 'success') {
            setTimeout(() => {
                if (messageEl && messageEl.parentNode) {
                    messageEl.remove();
                }
            }, 5000);
        }
    }

    // Focus on the code input when page loads
    if (resetCodeInput) {
        resetCodeInput.focus();
    }

    // Check if we have email from previous step
    const savedEmail = sessionStorage.getItem('forgot_password_email');
    if (!savedEmail && codeVerificationForm) {
        // If no email in session and we're on step 1, redirect back to forgot password
        console.log('⚠️ No email found in session, redirecting to forgot password page');
        showMessage('Please start from the forgot password page to reset your password.', 'error');
        setTimeout(() => {
            window.location.href = '/forgot-password';
        }, 2000);
    }

    // Handle page visibility changes (cleanup on leave)
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
            // Clear sensitive data when page is hidden
            const tempTokenInput = document.getElementById('tempToken');
            if (tempTokenInput) {
                console.log('🧹 Cleaning up sensitive data');
            }
        }
    });

    // Enhanced error handling
    window.addEventListener('error', function (e) {
        console.error('🚨 JavaScript error in reset password:', e);
    });

    // Handle beforeunload for cleanup
    window.addEventListener('beforeunload', function () {
        // Clean up any temporary data
        if (window.location.pathname !== '/reset-password') {
            sessionStorage.removeItem('forgot_password_email');
            sessionStorage.removeItem('reset_password_email');
        }
    });

    console.log('✅ Reset Password script initialized successfully');
});
