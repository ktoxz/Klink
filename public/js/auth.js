// Auth functions for landing page

function showLoginModal() {
    closeModal('registerModal');
    document.getElementById('loginModal').classList.add('active');
    document.getElementById('loginUsername').focus();
}

function showRegisterModal() {
    closeModal('loginModal');
    document.getElementById('registerModal').classList.add('active');
    document.getElementById('regUsername').focus();
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal on backdrop click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }
});

async function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');

    errorEl.textContent = '';

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            window.location.href = '/dashboard';
        } else {
            errorEl.textContent = data.error || 'Đăng nhập thất bại';
        }
    } catch (error) {
        errorEl.textContent = 'Có lỗi xảy ra, vui lòng thử lại';
    }
}

async function handleRegister(event) {
    event.preventDefault();

    const username = document.getElementById('regUsername').value;
    const displayName = document.getElementById('regDisplayName').value;
    const password = document.getElementById('regPassword').value;
    const passwordConfirm = document.getElementById('regPasswordConfirm').value;
    const errorEl = document.getElementById('registerError');

    errorEl.textContent = '';

    if (password !== passwordConfirm) {
        errorEl.textContent = 'Mật khẩu xác nhận không khớp';
        return;
    }

    if (password.length < 6) {
        errorEl.textContent = 'Mật khẩu phải có ít nhất 6 ký tự';
        return;
    }

    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password, displayName })
        });

        const data = await response.json();

        if (data.success) {
            window.location.href = '/dashboard';
        } else {
            errorEl.textContent = data.error || 'Đăng ký thất bại';
        }
    } catch (error) {
        errorEl.textContent = 'Có lỗi xảy ra, vui lòng thử lại';
    }
}

// Check if user is already logged in
async function checkAuth() {
    try {
        const response = await fetch('/auth/me');
        const data = await response.json();

        if (data.user) {
            window.location.href = '/dashboard';
        }
    } catch (error) {
        // User not logged in, stay on landing page
    }
}

// Check auth on page load
checkAuth();
