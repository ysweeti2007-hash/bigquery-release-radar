// State Management
let state = {
    allNotes: [],
    filteredNotes: [],
    currentFilter: 'all',
    searchQuery: '',
    selectedNoteId: null,
    stats: {
        total: 0,
        types: {
            feature: 0,
            issue: 0,
            change: 0,
            deprecation: 0,
            resolved: 0,
            other: 0
        }
    }
};

// SVG Progress Ring Config for Twitter Char Counter
const CIRCUMFERENCE = 2 * Math.PI * 12; // 75.398

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    resultsCount: document.getElementById('results-count'),
    feedContainer: document.getElementById('feed-container'),
    notesList: document.getElementById('notes-list'),
    skeletonLoader: document.getElementById('skeleton-loader'),
    emptyState: document.getElementById('empty-state'),
    resetSearchBtn: document.getElementById('reset-search-btn'),
    typeFilters: document.getElementById('type-filters'),
    
    // Stats
    statTotal: document.getElementById('stat-total'),
    breakdownBars: document.getElementById('breakdown-bars'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    submitTweetBtn: document.getElementById('submit-tweet-btn'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    tweetPreviewTime: document.getElementById('tweet-preview-time'),
    previewCardTitle: document.getElementById('preview-card-title'),
    charCounter: document.getElementById('char-counter'),
    charCircle: document.getElementById('char-progress-circle'),
    
    // Toast
    toastContainer: document.getElementById('toast-container')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleaseNotes();
    
    // Init Progress Ring
    if (elements.charCircle) {
        elements.charCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
        elements.charCircle.style.strokeDashoffset = CIRCUMFERENCE;
    }
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Button
    elements.refreshBtn.addEventListener('click', fetchReleaseNotes);
    
    // Search Inputs
    elements.searchInput.addEventListener('input', handleSearch);
    elements.clearSearch.addEventListener('click', () => {
        elements.searchInput.value = '';
        handleSearch();
    });
    elements.resetSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        handleSearch();
    });
    
    // Type Filters
    elements.typeFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        
        // Remove active class from all
        elements.typeFilters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        state.currentFilter = btn.dataset.filter;
        applyFilters();
    });
    
    // Modal Controls
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    elements.submitTweetBtn.addEventListener('click', submitTweet);
    elements.tweetTextarea.addEventListener('input', updateCharCounter);
    
    // Close modal on clicking outside container
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });
}

// Fetch Release Notes from Flask API
async function fetchReleaseNotes() {
    setLoadingState(true);
    try {
        const response = await fetch('/api/release-notes');
        const data = await response.json();
        
        if (data.success) {
            state.allNotes = data.notes;
            computeStats();
            applyFilters();
            showToast('Release notes fetched successfully!', 'success');
        } else {
            console.error('Failed to fetch:', data.error);
            showToast('Error loading release notes feed.', 'error');
            showEmptyState(true);
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showToast('Network error while connecting to server.', 'error');
        showEmptyState(true);
    } finally {
        setLoadingState(false);
    }
}

// Set Loading UI State
function setLoadingState(isLoading) {
    if (isLoading) {
        elements.refreshIcon.classList.add('spinning');
        elements.refreshBtn.disabled = true;
        elements.skeletonLoader.style.display = 'flex';
        elements.notesList.style.display = 'none';
        elements.emptyState.style.display = 'none';
    } else {
        elements.refreshIcon.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
        elements.skeletonLoader.style.display = 'none';
        elements.notesList.style.display = 'block';
    }
}

// Compute Statistics
function computeStats() {
    state.stats.total = state.allNotes.length;
    
    // Reset types
    Object.keys(state.stats.types).forEach(key => state.stats.types[key] = 0);
    
    state.allNotes.forEach(note => {
        const typeKey = mapTypeToKey(note.type);
        if (state.stats.types[typeKey] !== undefined) {
            state.stats.types[typeKey]++;
        } else {
            state.stats.types.other++;
        }
    });
    
    // Update Stats Display
    elements.statTotal.textContent = state.stats.total;
    
    // Render Stats Breakdown Bars
    renderStatsBars();
}

// Map feed type to standard keys
function mapTypeToKey(type) {
    const t = type.toLowerCase().trim();
    if (t.includes('feature')) return 'feature';
    if (t.includes('issue')) return 'issue';
    if (t.includes('change')) return 'change';
    if (t.includes('deprecation')) return 'deprecation';
    if (t.includes('resolve')) return 'resolved';
    return 'other';
}

// Get Display Name for Type
function getTypeDisplayName(type) {
    const key = mapTypeToKey(type);
    const names = {
        feature: 'Feature',
        issue: 'Issue',
        change: 'Change',
        deprecation: 'Deprecation',
        resolved: 'Resolved',
        other: 'Announcement'
    };
    return names[key] || type;
}

// Render breakdown bars
function renderStatsBars() {
    const barsContainer = elements.breakdownBars;
    barsContainer.innerHTML = '';
    
    const types = [
        { key: 'feature', name: 'Features', color: 'var(--color-feature)' },
        { key: 'issue', name: 'Issues', color: 'var(--color-issue)' },
        { key: 'change', name: 'Changes', color: 'var(--color-change)' },
        { key: 'deprecation', name: 'Deprecations', color: 'var(--color-deprecation)' },
        { key: 'resolved', name: 'Resolved', color: 'var(--color-resolved)' },
        { key: 'other', name: 'Announcements', color: 'var(--color-other)' }
    ];
    
    const maxVal = Math.max(...Object.values(state.stats.types), 1);
    
    types.forEach(type => {
        const count = state.stats.types[type.key];
        const percentage = state.stats.total > 0 ? (count / state.stats.total) * 100 : 0;
        
        const barItem = document.createElement('div');
        barItem.className = 'breakdown-item';
        barItem.innerHTML = `
            <div class="breakdown-label-row">
                <span class="breakdown-name">${type.name}</span>
                <span class="breakdown-count">${count}</span>
            </div>
            <div class="breakdown-bar-bg">
                <div class="breakdown-bar-fill" style="background-color: ${type.color}; width: 0%"></div>
            </div>
        `;
        barsContainer.appendChild(barItem);
        
        // Trigger reflow for animation
        setTimeout(() => {
            barItem.querySelector('.breakdown-bar-fill').style.width = `${percentage}%`;
        }, 100);
    });
}

// Handle Search Input
function handleSearch() {
    state.searchQuery = elements.searchInput.value.toLowerCase().trim();
    
    // Toggle clear search button visibility
    if (state.searchQuery.length > 0) {
        elements.clearSearch.style.display = 'flex';
    } else {
        elements.clearSearch.style.display = 'none';
    }
    
    applyFilters();
}

// Apply Search & Type Filters
function applyFilters() {
    state.filteredNotes = state.allNotes.filter(note => {
        // 1. Type Filter
        const typeKey = mapTypeToKey(note.type);
        let matchesType = true;
        if (state.currentFilter !== 'all') {
            matchesType = (typeKey === state.currentFilter);
        }
        
        // 2. Search query filter
        let matchesSearch = true;
        if (state.searchQuery.length > 0) {
            const dateMatch = note.date.toLowerCase().includes(state.searchQuery);
            const titleMatch = note.title.toLowerCase().includes(state.searchQuery);
            const contentMatch = note.description_text.toLowerCase().includes(state.searchQuery);
            const typeMatch = note.type.toLowerCase().includes(state.searchQuery);
            
            matchesSearch = dateMatch || titleMatch || contentMatch || typeMatch;
        }
        
        return matchesType && matchesSearch;
    });
    
    renderNotes();
}

// Render Release Notes in the UI
function renderNotes() {
    elements.notesList.innerHTML = '';
    
    const count = state.filteredNotes.length;
    elements.resultsCount.textContent = `Showing ${count} update${count !== 1 ? 's' : ''}`;
    
    if (count === 0) {
        showEmptyState(true);
        return;
    }
    
    showEmptyState(false);
    
    state.filteredNotes.forEach(note => {
        const typeKey = mapTypeToKey(note.type);
        const card = document.createElement('article');
        card.className = `release-card type-${typeKey}`;
        card.id = `card-${note.id}`;
        
        // Check if selected
        if (state.selectedNoteId === note.id) {
            card.classList.add('selected');
        }
        
        // Determine type icon
        const typeIcon = getTypeIcon(typeKey);
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta">
                    <span class="type-badge">${getTypeDisplayName(note.type)}</span>
                    <span class="date-badge" title="Published Date">
                        <i class="fa-regular fa-calendar-days"></i> ${note.date}
                    </span>
                </div>
                <div class="card-select-wrapper" title="Select this update">
                    <div class="card-select-checkbox" onclick="event.stopPropagation(); toggleSelectNote('${note.id}')"></div>
                </div>
            </div>
            
            <div class="card-body">
                ${note.description_html}
            </div>
            
            <div class="card-actions">
                <div class="card-actions-left">
                    <button class="action-btn btn-tweet" onclick="openComposer('${note.id}')" title="Tweet about this update">
                        <i class="fa-brands fa-x-twitter"></i> Tweet Update
                    </button>
                    <button class="action-btn" onclick="copyLink('${note.link}', '${note.id}')" title="Copy link to clipboard">
                        <i class="fa-solid fa-link"></i> Copy Link
                    </button>
                </div>
                <div class="card-actions-right">
                    <a href="${note.link}" target="_blank" rel="noopener" class="action-btn" style="text-decoration: none;">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> Docs
                    </a>
                </div>
            </div>
        `;
        
        // Card click selection (click anywhere to select/deselect card)
        card.addEventListener('click', (e) => {
            // Prevent triggering on links or buttons inside the card
            if (e.target.closest('a') || e.target.closest('button') || e.target.closest('.card-select-checkbox')) {
                return;
            }
            toggleSelectNote(note.id);
        });
        
        elements.notesList.appendChild(card);
    });
}

// Get Type Icon
function getTypeIcon(typeKey) {
    switch(typeKey) {
        case 'feature': return 'fa-solid fa-gift';
        case 'issue': return 'fa-solid fa-triangle-exclamation';
        case 'change': return 'fa-solid fa-right-left';
        case 'deprecation': return 'fa-solid fa-trash';
        case 'resolved': return 'fa-solid fa-circle-check';
        default: return 'fa-solid fa-circle-info';
    }
}

// Toggle Selection of Card
function toggleSelectNote(id) {
    const prevSelected = state.selectedNoteId;
    
    // Toggle logic
    if (state.selectedNoteId === id) {
        state.selectedNoteId = null;
    } else {
        state.selectedNoteId = id;
    }
    
    // Update DOM classes to avoid full re-render
    if (prevSelected) {
        const prevCard = document.getElementById(`card-${prevSelected}`);
        if (prevCard) prevCard.classList.remove('selected');
    }
    
    if (state.selectedNoteId) {
        const newCard = document.getElementById(`card-${state.selectedNoteId}`);
        if (newCard) newCard.classList.add('selected');
        showToast('Update selected! Ready to tweet.', 'info');
    }
}

// Show/Hide Empty State
function showEmptyState(show) {
    if (show) {
        elements.emptyState.style.display = 'block';
        elements.notesList.style.display = 'none';
    } else {
        elements.emptyState.style.display = 'none';
        elements.notesList.style.display = 'block';
    }
}

// Copy link to clipboard
function copyLink(link, noteId) {
    // If it's a specific entry update (which has a suffix ID in our list like _0), let's use the anchor link
    navigator.clipboard.writeText(link).then(() => {
        showToast('Link copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Could not copy text: ', err);
        showToast('Failed to copy link.', 'error');
    });
}

// Open X (Twitter) Composer
function openComposer(noteId) {
    const note = state.allNotes.find(n => n.id === noteId);
    if (!note) return;
    
    // Auto-select this card if not already selected
    if (state.selectedNoteId !== noteId) {
        toggleSelectNote(noteId);
    }
    
    // Set preview details
    elements.tweetPreviewTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    elements.previewCardTitle.textContent = `${getTypeDisplayName(note.type)} | BigQuery Release Notes`;
    
    // Generate intelligent default tweet text under 280 character limit
    // Template: [Icon] BigQuery [Type] ([Date]): "[Snippet]" Details: [Link] #BigQuery #GoogleCloud
    const icon = getEmojiForType(mapTypeToKey(note.type));
    const prefix = `${icon} BigQuery ${getTypeDisplayName(note.type)} (${note.date}):\n\n"`;
    const suffix = `"\n\nDetails: ${note.link}\n\n#BigQuery #GoogleCloud`;
    
    // Max characters allocated for the description snippet
    // Max limit is 280.
    const availableLength = 280 - prefix.length - suffix.length;
    
    let snippet = note.description_text;
    if (snippet.length > availableLength) {
        // Truncate to available space, minus 3 chars for ellipses
        snippet = snippet.substring(0, availableLength - 3) + '...';
    }
    
    const defaultTweetText = `${prefix}${snippet}${suffix}`;
    
    elements.tweetTextarea.value = defaultTweetText;
    updateCharCounter();
    
    // Show Modal
    elements.tweetModal.classList.add('open');
}

// Get emoji for update types
function getEmojiForType(typeKey) {
    switch(typeKey) {
        case 'feature': return '🚀';
        case 'issue': return '⚠️';
        case 'change': return '🔄';
        case 'deprecation': return '🛑';
        case 'resolved': return '✅';
        default: return '📢';
    }
}

// Close Modal
function closeTweetModal() {
    elements.tweetModal.classList.remove('open');
}

// Update Character Counter UI
function updateCharCounter() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    const remaining = 280 - len;
    
    elements.charCounter.textContent = remaining;
    
    // Update classes based on usage
    elements.charCounter.classList.remove('warning', 'danger');
    if (remaining <= 20 && remaining > 0) {
        elements.charCounter.classList.add('warning');
    } else if (remaining <= 0) {
        elements.charCounter.classList.add('danger');
    }
    
    // Progress Ring offset
    const percentage = Math.min(len / 280, 1);
    const strokeDashoffset = CIRCUMFERENCE - percentage * CIRCUMFERENCE;
    elements.charCircle.style.strokeDashoffset = strokeDashoffset;
    
    // Circle color
    if (remaining <= 0) {
        elements.charCircle.style.stroke = '#f4212e'; // Red
    } else if (remaining <= 20) {
        elements.charCircle.style.stroke = '#ffd400'; // Amber/Yellow
    } else {
        elements.charCircle.style.stroke = '#1d9bf0'; // Twitter Blue
    }
    
    // Disable tweet button if empty or over limit
    elements.submitTweetBtn.disabled = (len === 0 || remaining < 0);
}

// Submit/Post Tweet via Web Intent
function submitTweet() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    const remaining = 280 - len;
    
    if (len === 0 || remaining < 0) {
        showToast('Invalid tweet content or length.', 'error');
        return;
    }
    
    const encodedText = encodeURIComponent(text);
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
    
    // Open in a new tab
    window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
    
    closeTweetModal();
    showToast('Redirected to X to publish your tweet!', 'info');
}

// Toast Notifications Helper
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <div class="toast-message">${message}</div>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    // Fade out and remove after 4 seconds
    setTimeout(() => {
        toast.classList.add('toast-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}
