// Dashboard JavaScript

let currentUser = null;
let pages = [];
let topics = [];
let allLinks = [];
let currentPageId = null;
let currentView = 'dashboard';
let selectedTopicId = null;
let selectedTopicColor = '#ef4444';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupColorOptions();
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
        loadData();
    } catch (error) {
        window.location.href = '/';
    }
}

function updateUserInfo() {
    document.getElementById('userName').textContent = currentUser.displayName || currentUser.username;
    document.getElementById('userUsername').textContent = '@' + currentUser.username;
    document.getElementById('userAvatar').textContent = (currentUser.displayName || currentUser.username).charAt(0).toUpperCase();
    document.getElementById('profileLink').href = '/u/' + currentUser.username;

    // Settings
    document.getElementById('settingsDisplayName').value = currentUser.displayName || '';
    document.getElementById('settingsPublic').checked = currentUser.isPublic;
}

// Load all data
async function loadData() {
    await Promise.all([
        loadPages(),
        loadTopics(),
        loadStats()
    ]);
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
        renderTopicsGrid();
        renderTopicsQuickView();
        if (currentView === 'all-links') {
            renderTopicsFilter();
        }
    } catch (error) {
        showToast('Không thể tải danh sách topics', 'error');
    }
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
        renderLinks(stats.recentLinks || [], 'recentLinks');
    } catch (error) {
        console.error('Stats error:', error);
    }
}

// Load all links
async function loadAllLinks() {
    try {
        let url = '/api/links';
        const params = new URLSearchParams();

        if (selectedTopicId) {
            params.append('topicId', selectedTopicId);
        }

        if (selectedPageFilter) {
            params.append('pageId', selectedPageFilter);
        }

        const searchQuery = document.getElementById('searchInput').value;
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        const data = await response.json();
        allLinks = data.links || [];
        renderLinks(allLinks, 'allLinksGrid');

        // Update count
        const filteredCountEl = document.getElementById('filteredCount');
        if (filteredCountEl) {
            filteredCountEl.textContent = allLinks.length;
        }
    } catch (error) {
        showToast('Không thể tải links', 'error');
    }
}

// Load page links
async function loadPageLinks(pageId) {
    try {
        const response = await fetch(`/api/pages/${pageId}/links`);
        const data = await response.json();
        renderLinks(data.links || [], 'pageLinksGrid');
    } catch (error) {
        showToast('Không thể tải links', 'error');
    }
}

// Render pages list in sidebar
function renderPagesList() {
    const container = document.getElementById('pagesList');
    container.innerHTML = pages.map(page => `
        <div class="page-item ${currentPageId === page.id ? 'active' : ''}" onclick="showPageView(${page.id}, '${escapeHtml(page.title)}', '${escapeHtml(page.slug)}')">
            <div class="page-item-title">
                <span>📄</span>
                <span>${escapeHtml(page.title)}</span>
            </div>
            <span class="page-item-count">${page.link_count || 0}</span>
        </div>
    `).join('');
}

// Render pages select in form
function renderPagesSelect() {
    const select = document.getElementById('linkPage');
    select.innerHTML = pages.map(page =>
        `<option value="${page.id}">${escapeHtml(page.title)}</option>`
    ).join('');
}

// Render topics filter for All Links sidebar
let selectedPageFilter = null;

function renderTopicsFilter() {
    const container = document.getElementById('topicsFilter');
    if (!container) return;

    const html = `
        <div class="filter-item ${!selectedTopicId ? 'active' : ''}" onclick="filterByTopic(null)">
            <span class="filter-dot" style="background: var(--gray-400);"></span>
            <span>Tất cả</span>
            <span class="filter-count">${allLinks.length}</span>
        </div>
        ${topics.map(topic => `
            <div class="filter-item ${selectedTopicId === topic.id ? 'active' : ''}" onclick="filterByTopic(${topic.id})">
                <span class="filter-dot" style="background: ${topic.color};"></span>
                <span>${escapeHtml(topic.name)}</span>
                <span class="filter-count">${topic.link_count || 0}</span>
            </div>
        `).join('')}
    `;

    container.innerHTML = html;
}

// Render pages filter for All Links sidebar
function renderPagesFilter() {
    const container = document.getElementById('pagesFilter');
    if (!container) return;

    const html = `
        <div class="filter-item ${!selectedPageFilter ? 'active' : ''}" onclick="filterByPage(null)">
            <span>📁 Tất cả</span>
        </div>
        ${pages.map(page => `
            <div class="filter-item ${selectedPageFilter === page.id ? 'active' : ''}" onclick="filterByPage(${page.id})">
                <span>📄 ${escapeHtml(page.title)}</span>
                <span class="filter-count">${page.link_count || 0}</span>
            </div>
        `).join('')}
    `;

    container.innerHTML = html;
}

// Filter by page
function filterByPage(pageId) {
    selectedPageFilter = pageId;
    renderPagesFilter();
    loadAllLinks();
}

// Render topics quick view on dashboard
function renderTopicsQuickView() {
    const container = document.getElementById('topicsQuickView');
    if (!container) return;

    if (topics.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 1.5rem; text-align: center; width: 100%; background: white; border-radius: var(--radius-lg); border: 1px solid var(--gray-200);">
                <p style="color: var(--gray-500); margin-bottom: 0.75rem;">Chưa có topic nào</p>
                <button class="btn btn-sm btn-primary" onclick="showAddTopicModal()">+ Tạo Topic</button>
            </div>
        `;
        return;
    }

    container.innerHTML = topics.slice(0, 8).map(topic => `
        <div class="topic-quick-card" onclick="showView('all-links'); setTimeout(() => filterByTopic(${topic.id}), 100);">
            <span class="topic-quick-dot" style="background: ${topic.color};"></span>
            <span class="topic-quick-name">${escapeHtml(topic.name)}</span>
            <span class="topic-quick-count">${topic.link_count || 0}</span>
        </div>
    `).join('');
}

// Render topics select in form
function renderTopicsSelect() {
    const container = document.getElementById('linkTopicsSelect');
    container.innerHTML = topics.map(topic => `
        <div class="topic-tag" data-topic-id="${topic.id}" 
             onclick="toggleTopicSelect(this)"
             style="background: ${topic.color}20; color: ${topic.color};">
            <span class="topic-dot" style="background: ${topic.color};"></span>
            ${escapeHtml(topic.name)}
        </div>
    `).join('');
}

// Render topics grid - Table layout
function renderTopicsGrid() {
    const container = document.getElementById('topicsGrid');

    if (topics.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="4">
                    <div class="empty-state" style="padding: 2rem;">
                        <div class="empty-state-icon">🏷️</div>
                        <h3>Chưa có topic nào</h3>
                        <p>Tạo topics để phân loại links của bạn</p>
                        <button class="btn btn-primary" onclick="showAddTopicModal()">+ Tạo Topic mới</button>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = topics.map(topic => `
        <tr>
            <td>
                <div class="topic-color-badge" style="background: ${topic.color}20;">
                    <span style="color: ${topic.color};">🏷️</span>
                </div>
            </td>
            <td>
                <span class="topic-name-cell" style="color: ${topic.color};">${escapeHtml(topic.name)}</span>
            </td>
            <td>
                <span class="topic-count-cell">${topic.link_count || 0}</span>
            </td>
            <td>
                <div class="link-list-actions">
                    <button onclick="editTopic(${topic.id})" title="Sửa">✏️</button>
                    <button class="danger" onclick="deleteTopic(${topic.id})" title="Xóa">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Render links - different layouts for different views
function renderLinks(links, containerId) {
    const container = document.getElementById(containerId);

    if (links.length === 0) {
        if (containerId === 'allLinksGrid') {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 3rem;">
                    <div class="empty-state-icon">🔗</div>
                    <h3>Chưa có link nào</h3>
                    <p>Thêm link đầu tiên của bạn</p>
                    <button class="btn btn-primary" onclick="showAddLinkModal()">+ Thêm Link</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <div class="empty-state-icon">🔗</div>
                    <h3>Chưa có link nào</h3>
                    <p>Thêm link đầu tiên của bạn</p>
                    <button class="btn btn-primary" onclick="showAddLinkModal()">+ Thêm Link</button>
                </div>
            `;
        }
        return;
    }

    // Update filtered count
    const filteredCountEl = document.getElementById('filteredCount');
    if (filteredCountEl) {
        filteredCountEl.textContent = links.length;
    }

    // Use list layout for all-links view, grid for others
    if (containerId === 'allLinksGrid') {
        container.innerHTML = links.map(link => `
            <div class="link-list-item">
                <div class="link-list-favicon">
                    ${link.favicon
                ? `<img src="${link.favicon}" alt="" onerror="this.parentElement.innerHTML='🔗'">`
                : '🔗'}
                </div>
                <div class="link-list-main">
                    <div class="link-list-title">${escapeHtml(link.title)}</div>
                    <div class="link-list-url">${escapeHtml(truncateUrl(link.url))}</div>
                </div>
                <div class="link-list-meta">
                    <div class="link-list-topics">
                        ${link.topics && link.topics.slice(0, 2).map(t => `
                            <span class="link-topic" style="background: ${t.color}20; color: ${t.color};">
                                ${escapeHtml(t.name)}
                            </span>
                        `).join('') || ''}
                    </div>
                    <div class="link-list-stats">👆 ${link.click_count || 0}</div>
                    <div class="link-list-actions">
                        <button onclick="viewLink(${link.id})" title="Xem chi tiết">👁️</button>
                        <button onclick="openLink('${escapeHtml(link.url)}')" title="Mở link">🔗</button>
                        ${link.short_code ? `
                            <button onclick="copyToClipboard('${window.location.origin}/s/${link.short_code}')" title="Copy link rút gọn">📋</button>
                        ` : ''}
                        <button onclick="editLink(${link.id})" title="Sửa">✏️</button>
                        <button class="danger" onclick="deleteLink(${link.id})" title="Xóa">🗑️</button>
                    </div>
                </div>
            </div>
        `).join('');
    } else {
        // Grid layout for recent links and page links
        container.innerHTML = links.map(link => `
            <div class="link-card">
                <div class="link-card-header">
                    <div class="link-favicon">
                        ${link.favicon
                ? `<img src="${link.favicon}" alt="" onerror="this.parentElement.innerHTML='🔗'">`
                : '🔗'}
                    </div>
                    <div class="link-info">
                        <div class="link-title">${escapeHtml(link.title)}</div>
                        <div class="link-url">${escapeHtml(truncateUrl(link.url))}</div>
                    </div>
                </div>
                ${link.description ? `
                    <div class="link-card-body">
                        <div class="link-description">${escapeHtml(link.description)}</div>
                    </div>
                ` : ''}
                ${link.topics && link.topics.length > 0 ? `
                    <div class="link-card-body">
                        <div class="link-topics">
                            ${link.topics.map(t => `
                                <span class="link-topic" style="background: ${t.color}20; color: ${t.color};">
                                    ${escapeHtml(t.name)}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                <div class="link-card-footer">
                    <div class="link-stats">
                        👆 ${link.click_count || 0} clicks
                        ${link.short_code ? ` • 🔗 /s/${link.short_code}` : ''}
                    </div>
                    <div class="link-actions">
                        <button onclick="viewLink(${link.id})" title="Xem chi tiết">👁️</button>
                        <button onclick="openLink('${escapeHtml(link.url)}')" title="Mở link">🔗</button>
                        ${link.short_code ? `
                            <button onclick="copyToClipboard('${window.location.origin}/s/${link.short_code}')" title="Copy link rút gọn">📋</button>
                        ` : `
                            <button onclick="generateShortUrl(${link.id})" title="Tạo link rút gọn">✂️</button>
                        `}
                        <button onclick="editLink(${link.id})" title="Sửa">✏️</button>
                        <button class="danger" onclick="deleteLink(${link.id})" title="Xóa">🗑️</button>
                    </div>
                </div>
            </div>
        `).join('');
    }
}

// View switching
function showView(viewName) {
    currentView = viewName;
    currentPageId = null;
    selectedTopicId = null;
    selectedPageFilter = null;

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewName);
    });
    document.querySelectorAll('.page-item').forEach(item => {
        item.classList.remove('active');
    });

    // Update views
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });

    // Update title
    const titles = {
        'dashboard': '📊 Tổng quan',
        'all-links': '🔗 Tất cả links',
        'topics': '🏷️ Topics'
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || 'Dashboard';

    // Show view and load data
    if (viewName === 'dashboard') {
        document.getElementById('dashboardView').classList.add('active');
        // Reset containers before loading
        document.getElementById('recentLinks').innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        loadStats();
        renderTopicsQuickView();
    } else if (viewName === 'all-links') {
        document.getElementById('allLinksView').classList.add('active');
        // Reset container before loading
        document.getElementById('allLinksGrid').innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        renderTopicsFilter();
        renderPagesFilter();
        loadAllLinks();
    } else if (viewName === 'topics') {
        document.getElementById('topicsView').classList.add('active');
        renderTopicsGrid();
    }
}

function showPageView(pageId, pageTitle, pageSlug) {
    currentView = 'page';
    currentPageId = pageId;
    selectedTopicId = null;

    const page = pages.find(p => p.id === pageId);

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.page-item').forEach(item => {
        item.classList.toggle('active', item.onclick.toString().includes(pageId));
    });

    // Update views
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    document.getElementById('pageView').classList.add('active');

    // Update title with public link
    const publicUrl = `/u/${currentUser.username}/${pageSlug}`;
    document.getElementById('pageTitle').innerHTML = `📄 ${escapeHtml(pageTitle)} 
        <a href="${publicUrl}" target="_blank" class="page-link-badge" title="Mở trang công khai">🔗 ${publicUrl}</a>
        <button class="btn btn-ghost btn-sm" onclick="editPage(${pageId})" style="margin-left: 0.5rem;">✏️</button>
        <button class="btn btn-ghost btn-sm" onclick="deletePage(${pageId})" style="color: var(--danger);">🗑️</button>`;

    // Update privacy badge
    const privacyBadge = document.getElementById('pagePrivacyBadge');
    if (page && page.is_public) {
        privacyBadge.className = 'page-privacy-badge public';
        privacyBadge.innerHTML = '🌐 Public';
    } else {
        privacyBadge.className = 'page-privacy-badge';
        privacyBadge.innerHTML = '🔒 Private';
    }

    loadPageLinks(pageId);
}

// Filter by topic
function filterByTopic(topicId) {
    selectedTopicId = topicId;
    renderTopicsFilter();

    if (currentView === 'all-links') {
        loadAllLinks();
    } else if (currentView === 'page' && currentPageId) {
        loadPageLinks(currentPageId);
    }
}

// Search
let searchTimeout;
function handleSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        if (currentView === 'all-links') {
            loadAllLinks();
        }
    }, 300);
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

// Color options
function setupColorOptions() {
    document.querySelectorAll('.color-option').forEach(option => {
        option.addEventListener('click', () => {
            document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
            selectedTopicColor = option.dataset.color;
            document.getElementById('topicColorPicker').value = selectedTopicColor;
        });
    });
}

function selectCustomColor(color) {
    selectedTopicColor = color;
    document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
}

// Link Preview
function updateLinkPreview() {
    const title = document.getElementById('linkTitle').value || 'Tiêu đề link';
    const url = document.getElementById('linkUrl').value || 'https://example.com';
    const description = document.getElementById('linkDescription').value || 'Mô tả sẽ hiển thị ở đây';

    document.getElementById('previewTitle').textContent = title;
    document.getElementById('previewUrl').textContent = url;
    document.getElementById('previewDescription').textContent = description;

    // Try to get favicon
    try {
        const urlObj = new URL(url);
        const faviconUrl = `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
        document.getElementById('previewFavicon').innerHTML = `<img src="${faviconUrl}" alt="" style="width: 32px; height: 32px;" onerror="this.parentElement.innerHTML='🔗'">`;
    } catch {
        document.getElementById('previewFavicon').innerHTML = '🔗';
    }

    // Update topics preview
    const selectedTopics = [];
    document.querySelectorAll('#linkTopicsSelect .topic-tag.selected').forEach(el => {
        const topicId = parseInt(el.dataset.topicId);
        const topic = topics.find(t => t.id === topicId);
        if (topic) selectedTopics.push(topic);
    });

    document.getElementById('previewTopics').innerHTML = selectedTopics.map(t =>
        `<span class="link-topic" style="background: ${t.color}20; color: ${t.color};">${escapeHtml(t.name)}</span>`
    ).join('');
}

// Modal functions
function showAddLinkModal() {
    document.getElementById('linkModalTitle').textContent = 'Thêm Link mới';
    document.getElementById('linkId').value = '';
    document.getElementById('addLinkForm').reset();
    document.getElementById('linkShortUrlDisplay').style.display = 'none';

    // Clear topic selection
    document.querySelectorAll('#linkTopicsSelect .topic-tag').forEach(t => t.classList.remove('selected'));

    // Set default page if on a page view
    if (currentPageId) {
        document.getElementById('linkPage').value = currentPageId;
    }

    document.getElementById('addLinkModal').classList.add('active');
    document.getElementById('linkTitle').focus();
}

function showAddPageModal() {
    document.getElementById('pageModalTitle').textContent = 'Tạo trang mới';
    document.getElementById('pageId').value = '';
    document.getElementById('addPageForm').reset();
    document.getElementById('pagePublic').checked = true;
    document.getElementById('addPageModal').classList.add('active');
    document.getElementById('pageFormTitle').focus();
}

function showAddTopicModal() {
    document.getElementById('topicModalTitle').textContent = 'Tạo Topic mới';
    document.getElementById('topicId').value = '';
    document.getElementById('addTopicForm').reset();
    document.querySelectorAll('.color-option').forEach((o, i) => {
        o.classList.toggle('selected', o.dataset.color === '#6366f1');
    });
    selectedTopicColor = '#6366f1';
    document.getElementById('topicColorPicker').value = '#6366f1';
    document.getElementById('addTopicModal').classList.add('active');
    document.getElementById('topicName').focus();
}

function showSettingsModal() {
    closeDropdown('userDropdown');
    loadSettingsData();
    showSettingsTab('profile');
    document.getElementById('settingsModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Dropdown
function toggleDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    dropdown.classList.toggle('active');
}

function closeDropdown(dropdownId) {
    document.getElementById(dropdownId).classList.remove('active');
}

// Close dropdowns when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown-menu').forEach(menu => {
            menu.classList.remove('active');
        });
    }
});

// Save link
async function handleSaveLink(event) {
    event.preventDefault();

    const linkId = document.getElementById('linkId').value;
    const data = {
        title: document.getElementById('linkTitle').value,
        url: document.getElementById('linkUrl').value,
        pageId: parseInt(document.getElementById('linkPage').value),
        description: document.getElementById('linkDescription').value,
        article: document.getElementById('linkArticle').value,
        topicIds: getSelectedTopicIds(),
        createShortUrl: document.getElementById('linkShortUrl').checked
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
            refreshCurrentView();
            loadStats();
            loadPages();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Edit link
async function editLink(linkId) {
    try {
        const response = await fetch('/api/links');
        const data = await response.json();
        const link = data.links.find(l => l.id === linkId);

        if (!link) {
            showToast('Không tìm thấy link', 'error');
            return;
        }

        document.getElementById('linkModalTitle').textContent = 'Sửa Link';
        document.getElementById('linkId').value = link.id;
        document.getElementById('linkTitle').value = link.title;
        document.getElementById('linkUrl').value = link.url;
        document.getElementById('linkPage').value = link.page_id;
        document.getElementById('linkDescription').value = link.description || '';
        document.getElementById('linkArticle').value = link.article || '';
        document.getElementById('linkShortUrl').checked = !!link.short_code;

        // Show short URL if exists
        if (link.short_code) {
            document.getElementById('linkShortUrlDisplay').style.display = 'flex';
            document.getElementById('linkShortUrlValue').value = `${window.location.origin}/s/${link.short_code}`;
        } else {
            document.getElementById('linkShortUrlDisplay').style.display = 'none';
        }

        // Select topics
        document.querySelectorAll('#linkTopicsSelect .topic-tag').forEach(t => {
            const topicId = parseInt(t.dataset.topicId);
            t.classList.toggle('selected', link.topics && link.topics.some(lt => lt.id === topicId));
        });

        document.getElementById('addLinkModal').classList.add('active');
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Delete link
async function deleteLink(linkId) {
    if (!confirm('Bạn có chắc muốn xóa link này?')) return;

    try {
        const response = await fetch(`/api/links/${linkId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa link', 'success');
            refreshCurrentView();
            loadStats();
            loadPages();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// View link details
async function viewLink(linkId) {
    try {
        const response = await fetch('/api/links');
        const data = await response.json();
        const link = data.links.find(l => l.id === linkId);

        if (!link) return;

        document.getElementById('viewLinkTitle').textContent = link.title;
        document.getElementById('viewLinkUrl').href = link.url;
        document.getElementById('viewLinkUrl').textContent = link.url;
        document.getElementById('viewLinkDescription').textContent = link.description || '';
        document.getElementById('viewLinkOpen').href = link.url;

        // Topics
        const topicsHtml = link.topics && link.topics.length > 0
            ? link.topics.map(t => `<span class="link-topic" style="background: ${t.color}20; color: ${t.color};">${escapeHtml(t.name)}</span>`).join('')
            : '';
        document.getElementById('viewLinkTopics').innerHTML = topicsHtml;

        // Article
        const articleEl = document.getElementById('viewLinkArticle');
        if (link.article) {
            articleEl.textContent = link.article;
            articleEl.style.display = 'block';
        } else {
            articleEl.style.display = 'none';
        }

        document.getElementById('viewLinkModal').classList.add('active');
    } catch (error) {
        console.error('View link error:', error);
    }
}

// Generate short URL
async function generateShortUrl(linkId) {
    try {
        const response = await fetch(`/api/links/${linkId}/shorten`, { method: 'POST' });
        const result = await response.json();

        if (result.success) {
            const shortUrl = `${window.location.origin}/s/${result.shortCode}`;
            copyToClipboard(shortUrl);
            showToast('Đã tạo và copy link rút gọn', 'success');
            refreshCurrentView();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Copy short URL from form
function copyShortUrl() {
    const url = document.getElementById('linkShortUrlValue').value;
    copyToClipboard(url);
}

// Save page
async function handleSavePage(event) {
    event.preventDefault();

    const pageId = document.getElementById('pageId').value;
    const data = {
        title: document.getElementById('pageFormTitle').value,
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
            loadStats();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Edit page
async function editPage(pageId) {
    const page = pages.find(p => p.id === pageId);
    if (!page) return;

    document.getElementById('pageModalTitle').textContent = 'Sửa trang';
    document.getElementById('pageId').value = page.id;
    document.getElementById('pageFormTitle').value = page.title;
    document.getElementById('pageDescription').value = page.description || '';
    document.getElementById('pagePublic').checked = page.is_public === 1;

    document.getElementById('addPageModal').classList.add('active');
}

// Delete page
async function deletePage(pageId) {
    if (!confirm('Bạn có chắc muốn xóa trang này? Tất cả links trong trang cũng sẽ bị xóa.')) return;

    try {
        const response = await fetch(`/api/pages/${pageId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa trang', 'success');
            loadPages();
            loadStats();
            showView('dashboard');
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Save topic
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
            loadStats();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Edit topic
function editTopic(topicId) {
    const topic = topics.find(t => t.id === topicId);
    if (!topic) return;

    document.getElementById('topicModalTitle').textContent = 'Sửa Topic';
    document.getElementById('topicId').value = topic.id;
    document.getElementById('topicName').value = topic.name;

    // Select color
    selectedTopicColor = topic.color;
    document.querySelectorAll('.color-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.color === topic.color);
    });

    document.getElementById('addTopicModal').classList.add('active');
}

// Delete topic
async function deleteTopic(topicId) {
    if (!confirm('Bạn có chắc muốn xóa topic này?')) return;

    try {
        const response = await fetch(`/api/topics/${topicId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa topic', 'success');
            loadTopics();
            loadStats();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Settings tabs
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

// Save settings
async function saveSettings() {
    const socialLinks = {
        website: document.getElementById('socialWebsite')?.value || '',
        facebook: document.getElementById('socialFacebook')?.value || '',
        twitter: document.getElementById('socialTwitter')?.value || '',
        instagram: document.getElementById('socialInstagram')?.value || '',
        linkedin: document.getElementById('socialLinkedin')?.value || '',
        github: document.getElementById('socialGithub')?.value || ''
    };

    const selectedTheme = document.querySelector('.theme-option.selected')?.dataset.theme || 'default';

    const data = {
        displayName: document.getElementById('settingsDisplayName').value,
        bio: document.getElementById('settingsBio')?.value || '',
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

function loadSettingsData() {
    // Load existing settings into form
    document.getElementById('settingsDisplayName').value = currentUser.displayName || '';
    document.getElementById('settingsBio').value = currentUser.bio || '';
    document.getElementById('settingsAvatarUrl').value = currentUser.avatarUrl || '';
    document.getElementById('settingsCoverColor').value = currentUser.coverColor || '#6366f1';
    document.getElementById('settingsPublic').checked = currentUser.isPublic;

    // Load social links
    const socialLinks = typeof currentUser.socialLinks === 'string'
        ? JSON.parse(currentUser.socialLinks || '{}')
        : (currentUser.socialLinks || {});

    if (document.getElementById('socialWebsite')) {
        document.getElementById('socialWebsite').value = socialLinks.website || '';
        document.getElementById('socialFacebook').value = socialLinks.facebook || '';
        document.getElementById('socialTwitter').value = socialLinks.twitter || '';
        document.getElementById('socialInstagram').value = socialLinks.instagram || '';
        document.getElementById('socialLinkedin').value = socialLinks.linkedin || '';
        document.getElementById('socialGithub').value = socialLinks.github || '';
    }

    // Select current theme
    const currentTheme = currentUser.theme || 'default';
    document.querySelectorAll('.theme-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.theme === currentTheme);
    });

    // Select current color
    selectProfileColor(currentUser.coverColor || '#6366f1');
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

// Refresh current view
function refreshCurrentView() {
    if (currentView === 'dashboard') {
        loadStats();
    } else if (currentView === 'all-links') {
        loadAllLinks();
    } else if (currentView === 'page' && currentPageId) {
        loadPageLinks(currentPageId);
    } else if (currentView === 'topics') {
        renderTopicsGrid();
    }
}

// Utilities
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateUrl(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname + (urlObj.pathname.length > 30 ? urlObj.pathname.substring(0, 30) + '...' : urlObj.pathname);
    } catch {
        return url.length > 50 ? url.substring(0, 50) + '...' : url;
    }
}

function openLink(url) {
    window.open(url, '_blank');
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Đã copy vào clipboard', 'success');
    }).catch(() => {
        // Fallback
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
