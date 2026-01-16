// Page View JavaScript

let currentPageId = null;
let currentPage = null;
let pageLinks = [];

// Page-specific init
function pageInit() {
    // Get page ID from URL
    const pathParts = window.location.pathname.split('/');
    currentPageId = parseInt(pathParts[pathParts.length - 1]);

    if (!currentPageId) {
        window.location.href = '/dashboard';
        return;
    }

    loadPageData();
}

// Page-specific reload
function pageReload() {
    loadPageLinks();
}

// Load page data
async function loadPageData() {
    // Wait for pages to be loaded from common.js
    setTimeout(() => {
        currentPage = pages.find(p => p.id === currentPageId);

        if (!currentPage) {
            showToast('Không tìm thấy trang', 'error');
            window.location.href = '/dashboard';
            return;
        }

        // Update page title
        document.getElementById('pageTitle').textContent = `📄 ${currentPage.title}`;
        document.title = `${currentPage.title} - KLink`;

        // Update privacy badge
        const privacyBadge = document.getElementById('pagePrivacyBadge');
        if (currentPage.is_public) {
            privacyBadge.className = 'page-privacy-badge public';
            privacyBadge.innerHTML = '🌐 Public';
        } else {
            privacyBadge.className = 'page-privacy-badge';
            privacyBadge.innerHTML = '🔒 Private';
        }

        // Highlight current page in sidebar
        document.querySelectorAll('.page-item').forEach(item => {
            const href = item.getAttribute('href');
            item.classList.toggle('active', href === `/page/${currentPageId}`);
        });

        // Pre-select current page in link modal
        const linkPageSelect = document.getElementById('linkPage');
        if (linkPageSelect) {
            linkPageSelect.value = currentPageId;
        }

        loadPageLinks();
    }, 500);
}

// Load page links
async function loadPageLinks() {
    try {
        const response = await fetch(`/api/pages/${currentPageId}/links`);
        const data = await response.json();
        pageLinks = data.links || [];
        renderPageLinks(pageLinks);
    } catch (error) {
        showToast('Không thể tải links', 'error');
    }
}

// Render page links (grid layout)
function renderPageLinks(links) {
    const container = document.getElementById('pageLinksGrid');

    if (links.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <div class="empty-state-icon">🔗</div>
                <h3>Chưa có link nào trong trang này</h3>
                <p>Thêm link đầu tiên của bạn</p>
                <button class="btn btn-primary" onclick="showAddLinkModal()">+ Thêm Link</button>
            </div>
        `;
        return;
    }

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

// Edit current page
function editCurrentPage() {
    if (!currentPage) return;

    document.getElementById('pageModalTitle').textContent = 'Sửa trang';
    document.getElementById('pageId').value = currentPage.id;
    document.getElementById('pageName').value = currentPage.title;
    document.getElementById('pageSlug').value = currentPage.slug;
    document.getElementById('pageDescription').value = currentPage.description || '';
    document.getElementById('pagePublic').checked = currentPage.is_public;

    showModal('addPageModal');
}

// Delete current page
async function deleteCurrentPage() {
    if (!currentPage) return;
    if (!confirm(`Bạn có chắc muốn xóa trang "${currentPage.title}"? Tất cả links trong trang cũng sẽ bị xóa.`)) return;

    try {
        const response = await fetch(`/api/pages/${currentPageId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa trang', 'success');
            window.location.href = '/dashboard';
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}

// Generate short URL
async function generateShortUrl(linkId) {
    try {
        const response = await fetch(`/api/links/${linkId}/shorten`, { method: 'POST' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã tạo link rút gọn', 'success');
            copyToClipboard(`${window.location.origin}/s/${result.shortCode}`);
            pageReload();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}
