// Common JavaScript - Shared across all pages

let currentUser = null;
let pages = [];
let topics = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Auth check
async function checkAuth() {
    try {
        const response = await fetch('/auth/me');
        const data = await response.json();

        if (!data.user) {
            window.location.href = '/';
            return;
        }

        currentUser = data.user;
        updateUserInfo();
        await loadCommonData(); // Wait for data to load, pageInit called inside
    } catch (error) {
        window.location.href = '/';
    }
}

function updateUserInfo() {
    const userName = document.getElementById('userName');
    const userUsername = document.getElementById('userUsername');
    const userAvatar = document.getElementById('userAvatar');
    const profileLink = document.getElementById('profileLink');
    const welcomeName = document.getElementById('welcomeName');
    const welcomeProfileLink = document.getElementById('welcomeProfileLink');

    if (userName) userName.textContent = currentUser.displayName || currentUser.username;
    if (userUsername) userUsername.textContent = '@' + currentUser.username;
    if (userAvatar) userAvatar.textContent = (currentUser.displayName || currentUser.username).charAt(0).toUpperCase();
    if (profileLink) profileLink.href = '/u/' + currentUser.username;
    if (welcomeName) welcomeName.textContent = currentUser.displayName || currentUser.username;
    if (welcomeProfileLink) welcomeProfileLink.href = '/u/' + currentUser.username;
}

// Load common data
async function loadCommonData() {
    await Promise.all([
        loadPages(),
        loadTopics()
    ]);

    // Call page-specific init after data is loaded
    if (typeof pageInit === 'function') {
        pageInit();
    }
}

// Load pages
async function loadPages() {
    try {
        const response = await fetch('/api/pages');
        const data = await response.json();
        pages = data.pages || [];
        renderPagesList();
        renderPagesSelect();
    } catch (error) {
        showToast('Không thể tải danh sách trang', 'error');
    }
}

// Load topics
async function loadTopics() {
    try {
        const response = await fetch('/api/topics');
        const data = await response.json();
        topics = data.topics || [];
        renderTopicsSelect();
    } catch (error) {
        showToast('Không thể tải danh sách topics', 'error');
    }
}

// Render pages list in sidebar
function renderPagesList() {
    const container = document.getElementById('pagesList');
    if (!container) return;

    container.innerHTML = pages.map(page => `
        <a href="/page/${page.id}" class="page-item">
            <div class="page-item-title">
                <span>📄</span>
                <span>${escapeHtml(page.title)}</span>
            </div>
            <span class="page-item-count">${page.link_count || 0}</span>
        </a>
    `).join('');
}

// Render pages select in link form
function renderPagesSelect() {
    const select = document.getElementById('linkPage');
    if (!select) return;

    select.innerHTML = pages.map(page =>
        `<option value="${page.id}">${escapeHtml(page.title)}</option>`
    ).join('');
}

// Render topics select in link form
function renderTopicsSelect() {
    const container = document.getElementById('linkTopicsSelect');
    if (!container) return;

    container.innerHTML = topics.map(topic => `
        <div class="topic-tag" data-topic-id="${topic.id}" 
             onclick="toggleTopicSelect(this)"
             style="background: ${topic.color}20; color: ${topic.color};">
            <span class="topic-dot" style="background: ${topic.color};"></span>
            ${escapeHtml(topic.name)}
        </div>
    `).join('');
}

// Toggle topic select
function toggleTopicSelect(element) {
    element.classList.toggle('selected');
    updateLinkPreview();
}

function getSelectedTopicIds() {
    const selected = document.querySelectorAll('#linkTopicsSelect .topic-tag.selected');
    return Array.from(selected).map(el => parseInt(el.dataset.topicId));
}

// Link Preview
function updateLinkPreview() {
    const previewTitle = document.getElementById('previewTitle');
    const previewUrl = document.getElementById('previewUrl');
    const previewDescription = document.getElementById('previewDescription');
    const previewFavicon = document.getElementById('previewFavicon');
    const previewTopics = document.getElementById('previewTopics');

    if (!previewTitle) return;

    const title = document.getElementById('linkTitle')?.value || 'Tiêu đề link';
    const url = document.getElementById('linkUrl')?.value || 'https://example.com';
    const description = document.getElementById('linkDescription')?.value || 'Mô tả sẽ hiển thị ở đây';

    previewTitle.textContent = title;
    previewUrl.textContent = url;
    previewDescription.textContent = description;

    // Try to get favicon
    try {
        const urlObj = new URL(url);
        const faviconUrl = `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
        previewFavicon.innerHTML = `<img src="${faviconUrl}" alt="" style="width: 32px; height: 32px;" onerror="this.parentElement.innerHTML='🔗'">`;
    } catch {
        previewFavicon.innerHTML = '🔗';
    }

    // Update topics preview
    const selectedTopics = [];
    document.querySelectorAll('#linkTopicsSelect .topic-tag.selected').forEach(el => {
        const topicId = parseInt(el.dataset.topicId);
        const topic = topics.find(t => t.id === topicId);
        if (topic) selectedTopics.push(topic);
    });

    previewTopics.innerHTML = selectedTopics.map(t =>
        `<span class="link-topic" style="background: ${t.color}20; color: ${t.color};">${escapeHtml(t.name)}</span>`
    ).join('');
}

// Setup event listeners
function setupEventListeners() {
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

    // Close dropdowns when clicking outside
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.dropdown') && !e.target.closest('.filter-dropdown')) {
            document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));
            document.querySelectorAll('.filter-dropdown-menu').forEach(d => d.classList.remove('active'));
        }
    });

    // Color options
    document.querySelectorAll('.color-option').forEach(option => {
        option.addEventListener('click', () => {
            const parent = option.closest('.color-options');
            parent.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
        });
    });
}

// Modal functions
function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function toggleUserMenu() {
    document.getElementById('userDropdown').classList.toggle('active');
}

function toggleFilterDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    const isActive = dropdown.classList.contains('active');
    document.querySelectorAll('.filter-dropdown-menu').forEach(d => d.classList.remove('active'));
    if (!isActive) {
        dropdown.classList.add('active');
    }
}

// Add Link Modal
function showAddLinkModal() {
    document.getElementById('linkModalTitle').textContent = 'Thêm Link mới';
    document.getElementById('linkId').value = '';
    document.getElementById('linkUrl').value = '';
    document.getElementById('linkTitle').value = '';
    document.getElementById('linkDescription').value = '';
    document.getElementById('linkNotes').value = '';
    document.getElementById('linkCreateShortUrl').checked = false;

    // Reset topic selection
    document.querySelectorAll('#linkTopicsSelect .topic-tag').forEach(t => t.classList.remove('selected'));
    updateLinkPreview();
    showModal('addLinkModal');
}

// Add Page Modal
function showAddPageModal() {
    document.getElementById('pageModalTitle').textContent = 'Tạo trang mới';
    document.getElementById('pageId').value = '';
    document.getElementById('pageName').value = '';
    document.getElementById('pageSlug').value = '';
    document.getElementById('pageDescription').value = '';
    document.getElementById('pagePublic').checked = true;
    showModal('addPageModal');
}

// Add Topic Modal
let selectedTopicColor = '#ef4444';

function showAddTopicModal() {
    document.getElementById('topicModalTitle').textContent = 'Tạo Topic mới';
    document.getElementById('topicId').value = '';
    document.getElementById('topicName').value = '';
    selectedTopicColor = '#ef4444';
    document.querySelectorAll('#addTopicModal .color-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.color === '#ef4444');
    });
    showModal('addTopicModal');
}

function selectCustomColor(color) {
    selectedTopicColor = color;
    document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
}

// Save Link
async function handleSaveLink(event) {
    event.preventDefault();

    const linkId = document.getElementById('linkId').value;
    const data = {
        url: document.getElementById('linkUrl').value,
        title: document.getElementById('linkTitle').value,
        description: document.getElementById('linkDescription').value,
        notes: document.getElementById('linkNotes').value,
        pageId: document.getElementById('linkPage').value,
        topicIds: getSelectedTopicIds(),
        createShortUrl: document.getElementById('linkCreateShortUrl').checked
    };

    try {
        const url = linkId ? `/api/links/${linkId}` : '/api/links';
        const method = linkId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast(linkId ? 'Đã cập nhật link' : 'Đã thêm link mới', 'success');
            closeModal('addLinkModal');

            // Reload page-specific data
            if (typeof pageReload === 'function') {
                pageReload();
            }
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Save Page
async function handleSavePage(event) {
    event.preventDefault();

    const pageId = document.getElementById('pageId').value;
    const data = {
        title: document.getElementById('pageName').value,
        slug: document.getElementById('pageSlug').value,
        description: document.getElementById('pageDescription').value,
        isPublic: document.getElementById('pagePublic').checked
    };

    try {
        const url = pageId ? `/api/pages/${pageId}` : '/api/pages';
        const method = pageId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast(pageId ? 'Đã cập nhật trang' : 'Đã tạo trang mới', 'success');
            closeModal('addPageModal');
            loadPages();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Save Topic
async function handleSaveTopic(event) {
    event.preventDefault();

    const topicId = document.getElementById('topicId').value;
    const data = {
        name: document.getElementById('topicName').value,
        color: selectedTopicColor
    };

    try {
        const url = topicId ? `/api/topics/${topicId}` : '/api/topics';
        const method = topicId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast(topicId ? 'Đã cập nhật topic' : 'Đã tạo topic mới', 'success');
            closeModal('addTopicModal');
            loadTopics();

            if (typeof pageReload === 'function') {
                pageReload();
            }
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Edit/Delete Link
async function editLink(linkId) {
    try {
        const response = await fetch(`/api/links/${linkId}`);
        const data = await response.json();
        const link = data.link;

        document.getElementById('linkModalTitle').textContent = 'Sửa Link';
        document.getElementById('linkId').value = link.id;
        document.getElementById('linkUrl').value = link.url;
        document.getElementById('linkTitle').value = link.title;
        document.getElementById('linkDescription').value = link.description || '';
        document.getElementById('linkNotes').value = link.notes || '';
        document.getElementById('linkPage').value = link.page_id;
        document.getElementById('linkCreateShortUrl').checked = false;

        // Select topics
        document.querySelectorAll('#linkTopicsSelect .topic-tag').forEach(el => {
            const topicId = parseInt(el.dataset.topicId);
            el.classList.toggle('selected', link.topics?.some(t => t.id === topicId));
        });

        updateLinkPreview();
        showModal('addLinkModal');
    } catch (error) {
        showToast('Không thể tải thông tin link', 'error');
    }
}

async function deleteLink(linkId) {
    if (!confirm('Bạn có chắc muốn xóa link này?')) return;

    try {
        const response = await fetch(`/api/links/${linkId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa link', 'success');
            if (typeof pageReload === 'function') {
                pageReload();
            }
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

async function viewLink(linkId) {
    try {
        const response = await fetch(`/api/links/${linkId}`);
        const data = await response.json();
        const link = data.link;

        const content = `
            <div class="link-view">
                <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                    <div class="link-favicon" style="width: 48px; height: 48px; font-size: 1.5rem;">
                        ${link.favicon ? `<img src="${link.favicon}" style="width: 32px; height: 32px;">` : '🔗'}
                    </div>
                    <div>
                        <h3 style="margin: 0; font-size: 1.25rem;">${escapeHtml(link.title)}</h3>
                        <a href="${link.url}" target="_blank" style="color: var(--primary); font-size: 0.875rem;">
                            ${escapeHtml(link.url)}
                        </a>
                    </div>
                </div>
                ${link.description ? `<p style="color: var(--gray-600); margin-bottom: 1rem;">${escapeHtml(link.description)}</p>` : ''}
                ${link.notes ? `
                    <div style="background: var(--gray-50); padding: 1rem; border-radius: var(--radius); margin-bottom: 1rem;">
                        <strong style="font-size: 0.875rem; color: var(--gray-500);">📝 Ghi chú</strong>
                        <p style="margin: 0.5rem 0 0; white-space: pre-wrap;">${escapeHtml(link.notes)}</p>
                    </div>
                ` : ''}
                ${link.topics && link.topics.length > 0 ? `
                    <div style="margin-bottom: 1rem;">
                        ${link.topics.map(t => `<span class="link-topic" style="background: ${t.color}20; color: ${t.color};">${escapeHtml(t.name)}</span>`).join(' ')}
                    </div>
                ` : ''}
                <div style="display: flex; gap: 0.75rem; font-size: 0.875rem; color: var(--gray-500);">
                    <span>👆 ${link.click_count || 0} clicks</span>
                    ${link.short_code ? `<span>🔗 <a href="/s/${link.short_code}" target="_blank">/s/${link.short_code}</a></span>` : ''}
                </div>
            </div>
        `;

        document.getElementById('viewLinkContent').innerHTML = content;
        showModal('viewLinkModal');
    } catch (error) {
        showToast('Không thể tải thông tin link', 'error');
    }
}

// Logout
async function handleLogout() {
    try {
        await fetch('/auth/logout', { method: 'POST' });
        window.location.href = '/';
    } catch (error) {
        window.location.href = '/';
    }
}

// Utilities
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateUrl(url, maxLength = 40) {
    try {
        const urlObj = new URL(url);
        const full = urlObj.hostname + urlObj.pathname;
        return full.length > maxLength ? full.substring(0, maxLength) + '...' : full;
    } catch {
        return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
    }
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return date.toLocaleDateString('vi-VN');
}

function openLink(url) {
    window.open(url, '_blank');
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Đã copy vào clipboard', 'success');
    }).catch(() => {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        showToast('Đã copy vào clipboard', 'success');
    });
}

// Toast notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    toast.innerHTML = `<span>${icons[type] || icons.info}</span> ${escapeHtml(message)}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
