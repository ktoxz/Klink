// Links Page JavaScript

let allLinks = [];
let selectedTopicId = null;
let selectedPageFilter = null;

// Page-specific init
function pageInit() {
    // Check URL params for filters
    const urlParams = new URLSearchParams(window.location.search);
    const topicParam = urlParams.get('topic');
    if (topicParam) {
        selectedTopicId = parseInt(topicParam);
    }

    loadAllLinks();
    renderTopicsFilter();
    renderPagesFilter();
}

// Page-specific reload
function pageReload() {
    loadAllLinks();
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

        const searchInput = document.getElementById('searchInput');
        if (searchInput && searchInput.value) {
            params.append('search', searchInput.value);
        }

        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        const data = await response.json();
        allLinks = data.links || [];
        renderLinksTable(allLinks);

        // Update count
        document.getElementById('filteredCount').textContent = allLinks.length;
    } catch (error) {
        showToast('Không thể tải links', 'error');
    }
}

// Render links table
function renderLinksTable(links) {
    const container = document.getElementById('linksTableBody');

    if (links.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="7">
                    <div style="text-align: center; padding: 3rem;">
                        <div style="font-size: 3rem; margin-bottom: 1rem;">🔗</div>
                        <h3 style="margin-bottom: 0.5rem; color: var(--gray-800);">Chưa có link nào</h3>
                        <p style="color: var(--gray-500); margin-bottom: 1rem;">Thêm link đầu tiên của bạn</p>
                        <button class="btn btn-primary" onclick="showAddLinkModal()">+ Thêm Link</button>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = links.map(link => {
        const page = pages.find(p => p.id === link.page_id);
        return `
        <tr>
            <td>
                <div class="link-table-favicon">
                    ${link.favicon
                ? `<img src="${link.favicon}" alt="" onerror="this.parentElement.innerHTML='🔗'">`
                : '🔗'}
                </div>
            </td>
            <td>
                <div class="link-table-title">${escapeHtml(link.title)}</div>
            </td>
            <td>
                <div class="link-table-url">
                    <a href="${escapeHtml(link.url)}" target="_blank">${escapeHtml(truncateUrl(link.url, 25))}</a>
                </div>
            </td>
            <td>
                <div class="link-table-topics">
                    ${link.topics && link.topics.slice(0, 2).map(t => `
                        <span class="link-table-topic" style="background: ${t.color}20; color: ${t.color};">
                            ${escapeHtml(t.name)}
                        </span>
                    `).join('') || '<span style="color: var(--gray-400);">—</span>'}
                </div>
            </td>
            <td>
                <span class="link-table-page">${page ? escapeHtml(page.title) : '—'}</span>
            </td>
            <td>
                <span class="link-table-clicks">${link.click_count || 0}</span>
            </td>
            <td>
                <div class="link-table-actions">
                    <button onclick="viewLink(${link.id})" title="Xem chi tiết">👁️</button>
                    <button onclick="openLink('${escapeHtml(link.url)}')" title="Mở link">🔗</button>
                    ${link.short_code ? `
                        <button onclick="copyToClipboard('${window.location.origin}/s/${link.short_code}')" title="Copy link rút gọn">📋</button>
                    ` : ''}
                    <button onclick="editLink(${link.id})" title="Sửa">✏️</button>
                    <button class="danger" onclick="deleteLink(${link.id})" title="Xóa">🗑️</button>
                </div>
            </td>
        </tr>
    `;
    }).join('');
}

// Render topics filter dropdown
function renderTopicsFilter() {
    const container = document.getElementById('topicsFilterOptions');
    if (!container) return;

    container.innerHTML = topics.map(topic => `
        <div class="filter-option ${selectedTopicId === topic.id ? 'active' : ''}" onclick="filterByTopic(${topic.id})">
            <span class="filter-dot" style="background: ${topic.color};"></span>
            ${escapeHtml(topic.name)}
            <span style="margin-left: auto; opacity: 0.6; font-size: 0.75rem;">${topic.link_count || 0}</span>
        </div>
    `).join('');

    // Update selected label
    const labelEl = document.getElementById('selectedTopicLabel');
    if (labelEl) {
        if (selectedTopicId) {
            const topic = topics.find(t => t.id === selectedTopicId);
            labelEl.textContent = topic ? topic.name : 'Tất cả Topics';
        } else {
            labelEl.textContent = 'Tất cả Topics';
        }
    }
}

// Render pages filter dropdown
function renderPagesFilter() {
    const container = document.getElementById('pagesFilterOptions');
    if (!container) return;

    container.innerHTML = pages.map(page => `
        <div class="filter-option ${selectedPageFilter === page.id ? 'active' : ''}" onclick="filterByPage(${page.id})">
            <span>📄</span>
            ${escapeHtml(page.title)}
            <span style="margin-left: auto; opacity: 0.6; font-size: 0.75rem;">${page.link_count || 0}</span>
        </div>
    `).join('');

    // Update selected label
    const labelEl = document.getElementById('selectedPageLabel');
    if (labelEl) {
        if (selectedPageFilter) {
            const page = pages.find(p => p.id === selectedPageFilter);
            labelEl.textContent = page ? page.title : 'Tất cả Trang';
        } else {
            labelEl.textContent = 'Tất cả Trang';
        }
    }
}

// Filter by topic
function filterByTopic(topicId) {
    selectedTopicId = topicId;
    document.querySelectorAll('.filter-dropdown-menu').forEach(d => d.classList.remove('active'));
    renderTopicsFilter();
    loadAllLinks();

    // Update URL
    const url = new URL(window.location);
    if (topicId) {
        url.searchParams.set('topic', topicId);
    } else {
        url.searchParams.delete('topic');
    }
    history.replaceState({}, '', url);
}

// Filter by page
function filterByPage(pageId) {
    selectedPageFilter = pageId;
    document.querySelectorAll('.filter-dropdown-menu').forEach(d => d.classList.remove('active'));
    renderPagesFilter();
    loadAllLinks();
}

// Search
let searchTimeout;
function handleSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        loadAllLinks();
    }, 300);
}
