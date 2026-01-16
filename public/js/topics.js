// Topics Page JavaScript

// Page-specific init - called after common data is loaded
function pageInit() {
    // Topics already loaded by common.js loadCommonData()
    // Just need to render
    renderTopicsGrid();
}

// Page-specific reload
function pageReload() {
    loadTopics().then(() => {
        renderTopicsGrid();
    });
}

// Called by common.js after topics are loaded
function onTopicsLoaded() {
    renderTopicsGrid();
}

// Render topics grid
function renderTopicsGrid() {
    const container = document.getElementById('topicsGrid');

    // Update stats
    const totalCountEl = document.getElementById('topicsTotalCount');
    const linksCountEl = document.getElementById('topicsLinksCount');
    if (totalCountEl) totalCountEl.textContent = topics.length;
    if (linksCountEl) {
        const totalLinks = topics.reduce((sum, t) => sum + (t.link_count || 0), 0);
        linksCountEl.textContent = totalLinks;
    }

    if (topics.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <div style="font-size: 3rem; margin-bottom: 1rem;">🏷️</div>
                <h3 style="margin-bottom: 0.5rem; color: var(--gray-800);">Chưa có topic nào</h3>
                <p style="color: var(--gray-500); margin-bottom: 1rem;">Tạo topics để phân loại links của bạn</p>
                <button class="btn btn-primary" onclick="showAddTopicModal()">+ Tạo Topic mới</button>
            </div>
        `;
        return;
    }

    container.innerHTML = topics.map(topic => `
        <div class="topic-card-v2">
            <div class="topic-card-header">
                <div class="topic-card-icon" style="background: ${topic.color}20;">
                    <span style="color: ${topic.color};">🏷️</span>
                </div>
                <div class="topic-card-details">
                    <div class="topic-card-name" style="color: ${topic.color};">${escapeHtml(topic.name)}</div>
                    <div class="topic-card-stats">${topic.link_count || 0} links</div>
                </div>
            </div>
            <div class="topic-card-footer">
                <a href="/links?topic=${topic.id}">Xem links</a>
                <button onclick="editTopic(${topic.id})">✏️ Sửa</button>
                <button class="danger" onclick="deleteTopic(${topic.id})">🗑️ Xóa</button>
            </div>
        </div>
    `).join('');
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
    document.querySelectorAll('#addTopicModal .color-option').forEach(o => {
        o.classList.toggle('selected', o.dataset.color === topic.color);
    });

    showModal('addTopicModal');
}

// Delete topic
async function deleteTopic(topicId) {
    if (!confirm('Bạn có chắc muốn xóa topic này?')) return;

    try {
        const response = await fetch(`/api/topics/${topicId}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Đã xóa topic', 'success');
            pageReload();
        } else {
            showToast(result.error || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        showToast('Có lỗi xảy ra', 'error');
    }
}
