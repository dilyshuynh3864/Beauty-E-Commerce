document.addEventListener('DOMContentLoaded', function () {
    console.log('🔐 Forgot Password script loading...');

    // Get form elements
    const form = document.getElementById('requestCodeForm');
    const emailInput = document.getElementById('reset-email');
    const submitBtn = document.getElementById('send-code-btn');
    const successMessage = document.querySelector('.success-message');

    // Email checking variables
    let emailTimeout = null;
    let lastCheckedEmail = '';
    let isEmailValid = false;

    // Initialize functionality
    if (form) {
        initializeForm();
    }

    if (successMessage) {
        initializeAutoRedirect();
    }

    // Initialize form handling
    function initializeForm() {
        // Add form submission handler
        form.addEventListener('submit', handleFormSubmission);

        // Add email validation and checking
        if (emailInput) {
            emailInput.addEventListener('input', handleEmailInput);
            emailInput.addEventListener('blur', handleEmailBlur);
        }

        // Add enter key handler
        form.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (validateForm()) {
                    form.submit();
                }
            }
        });

        console.log('✅ Form handlers initialized');
    }

    // Handle email input with debouncing
    function handleEmailInput() {
        const email = emailInput.value.trim();

        // Clear previous timeout
        if (emailTimeout) {
            clearTimeout(emailTimeout);
        }

        // Clear previous feedback
        clearFieldFeedback(emailInput);
        isEmailValid = false;
        updateSubmitButton();

        if (email.length === 0) {
            return; // Don't validate empty field
        }

        // Basic format validation first
        if (!isValidEmailFormat(email)) {
            showFieldError(emailInput, 'Please enter a valid email address');
            return;
        }

        // Don't check the same email again
        if (email === lastCheckedEmail) {
            return;
        }

        // Show checking state
        showFieldLoading(emailInput, 'Checking email...');

        // Debounce the API call
        emailTimeout = setTimeout(() => {
            checkEmailExists(email);
        }, 800); // Wait 800ms after user stops typing
    }

    // Handle email blur event
    function handleEmailBlur() {
        const email = emailInput.value.trim();
        if (email && email !== lastCheckedEmail) {
            // Clear timeout and check immediately on blur
            if (emailTimeout) {
                clearTimeout(emailTimeout);
            }
            if (isValidEmailFormat(email)) {
                showFieldLoading(emailInput, 'Checking email...');
                checkEmailExists(email);
            }
        }
    }

    // Check if email exists in database
    function checkEmailExists(email) {
        fetch(`/api/check-email?email=${encodeURIComponent(email)}`)
            .then(response => response.json())
            .then(data => {
                lastCheckedEmail = email;
                clearFieldLoading(emailInput);

                if (data.exists) {
                    showFieldSuccess(emailInput, data.message);
                    isEmailValid = true;
                } else {
                    showFieldError(emailInput, data.message);
                    isEmailValid = false;

                    // Show helpful suggestion
                    showEmailSuggestion(emailInput);
                }

                updateSubmitButton();
            })
            .catch(error => {
                console.error('Error checking email:', error);
                clearFieldLoading(emailInput);
                showFieldError(emailInput, 'Unable to verify email. Please try again.');
                isEmailValid = false;
                updateSubmitButton();
            });
    }

    // Show email suggestion for unregistered emails
    function showEmailSuggestion(field) {
        const existingHelp = field.parentNode.querySelector('.email-help');
        if (existingHelp) {
            existingHelp.remove();
        }

        const helpDiv = document.createElement('div');
        helpDiv.className = 'email-help';
        helpDiv.innerHTML = `
            <div style="margin-top: 8px; padding: 12px; background: #e3f2fd; border-radius: 6px; border-left: 3px solid #2196f3;">
                <p style="margin: 0 0 8px 0; font-weight: 600; color: #1565c0; font-size: 13px;">
                    📧 Email not found
                </p>
                <div style="color: #1976d2; font-size: 12px; line-height: 1.4;">
                    <div>• Double-check your email spelling</div>
                    <div>• Try a different email address</div>
                    <div>• <a href="/create-account" style="color: var(--dark-pink, #d9756b); font-weight: 600;">Create a new account</a></div>
                </div>
            </div>
        `;

        field.parentNode.appendChild(helpDiv);
    }

    // Update submit button state
    function updateSubmitButton() {
        const email = emailInput.value.trim();
        const hasEmail = email.length > 0;
        const formatValid = isValidEmailFormat(email);

        if (hasEmail && formatValid && isEmailValid) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send 6-digit Code';
        } else {
            submitBtn.disabled = true;
            if (!hasEmail) {
                submitBtn.textContent = 'Enter your email address';
            } else if (!formatValid) {
                submitBtn.textContent = 'Invalid email format';
            } else if (!isEmailValid) {
                submitBtn.textContent = 'Email not registered';
            }
        }
    }

    // Handle form submission
    function handleFormSubmission(e) {
        console.log('📤 Form submission started');

        if (!validateForm()) {
            e.preventDefault();
            return false;
        }

        // Add loading state to button
        setLoadingState(true);

        // Store the email for potential retry
        const email = emailInput.value.trim();
        sessionStorage.setItem('forgot_password_email', email);

        console.log('📧 Submitting forgot password request for:', email);
    }

    // Validate email format
    function isValidEmailFormat(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Validate entire form
    function validateForm() {
        const email = emailInput.value.trim();

        if (!email) {
            showFieldError(emailInput, 'Email address is required');
            emailInput.focus();
            return false;
        }

        if (!isValidEmailFormat(email)) {
            showFieldError(emailInput, 'Please enter a valid email address');
            emailInput.focus();
            return false;
        }

        if (!isEmailValid) {
            showFieldError(emailInput, 'Email is not registered in our system');
            emailInput.focus();
            return false;
        }

        return true;
    }

    // Set loading state for submit button
    function setLoadingState(loading) {
        if (loading) {
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;
            submitBtn.setAttribute('data-original-text', submitBtn.textContent);
            submitBtn.textContent = 'Sending Code...';
        } else {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
            const originalText = submitBtn.getAttribute('data-original-text') || 'Send 6-digit Code';
            submitBtn.textContent = originalText;
        }
    }

    // Show field loading state
    function showFieldLoading(field, message) {
        clearFieldFeedback(field);

        field.style.borderColor = '#17a2b8';
        field.style.backgroundColor = 'rgba(23, 162, 184, 0.05)';

        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'field-loading';
        loadingDiv.style.cssText = `
            color: #17a2b8;
            font-size: 12px;
            margin-top: 4px;
            display: block;
            font-weight: 500;
        `;
        loadingDiv.innerHTML = `<span style="display: inline-block; animation: spin 1s linear infinite;">⏳</span> ${message}`;

        field.parentNode.appendChild(loadingDiv);
    }

    // Clear field loading state
    function clearFieldLoading(field) {
        field.style.borderColor = '';
        field.style.backgroundColor = '';

        const loadingDiv = field.parentNode.querySelector('.field-loading');
        if (loadingDiv) {
            loadingDiv.remove();
        }
    }

    // Show field error
    function showFieldError(field, message) {
        clearFieldFeedback(field);

        field.classList.add('error');
        field.style.borderColor = '#dc2626';
        field.style.backgroundColor = 'rgba(220, 38, 38, 0.05)';

        const errorDiv = document.createElement('div');
        errorDiv.className = 'field-error';
        errorDiv.style.cssText = `
            color: #dc2626;
            font-size: 12px;
            margin-top: 4px;
            display: block;
            font-weight: 500;
        `;
        errorDiv.textContent = message;

        field.parentNode.appendChild(errorDiv);
    }

    // Show field success
    function showFieldSuccess(field, message) {
        clearFieldFeedback(field);

        field.classList.add('success');
        field.style.borderColor = '#10b981';
        field.style.backgroundColor = 'rgba(16, 185, 129, 0.05)';

        const successDiv = document.createElement('div');
        successDiv.className = 'field-success';
        successDiv.style.cssText = `
            color: #10b981;
            font-size: 12px;
            margin-top: 4px;
            display: block;
            font-weight: 500;
        `;
        successDiv.textContent = '✓ ' + message;

        field.parentNode.appendChild(successDiv);
    }

    // Clear all field feedback
    function clearFieldFeedback(field) {
        field.classList.remove('error', 'success');
        field.style.borderColor = '';
        field.style.backgroundColor = '';

        const feedbackElements = field.parentNode.querySelectorAll('.field-error, .field-success, .field-loading, .email-help');
        feedbackElements.forEach(element => element.remove());
    }

    // Initialize auto-redirect functionality
    function initializeAutoRedirect() {
        console.log('⏱️ Setting up auto-redirect');

        let countdown = 3; // 3 seconds countdown for faster transition
        const continueLink = successMessage.querySelector('.continue-link');

        // Create countdown display
        const countdownDiv = document.createElement('div');
        countdownDiv.className = 'redirect-counter';
        countdownDiv.innerHTML = `
            <p>
                <span class="icon">⏱️</span>
                Redirecting to reset password page in <span class="countdown">${countdown}</span> seconds...
            </p>
        `;

        if (continueLink) {
            successMessage.insertBefore(countdownDiv, continueLink);
        } else {
            successMessage.appendChild(countdownDiv);
        }

        // Update countdown every second
        const countdownInterval = setInterval(() => {
            countdown--;
            const countdownSpan = countdownDiv.querySelector('.countdown');
            if (countdownSpan) {
                countdownSpan.textContent = countdown;
            }

            if (countdown <= 0) {
                clearInterval(countdownInterval);
                redirectToResetPage();
            }
        }, 1000);

        // Allow manual navigation
        if (continueLink) {
            continueLink.addEventListener('click', function (e) {
                e.preventDefault();
                clearInterval(countdownInterval);
                redirectToResetPage();
            });
        }

        // Cancel auto-redirect if user interacts with the page
        const cancelAutoRedirect = () => {
            clearInterval(countdownInterval);
            countdownDiv.style.display = 'none';
            console.log('🚫 Auto-redirect cancelled by user interaction');
        };

        // Cancel on any user interaction
        document.addEventListener('click', cancelAutoRedirect, { once: true });
        document.addEventListener('keydown', cancelAutoRedirect, { once: true });
        document.addEventListener('scroll', cancelAutoRedirect, { once: true });
    }

    // Redirect to reset password page
    function redirectToResetPage() {
        console.log('🔄 Redirecting to reset password page');

        // Add loading state to the page
        document.body.style.opacity = '0.7';
        document.body.style.pointerEvents = 'none';

        // Smooth redirect
        setTimeout(() => {
            window.location.href = '/reset-password';
        }, 300);
    }

    // Enhanced error handling for failed requests
    window.addEventListener('error', function (e) {
        console.error('🚨 JavaScript error:', e);
        setLoadingState(false);
    });

    // Handle back button to restore form state
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
            setLoadingState(false);

            // Restore email from session storage
            const savedEmail = sessionStorage.getItem('forgot_password_email');
            if (savedEmail && emailInput && !emailInput.value) {
                emailInput.value = savedEmail;
                // Trigger email check for restored email
                handleEmailInput();
            }
        }
    });

    // Initialize submit button state
    updateSubmitButton();

    // Clean up session storage when leaving page
    window.addEventListener('beforeunload', function () {
        // Keep the email for potential page reload, but clean it up after redirect
        setTimeout(() => {
            sessionStorage.removeItem('forgot_password_email');
        }, 5000);
    });

    console.log('✅ Forgot Password script initialized successfully');
});
