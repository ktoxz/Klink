// Dashboard Page JavaScript

// Page-specific init
function pageInit() {
    loadStats();
    loadTopicsQuickView();
    loadSettingsData();
}

// Page-specific reload
function pageReload() {
    loadStats();
    loadTopicsQuickView();
}

// Load stats
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        const stats = data.stats;

        document.getElementById('statLinks').textContent = stats.totalLinks;
        document.getElementById('statPages').textContent = stats.totalPages;
        document.getElementById('statTopics').textContent = stats.totalTopics;
        document.getElementById('statClicks').textContent = stats.totalClicks;

        // Render recent links
        renderRecentLinks(stats.recentLinks || []);
    } catch (error) {
        console.error('Stats error:', error);
    }
}

// Render recent links
function renderRecentLinks(links) {
    const container = document.getElementById('recentLinks');

    if (links.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--gray-500);">
                <p>Chưa có link nào</p>
                <button class="btn btn-sm btn-primary" style="margin-top: 0.5rem;" onclick="showAddLinkModal()">+ Thêm Link</button>
            </div>
        `;
        return;
    }

    container.innerHTML = links.slice(0, 6).map(link => `
        <div class="recent-link-item" onclick="openLink('${escapeHtml(link.url)}')">
            <div class="recent-link-favicon">
                ${link.favicon
            ? `<img src="${link.favicon}" alt="" onerror="this.parentElement.innerHTML='🔗'">`
            : '🔗'}
            </div>
            <div class="recent-link-info">
                <div class="recent-link-title">${escapeHtml(link.title)}</div>
                <div class="recent-link-url">${escapeHtml(truncateUrl(link.url, 40))}</div>
            </div>
            <div class="recent-link-date">${formatDate(link.created_at)}</div>
        </div>
    `).join('');
}

// Load topics quick view
function loadTopicsQuickView() {
    const container = document.getElementById('topicsQuickView');
    if (!container) return;

    if (topics.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: var(--gray-500);">
                <p style="margin-bottom: 0.75rem;">Chưa có topic nào</p>
                <button class="btn btn-sm btn-primary" onclick="showAddTopicModal()">+ Tạo Topic</button>
            </div>
        `;
        return;
    }

    container.innerHTML = topics.slice(0, 12).map(topic => `
        <a href="/links?topic=${topic.id}" class="quick-topic-chip">
            <span class="quick-topic-dot" style="background: ${topic.color};"></span>
            <span class="quick-topic-name">${escapeHtml(topic.name)}</span>
            <span class="quick-topic-count">${topic.link_count || 0}</span>
        </a>
    `).join('');
}

// Settings Modal
function showSettingsModal() {
    loadSettingsData();
    showModal('settingsModal');
}

function showSettingsTab(tabName) {
    document.querySelectorAll('.settings-tab').forEach(tab => {
        tab.classList.toggle('active', tab.textContent.toLowerCase().includes(tabName.substring(0, 4)));
    });
    document.querySelectorAll('.settings-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`settings${tabName.charAt(0).toUpperCase() + tabName.slice(1)}Tab`).classList.add('active');
}

function selectProfileColor(color) {
    document.getElementById('settingsCoverColor').value = color;
    document.querySelectorAll('#settingsAppearanceTab .color-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.color === color);
    });
}

function selectTheme(theme) {
    document.querySelectorAll('.theme-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.theme === theme);
    });
}

function loadSettingsData() {
    document.getElementById('settingsDisplayName').value = currentUser.displayName || '';

    const settingsBio = document.getElementById('settingsBio');
    const settingsAvatarUrl = document.getElementById('settingsAvatarUrl');
    const settingsCoverColor = document.getElementById('settingsCoverColor');
    const settingsPublic = document.getElementById('settingsPublic');
    const settingsReadme = document.getElementById('settingsReadme');

    if (settingsBio) settingsBio.value = currentUser.bio || '';
    if (settingsAvatarUrl) settingsAvatarUrl.value = currentUser.avatarUrl || '';
    if (settingsCoverColor) settingsCoverColor.value = currentUser.coverColor || '#6366f1';
    if (settingsPublic) settingsPublic.checked = currentUser.isPublic;
    if (settingsReadme) settingsReadme.value = currentUser.readme || '';

    // Load social links
    const socialLinks = typeof currentUser.socialLinks === 'string'
        ? JSON.parse(currentUser.socialLinks || '{}')
        : (currentUser.socialLinks || {});

    const socialWebsite = document.getElementById('socialWebsite');
    if (socialWebsite) {
        socialWebsite.value = socialLinks.website || '';
        document.getElementById('socialFacebook').value = socialLinks.facebook || '';
        document.getElementById('socialYoutube').value = socialLinks.youtube || '';
        document.getElementById('socialTwitter').value = socialLinks.twitter || '';
        document.getElementById('socialInstagram').value = socialLinks.instagram || '';
        document.getElementById('socialLinkedin').value = socialLinks.linkedin || '';
        document.getElementById('socialGithub').value = socialLinks.github || '';
        document.getElementById('socialTiktok').value = socialLinks.tiktok || '';
        document.getElementById('socialDiscord').value = socialLinks.discord || '';
        document.getElementById('socialTelegram').value = socialLinks.telegram || '';
        document.getElementById('socialEmail').value = socialLinks.email || '';
    }

    // Select current theme
    const currentTheme = currentUser.theme || 'default';
    document.querySelectorAll('.theme-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.theme === currentTheme);
    });

    // Select current color
    selectProfileColor(currentUser.coverColor || '#6366f1');
}

// Save settings
async function saveSettings() {
    const socialLinks = {
        website: document.getElementById('socialWebsite')?.value || '',
        facebook: document.getElementById('socialFacebook')?.value || '',
        youtube: document.getElementById('socialYoutube')?.value || '',
        twitter: document.getElementById('socialTwitter')?.value || '',
        instagram: document.getElementById('socialInstagram')?.value || '',
        linkedin: document.getElementById('socialLinkedin')?.value || '',
        github: document.getElementById('socialGithub')?.value || '',
        tiktok: document.getElementById('socialTiktok')?.value || '',
        discord: document.getElementById('socialDiscord')?.value || '',
        telegram: document.getElementById('socialTelegram')?.value || '',
        email: document.getElementById('socialEmail')?.value || ''
    };

    const selectedTheme = document.querySelector('.theme-option.selected')?.dataset.theme || 'default';

    const data = {
        displayName: document.getElementById('settingsDisplayName').value,
        bio: document.getElementById('settingsBio')?.value || '',
        readme: document.getElementById('settingsReadme')?.value || '',
        avatarUrl: document.getElementById('settingsAvatarUrl')?.value || '',
        coverColor: document.getElementById('settingsCoverColor')?.value || '#6366f1',
        theme: selectedTheme,
        socialLinks: JSON.stringify(socialLinks),
        isPublic: document.getElementById('settingsPublic').checked
    };

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;

    if (currentPassword && newPassword) {
        if (newPassword !== confirmPassword) {
            showToast('Mật khẩu xác nhận không khớp', 'error');
            return;
        }
        data.currentPassword = currentPassword;
        data.newPassword = newPassword;
    }

    try {
        const response = await fetch('/auth/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Đã lưu cài đặt', 'success');
            closeModal('settingsModal');

            // Update current user
            currentUser.displayName = data.displayName;
            currentUser.isPublic = data.isPublic;
            currentUser.bio = data.bio;
            currentUser.avatarUrl = data.avatarUrl;
            currentUser.coverColor = data.coverColor;
            currentUser.theme = data.theme;
            currentUser.socialLinks = socialLinks;
            updateUserInfo();

            // Clear password fields
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            if (document.getElementById('confirmPassword')) {
                document.getElementById('confirmPassword').value = '';
            }
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}
