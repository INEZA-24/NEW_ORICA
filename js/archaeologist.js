// ORICA Archaeologist Dashboard JavaScript
// Complete functionality for archaeologist interface

class ArchaeologistDashboard {
    constructor() {
        this.currentUser = null;
        this.currentSubmission = null;
        this.currentDiscovery = null;
        this.reviewQueue = [];
        this.discoveries = [];
        this.selectedFiles = [];
        
        this.initDashboard();
    }
    
    initDashboard() {
        // Check authentication
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        if (!this.currentUser || this.currentUser.role !== 'archaeologist') {
            window.location.href = 'login.html';
            return;
        }
        
        // Initialize dashboard
        this.loadUserInfo();
        this.loadStatistics();
        this.loadReviewQueue();
        this.loadDiscoveries();
        this.loadArchivedDiscoveries();
        this.loadArchivedDidYouKnows();
        this.loadDidYouKnows();
        this.setupEventListeners();
        this.setupNavigation();
    }
    
    loadUserInfo() {
        document.getElementById('archaeologistName').textContent = this.currentUser.name;
        document.getElementById('archaeologistTitle').textContent = 'Senior Archaeologist';
        document.getElementById('archaeologistInstitution').innerHTML = `<i class="fas fa-university"></i> ${this.currentUser.institution || 'University of Nairobi'}`;
    }
    
    loadStatistics() {
        const submissions = oricaData.getSubmissions();
        const discoveries = oricaData.getDiscoveries();
        const users = oricaData.getUsers();
        
        const pendingSubmissions = submissions.filter(s => s.status === 'pending').length;
        const today = new Date().toISOString().split('T')[0];
        const approvedToday = submissions.filter(s => 
            s.status === 'approved' && 
            s.reviewedAt && 
            s.reviewedAt.split('T')[0] === today
        ).length;
        
        const totalDiscoveries = discoveries.filter(d => d.isPublic).length;
        
        const totalReviewed = submissions.filter(s => s.status === 'approved' || s.status === 'rejected').length;
        const accurateReviews = submissions.filter(s => 
            s.status === 'approved' && 
            s.archaeologistNotes && 
            s.archaeologistNotes.includes('High confidence')
        ).length;
        
        const accuracyRate = totalReviewed > 0 ? Math.round((accurateReviews / totalReviewed) * 100) : 100;
        
        document.getElementById('pendingCount').textContent = pendingSubmissions;
        document.getElementById('approvedToday').textContent = approvedToday;
        document.getElementById('totalDiscoveries').textContent = totalDiscoveries;
        document.getElementById('accuracyRate').textContent = `${accuracyRate}%`;
        document.getElementById('reviewBadge').textContent = pendingSubmissions;
        
        const activeCollectors = users.filter(u => u.role === 'collector' && u.approved).length;
        const countries = new Set(submissions.map(s => s.country).filter(Boolean));
        
        const avgReviewTime = '2.5h';
        const approvalRate = totalReviewed > 0 ? Math.round((submissions.filter(s => s.status === 'approved').length / totalReviewed) * 100) : 0;
        
        document.getElementById('avgReviewTime').textContent = avgReviewTime;
        document.getElementById('approvalRate').textContent = `${approvalRate}%`;
        document.getElementById('activeCollectors').textContent = activeCollectors;
        document.getElementById('countriesCovered').textContent = countries.size;
        
        this.loadRecentActivity();
    }
    
    loadRecentActivity() {
        const submissions = oricaData.getSubmissions();
        const discoveries = oricaData.getDiscoveries();
        const container = document.getElementById('recentActivity');
        
        const recentSubmissions = submissions
            .filter(s => s.status === 'approved' || s.status === 'rejected')
            .sort((a, b) => new Date(b.reviewedAt || b.submittedAt) - new Date(a.reviewedAt || a.submittedAt))
            .slice(0, 5);
        
        const recentDiscoveries = discoveries
            .filter(d => d.isPublic)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);
        
        const recentItems = [...recentSubmissions.map(s => ({
            type: 'submission',
            data: s,
            date: s.reviewedAt || s.submittedAt
        })), ...recentDiscoveries.map(d => ({
            type: 'discovery',
            data: d,
            date: d.createdAt
        }))].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
        
        if (recentItems.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                    <i class="fas fa-history fa-2x"></i>
                    <p>No recent activity</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        recentItems.forEach(item => {
            const date = new Date(item.date);
            const formattedDate = date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            if (item.type === 'submission') {
                const submission = item.data;
                const action = submission.status === 'approved' ? 'approved' : 'rejected';
                const colorClass = submission.status === 'approved' ? 'text-success' : 'text-danger';
                
                html += `
                    <div class="submission-card">
                        <div class="submission-header">
                            <div>
                                <h4 class="submission-title">${submission.siteName}</h4>
                                <div class="submission-meta">
                                    <span><i class="fas fa-map-marker-alt"></i> ${submission.location}</span>
                                    <span><i class="fas fa-user"></i> ${submission.storyteller?.name || 'Unknown'}</span>
                                </div>
                            </div>
                            <span class="${colorClass}" style="font-weight: 600;">
                                ${action.charAt(0).toUpperCase() + action.slice(1)}
                            </span>
                        </div>
                        <div class="submission-preview">
                            ${submission.story.substring(0, 150)}...
                        </div>
                        <div class="submission-meta">
                            <span><i class="far fa-clock"></i> ${formattedDate}</span>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.viewSubmission(${submission.id})">
                                View Details
                            </button>
                        </div>
                    </div>
                `;
            } else {
                const discovery = item.data;
                
                html += `
                    <div class="submission-card">
                        <div class="submission-header">
                            <div>
                                <h4 class="submission-title">${discovery.title}</h4>
                                <div class="submission-meta">
                                    <span><i class="fas fa-map-marker-alt"></i> ${discovery.location}</span>
                                    <span><i class="fas fa-history"></i> ${discovery.period || 'Unknown period'}</span>
                                </div>
                            </div>
                            <span class="badge badge-success">New Discovery</span>
                        </div>
                        <div class="submission-preview">
                            ${discovery.summary}
                        </div>
                        <div class="submission-meta">
                            <span><i class="far fa-clock"></i> ${formattedDate}</span>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.viewDiscovery(${discovery.id})">
                                View Discovery
                            </button>
                        </div>
                    </div>
                `;
            }
        });
        
        container.innerHTML = html;
    }
    
    loadReviewQueue() {
        const submissions = oricaData.getPendingSubmissions();
        const container = document.getElementById('reviewQueue');
        const emptyQueue = document.getElementById('emptyQueue');
        
        if (submissions.length === 0) {
            container.innerHTML = '';
            container.style.display = 'none';
            emptyQueue.style.display = 'block';
            return;
        }
        
        container.style.display = 'block';
        emptyQueue.style.display = 'none';
        
        let html = '';
        submissions.forEach(submission => {
            const date = new Date(submission.submittedAt);
            const timeAgo = this.getTimeAgo(date);
            
            let priority = 'normal';
            let priorityIcon = 'far fa-clock';
            if (submission.isSacred) {
                priority = 'high';
                priorityIcon = 'fas fa-exclamation-triangle';
            } else if (date < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
                priority = 'urgent';
                priorityIcon = 'fas fa-exclamation-circle';
            }
            
            html += `
                <div class="submission-card" data-id="${submission.id}">
                    <div class="submission-header">
                        <div>
                            <h4 class="submission-title">${submission.siteName}</h4>
                            <div class="submission-meta">
                                <span><i class="fas fa-map-marker-alt"></i> ${submission.location}</span>
                                <span><i class="fas fa-user"></i> ${submission.storyteller?.name || 'Unknown'}</span>
                                <span><i class="far fa-clock"></i> ${timeAgo}</span>
                                <span><i class="${priorityIcon}" style="color: ${priority === 'high' ? '#dc3545' : priority === 'urgent' ? '#ffc107' : 'var(--text-muted)'}"></i> ${priority.charAt(0).toUpperCase() + priority.slice(1)} Priority</span>
                            </div>
                        </div>
                        <div>
                            <span class="badge ${priority === 'high' ? 'badge-danger' : priority === 'urgent' ? 'badge-warning' : 'badge-info'}">
                                ${submission.country ? submission.country.toUpperCase() : 'Unknown'}
                            </span>
                        </div>
                    </div>
                    <div class="submission-preview">
                        ${submission.story.substring(0, 200)}...
                    </div>
                    <div class="submission-actions">
                        <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.quickReject(${submission.id})">
                            <i class="fas fa-times"></i> Reject
                        </button>
                        <button class="btn btn-primary btn-small" onclick="archaeologistDashboard.startReview(${submission.id})">
                            <i class="fas fa-clipboard-check"></i> Review
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    loadDiscoveries() {
        const discoveries = oricaData.getDiscoveries().filter(d =>
            (d.archaeologistId === this.currentUser.id ||
            d.archaeologistName === this.currentUser.name) &&
            !d.archived
        );
        const container = document.getElementById('discoveriesList');
        
        if (discoveries.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--text-muted);">
                    <i class="fas fa-map-marked-alt fa-3x"></i>
                    <h3>No Discoveries Yet</h3>
                    <p>Start by reviewing submissions and creating discoveries.</p>
                    <button class="btn btn-primary" onclick="archaeologistDashboard.showCreateDiscovery()">
                        <i class="fas fa-plus-circle"></i> Create First Discovery
                    </button>
                </div>
            `;
            return;
        }
        
        let html = '';
        discoveries.forEach(discovery => {
            const date = this.getSafeDate(discovery.createdAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const statusLabel = discovery.isPublic ? 'Public' : 'Private';
            const statusClass = discovery.isPublic ? 'badge-success' : 'badge-warning';
            
            html += `
                <div class="discovery-card">
                    <div class="discovery-image" style="${discovery.image ? `background-image: url('${discovery.image}')` : 'background: linear-gradient(135deg, var(--soil-medium), var(--earth-red))'};">
                        <div class="discovery-status">
                            ${discovery.siteType || 'Site'}
                        </div>
                    </div>
                    <div class="discovery-content">
                        <h3>${discovery.title}</h3>
                        <div class="discovery-location">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${discovery.location}</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1rem;">
                            ${discovery.summary.substring(0, 100)}...
                        </p>
                        <div style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;">
                            <i class="far fa-calendar"></i> Published: ${formattedDate}
                            <span style="margin-left: 1rem;"><i class="fas fa-heart"></i> ${discovery.likes || 0}</span>
                            <span style="margin-left: 1rem;" class="badge ${statusClass}">${statusLabel}</span>
                        </div>
                        <div class="discovery-actions">
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.viewDiscovery(${discovery.id})">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.editDiscovery(${discovery.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.archiveDiscovery(${discovery.id})">
                                <i class="fas fa-archive"></i> Archive
                            </button>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.deleteDiscovery(${discovery.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    loadArchivedDiscoveries() {
        const discoveries = oricaData.getDiscoveries().filter(d =>
            (d.archaeologistId === this.currentUser.id ||
            d.archaeologistName === this.currentUser.name) &&
            d.archived
        );
        const container = document.getElementById('archivedDiscoveriesList');
        if (!container) return;

        if (discoveries.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--text-muted);">
                    <i class="fas fa-box-archive fa-3x"></i>
                    <h3>No Archived Discoveries</h3>
                    <p>Archived items will appear here and can be restored.</p>
                </div>
            `;
            return;
        }

        let html = '';
        discoveries.forEach(discovery => {
            const date = this.getSafeDate(discovery.archivedAt || discovery.updatedAt || discovery.createdAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            html += `
                <div class="discovery-card">
                    <div class="discovery-image" style="${discovery.image ? `background-image: url('${discovery.image}')` : 'background: linear-gradient(135deg, var(--soil-medium), var(--earth-red))'};">
                        <div class="discovery-status">
                            ${discovery.siteType || 'Site'}
                        </div>
                    </div>
                    <div class="discovery-content">
                        <h3>${discovery.title}</h3>
                        <div class="discovery-location">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${discovery.location}</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1rem;">
                            ${discovery.summary.substring(0, 100)}...
                        </p>
                        <div style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;">
                            <i class="far fa-calendar"></i> Archived: ${formattedDate}
                            <span style="margin-left: 1rem;"><i class="fas fa-heart"></i> ${discovery.likes || 0}</span>
                            <span style="margin-left: 1rem;" class="badge badge-warning">Archived</span>
                        </div>
                        <div class="discovery-actions">
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.viewDiscovery(${discovery.id})">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-primary btn-small" onclick="archaeologistDashboard.restoreDiscovery(${discovery.id})">
                                <i class="fas fa-rotate-left"></i> Restore
                            </button>
                            <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.deleteDiscovery(${discovery.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    loadArchivedDidYouKnows() {
        const list = document.getElementById('archivedDidYouKnowList');
        if (!list) return;

        const facts = oricaData.getDidYouKnows().filter(f => f.isActive === false || f.archived);

        if (facts.length === 0) {
            list.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                    <i class="fas fa-archive fa-2x" style="color: var(--accent-gold);"></i>
                    <p>No archived facts yet.</p>
                </div>
            `;
            return;
        }

        let html = '';
        facts.slice(0, 20).forEach(fact => {
            const date = this.getSafeDate(fact.updatedAt || fact.createdAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            html += `
                <div class="did-you-know-item">
                    <div class="did-you-know-item-header">
                        <h4 class="did-you-know-item-title">${fact.title}</h4>
                        <span class="badge badge-warning">Archived</span>
                    </div>
                    <p style="color: var(--text-secondary); margin: 0.5rem 0 0.75rem;">${fact.fact}</p>
                    <div class="did-you-know-item-meta">
                        <span><i class="fas fa-user"></i> ${fact.authorName || 'ORICA Archaeologist'}</span>
                        <span><i class="far fa-calendar"></i> ${formattedDate}</span>
                        ${fact.source ? `<span><i class="fas fa-book"></i> ${fact.source}</span>` : ''}
                    </div>
                    <div class="did-you-know-actions">
                        <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.restoreDidYouKnow(${fact.id})">
                            <i class="fas fa-rotate-left"></i> Restore
                        </button>
                        <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.deleteDidYouKnow(${fact.id})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
        });

        list.innerHTML = html;
    }

    loadDidYouKnows() {
        const list = document.getElementById('didYouKnowList');
        if (!list) return;

        const facts = oricaData.getDidYouKnows().filter(f => f.isActive !== false);

        if (facts.length === 0) {
            list.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                    <i class="fas fa-lightbulb fa-2x" style="color: var(--accent-gold);"></i>
                    <p>No facts published yet. Create the first Did You Know.</p>
                </div>
            `;
            return;
        }

        let html = '';
        facts.slice(0, 10).forEach(fact => {
            const date = this.getSafeDate(fact.updatedAt || fact.createdAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            html += `
                <div class="did-you-know-item">
                    <div class="did-you-know-item-header">
                        <h4 class="did-you-know-item-title">${fact.title}</h4>
                        <span class="badge badge-info">Active</span>
                    </div>
                    <p style="color: var(--text-secondary); margin: 0.5rem 0 0.75rem;">${fact.fact}</p>
                    <div class="did-you-know-item-meta">
                        <span><i class="fas fa-user"></i> ${fact.authorName || 'ORICA Archaeologist'}</span>
                        <span><i class="far fa-calendar"></i> ${formattedDate}</span>
                        ${fact.source ? `<span><i class="fas fa-book"></i> ${fact.source}</span>` : ''}
                    </div>
                    <div class="did-you-know-actions">
                        <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.archiveDidYouKnow(${fact.id})">
                            <i class="fas fa-archive"></i> Archive
                        </button>
                        <button class="btn btn-outline btn-small" onclick="archaeologistDashboard.deleteDidYouKnow(${fact.id})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
        });

        list.innerHTML = html;
    }
    
    loadAnalytics() {
        const users = oricaData.getUsers();
        const submissions = oricaData.getSubmissions();
        
        const collectorStats = {};
        submissions.forEach(submission => {
            if (!collectorStats[submission.collectorId]) {
                collectorStats[submission.collectorId] = 0;
            }
            collectorStats[submission.collectorId]++;
        });
        
        const topCollectors = Object.entries(collectorStats)
            .map(([collectorId, count]) => {
                const collector = users.find(u => u.id === parseInt(collectorId));
                return {
                    name: collector ? collector.name : 'Unknown Collector',
                    count: count
                };
            })
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
        
        const collectorsList = document.getElementById('topCollectorsList');
        let collectorsHtml = '';
        topCollectors.forEach((collector, index) => {
            collectorsHtml += `
                <div class="ranking-item">
                    <div class="ranking-info">
                        <span class="ranking-number">${index + 1}</span>
                        <span>${collector.name}</span>
                    </div>
                    <span class="stat-value">${collector.count}</span>
                </div>
            `;
        });
        collectorsList.innerHTML = collectorsHtml;
        
        const siteStats = {};
        submissions.forEach(submission => {
            if (submission.country) {
                if (!siteStats[submission.country]) {
                    siteStats[submission.country] = 0;
                }
                siteStats[submission.country]++;
            }
        });
        
        const topSites = Object.entries(siteStats)
            .map(([country, count]) => ({ country, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
        
        const sitesList = document.getElementById('topSitesList');
        let sitesHtml = '';
        topSites.forEach((site, index) => {
            sitesHtml += `
                <div class="ranking-item">
                    <div class="ranking-info">
                        <span class="ranking-number">${index + 1}</span>
                        <span>${site.country}</span>
                    </div>
                    <span class="stat-value">${site.count} sites</span>
                </div>
            `;
        });
        sitesList.innerHTML = sitesHtml;
    }
    
    setupEventListeners() {
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.showSection(item.dataset.section);
            });
        });
        
        document.getElementById('quickReviewBtn').addEventListener('click', () => {
            this.startQuickReview();
        });
        
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshDashboard();
        });
        
        document.getElementById('batchReviewBtn').addEventListener('click', () => {
            this.startBatchReview();
        });
        
        document.getElementById('createDiscoveryBtn').addEventListener('click', () => {
            this.showCreateDiscovery();
        });
        
        document.getElementById('loadMoreDiscoveries').addEventListener('click', () => {
            this.loadMoreDiscoveries();
        });

        const refreshArchivedBtn = document.getElementById('refreshArchivedBtn');
        if (refreshArchivedBtn) {
            refreshArchivedBtn.addEventListener('click', () => {
                this.loadArchivedDiscoveries();
                this.loadArchivedDidYouKnows();
            });
        }
        
        document.getElementById('viewAllActivity').addEventListener('click', () => {
            this.showSection('review');
        });
        
        document.getElementById('timeFilter').addEventListener('change', (e) => {
            this.filterByTime(e.target.value);
        });
        
        document.getElementById('reviewFilter').addEventListener('change', (e) => {
            this.filterReviewQueue(e.target.value);
        });

        const didYouKnowForm = document.getElementById('didYouKnowForm');
        if (didYouKnowForm) {
            didYouKnowForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createDidYouKnow();
            });
        }

        const refreshFactsBtn = document.getElementById('refreshFactsBtn');
        if (refreshFactsBtn) {
            refreshFactsBtn.addEventListener('click', () => {
                this.loadDidYouKnows();
            });
        }
        
    }
    
    setupNavigation() {
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                
                document.querySelectorAll('.nav-item').forEach(nav => {
                    nav.classList.remove('active');
                });
                
                item.classList.add('active');
                
                const section = item.dataset.section;
                this.showSection(section);
            });
        });
    }
    
    showSection(section) {
        document.querySelectorAll('.dashboard-section').forEach(sec => {
            sec.style.display = 'none';
        });
        
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        document.getElementById(`${section}-section`).style.display = 'block';
        document.querySelector(`.nav-item[data-section="${section}"]`).classList.add('active');
        
        const titles = {
            'dashboard': 'Dashboard Overview',
            'review': 'Review Queue',
            'discoveries': 'Discoveries Management',
            'archived': 'Archived Discoveries',
            'did-you-know': 'Did You Know Manager'
        };
        document.getElementById('pageTitle').textContent = titles[section] || 'Archaeologist Dashboard';
        
        if (section === 'review') {
            this.loadReviewQueue();
        } else if (section === 'discoveries') {
            this.loadDiscoveries();
        } else if (section === 'archived') {
            this.loadArchivedDiscoveries();
            this.loadArchivedDidYouKnows();
        } else if (section === 'did-you-know') {
            this.loadDidYouKnows();
        }
    }

    createDidYouKnow() {
        const titleInput = document.getElementById('didYouKnowTitleInput');
        const factInput = document.getElementById('didYouKnowFactInput');
        const sourceInput = document.getElementById('didYouKnowSourceInput');

        if (!titleInput || !factInput) return;

        const title = titleInput.value.trim();
        const fact = factInput.value.trim();
        const source = sourceInput ? sourceInput.value.trim() : '';

        if (!title || !fact) {
            this.showError('Please provide both a title and a fact.');
            return;
        }

        const newFact = oricaData.createDidYouKnow({
            title: title,
            fact: fact,
            source: source,
            authorId: this.currentUser.id,
            authorName: this.currentUser.name
        });

        if (newFact) {
            this.showSuccess('Did You Know published successfully.');
            titleInput.value = '';
            factInput.value = '';
            if (sourceInput) sourceInput.value = '';
            this.loadDidYouKnows();
        }
    }

    archiveDidYouKnow(factId) {
        if (!confirm('Archive this Did You Know? It will stop showing on the homepage.')) {
            return;
        }

        const updated = oricaData.archiveDidYouKnow(factId);
        if (updated) {
            this.showSuccess('Did You Know archived.');
            this.loadDidYouKnows();
            this.loadArchivedDidYouKnows();
        } else {
            this.showError('Unable to archive this fact.');
        }
    }

    restoreDidYouKnow(factId) {
        if (!confirm('Restore this Did You Know? It will show on the homepage again.')) {
            return;
        }

        const updated = oricaData.updateDidYouKnow(factId, { isActive: true, archived: false });
        if (updated) {
            this.showSuccess('Did You Know restored.');
            this.loadDidYouKnows();
            this.loadArchivedDidYouKnows();
        } else {
            this.showError('Unable to restore this fact.');
        }
    }

    deleteDidYouKnow(factId) {
        if (!confirm('Delete this Did You Know permanently? This cannot be undone.')) {
            return;
        }

        const removed = oricaData.removeDidYouKnowPermanently(factId);
        if (removed) {
            this.showSuccess('Did You Know deleted permanently.');
            this.loadDidYouKnows();
            this.loadArchivedDidYouKnows();
        } else {
            this.showError('Unable to delete this fact.');
        }
    }
    
    getTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffMins < 60) {
            return `${diffMins}m ago`;
        } else if (diffHours < 24) {
            return `${diffHours}h ago`;
        } else {
            return `${diffDays}d ago`;
        }
    }
    
    // ======================
    // REVIEW FUNCTIONALITY
    // ======================
    
    startReview(submissionId) {
        console.log('Starting review for submission:', submissionId);
        const submission = oricaData.getSubmissionById(submissionId);
        if (!submission) {
            this.showError('Submission not found');
            return;
        }
        
        this.currentSubmission = submission;
        
        // Get collector info
        const collector = oricaData.getUserById(submission.collectorId);
        const collectorName = collector ? collector.name : 'Unknown Collector';
        
        // Format date
        const submittedDate = new Date(submission.submittedAt);
        const formattedDate = submittedDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const content = `
            <h3>Review Submission: ${submission.siteName}</h3>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin: 1.5rem 0;">
                <div>
                    <h4>Site Information</h4>
                    <p><strong>Site Name:</strong> ${submission.siteName}</p>
                    <p><strong>Location:</strong> ${submission.location}</p>
                    <p><strong>Country:</strong> ${submission.country}</p>
                    <p><strong>Sacred Site:</strong> ${submission.isSacred ? 'Yes' : 'No'}</p>
                    ${submission.latitude && submission.longitude ? 
                        `<p><strong>Coordinates:</strong> ${submission.latitude}, ${submission.longitude}</p>` : ''}
                </div>
                
                <div>
                    <h4>Submission Details</h4>
                    <p><strong>Submitted by:</strong> ${collectorName}</p>
                    <p><strong>Date:</strong> ${formattedDate}</p>
                    <p><strong>Storyteller:</strong> ${submission.storyteller?.name || 'Unknown'}</p>
                    <p><strong>Storyteller Age:</strong> ${submission.storyteller?.age || 'Unknown'}</p>
                    <p><strong>Contact Info:</strong> ${submission.contactInfo || 'Not provided'}</p>
                </div>
            </div>
            
            <h4>The Story / Oral History</h4>
            <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0; max-height: 200px; overflow-y: auto;">
                <p>${submission.story}</p>
            </div>
            
            ${submission.supportingInfo ? `
                <h4>Supporting Information</h4>
                <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0; max-height: 150px; overflow-y: auto;">
                    <p>${submission.supportingInfo}</p>
                </div>
            ` : ''}
            
            <h4>Review Decision</h4>
            <form id="reviewForm">
                <div style="margin: 1rem 0;">
                    <label class="radio-group" style="display: block; margin-bottom: 1rem;">
                        <input type="radio" name="reviewDecision" value="approve" checked>
                        <span><strong>Approve</strong> - Site is valid and should be added to database</span>
                    </label>
                    
                    <label class="radio-group" style="display: block; margin-bottom: 1rem;">
                        <input type="radio" name="reviewDecision" value="reject">
                        <span><strong>Reject</strong> - Site does not meet criteria</span>
                    </label>
                    
                    <label class="radio-group" style="display: block; margin-bottom: 1rem;">
                        <input type="radio" name="reviewDecision" value="needs_more_info">
                        <span><strong>Request More Info</strong> - Need additional details from collector</span>
                    </label>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Archaeologist Notes *</label>
                    <textarea class="form-input" rows="4" id="reviewNotes" required placeholder="Provide detailed review notes, justification for decision, suggestions for improvement..."></textarea>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Confidence Level</label>
                    <select class="form-input" id="confidenceLevel">
                        <option value="high">High Confidence</option>
                        <option value="medium" selected>Medium Confidence</option>
                        <option value="low">Low Confidence (Needs verification)</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label class="checkbox-group">
                        <input type="checkbox" id="createDiscovery" checked>
                        Create public discovery from this submission
                    </label>
                </div>
                
                <div id="discoveryFields" style="margin-top: 1rem; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-md);">
                    <h5>Discovery Settings (if approved)</h5>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 0.5rem;">
                        <div class="form-group">
                            <label class="form-label">Discovery Title</label>
                            <input type="text" class="form-input" id="discoveryTitle" value="${submission.siteName}">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Site Type</label>
                            <select class="form-input" id="discoveryType">
                                <option value="burial">Burial Site</option>
                                <option value="settlement">Settlement</option>
                                <option value="ritual">Ritual Site</option>
                                <option value="artifact">Artifact Deposit</option>
                                <option value="rockart">Rock Art</option>
                                <option value="oral_history" selected>Oral History Site</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Time Period</label>
                            <input type="text" class="form-input" id="discoveryPeriod" placeholder="e.g., Pre-colonial, 1800s...">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Significance</label>
                            <select class="form-input" id="discoverySignificance">
                                <option value="high">High</option>
                                <option value="medium" selected>Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </div>
                    </div>
                </div>
            </form>
            
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" id="cancelReviewBtn">
                    Cancel
                </button>
                <button type="button" class="btn btn-primary" id="submitReviewBtn">
                    Submit Review
                </button>
            </div>
        `;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-container">
                <div class="modal-header">
                    <h2>Review Submission</h2>
                    <button class="modal-close" id="modalCloseBtn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-content">
                    ${content}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Store reference to dashboard instance
        const dashboard = this;
        
        // Add event listeners
        const cancelBtn = modal.querySelector('#cancelReviewBtn');
        const submitBtn = modal.querySelector('#submitReviewBtn');
        const closeBtn = modal.querySelector('#modalCloseBtn');
        const createDiscoveryCheckbox = modal.querySelector('#createDiscovery');
        const discoveryFields = modal.querySelector('#discoveryFields');
        
        // Toggle discovery fields
        createDiscoveryCheckbox.addEventListener('change', function(e) {
            discoveryFields.style.display = e.target.checked ? 'block' : 'none';
        });
        
        // Cancel button
        cancelBtn.addEventListener('click', function() {
            modal.remove();
        });
        
        // Close button
        closeBtn.addEventListener('click', function() {
            modal.remove();
        });
        
        // Submit button - FIXED
        submitBtn.addEventListener('click', function() {
            console.log('Submit review button clicked');
            dashboard.submitReview(submissionId, modal);
        });
        
        // Close modal when clicking outside
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        // Close with Escape key
        const closeOnEscape = function(e) {
            if (e.key === 'Escape') {
                modal.remove();
                document.removeEventListener('keydown', closeOnEscape);
            }
        };
        document.addEventListener('keydown', closeOnEscape);
    }
    
    submitReview(submissionId, modal) {
        console.log('Submitting review for:', submissionId);
        
        // Get form values
        const decisionElement = modal.querySelector('input[name="reviewDecision"]:checked');
        if (!decisionElement) {
            this.showError('Please select a review decision');
            return;
        }
        
        const decision = decisionElement.value;
        const notes = modal.querySelector('#reviewNotes').value;
        const confidence = modal.querySelector('#confidenceLevel').value;
        const createDiscovery = modal.querySelector('#createDiscovery').checked;
        
        if (!notes.trim()) {
            this.showError('Please provide review notes');
            return;
        }
        
        // Determine status
        let status;
        switch(decision) {
            case 'approve':
                status = 'approved';
                break;
            case 'reject':
                status = 'rejected';
                break;
            case 'needs_more_info':
                status = 'needs_info';
                break;
            default:
                status = 'pending';
        }
        
        // Create review data
        const reviewData = {
            status: status,
            archaeologistId: this.currentUser.id,
            archaeologistName: this.currentUser.name,
            archaeologistNotes: notes,
            confidenceLevel: confidence,
            reviewedAt: new Date().toISOString()
        };
        
        console.log('Updating submission with:', reviewData);
        
        // Update submission
        const updated = oricaData.updateSubmission(submissionId, reviewData);
        
        if (!updated) {
            this.showError('Failed to update submission');
            return;
        }
        
        // If approved and should create discovery
        if (status === 'approved' && createDiscovery) {
            this.createDiscoveryFromSubmission(submissionId, modal);
        } else {
            // Close modal and refresh
            modal.remove();
            this.showSuccess(`Submission ${status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'marked as needs info'} successfully!`);
            this.refreshDashboard();
            this.showSection('review');
        }
    }
    
    createDiscoveryFromSubmission(submissionId, modal) {
        const submission = oricaData.getSubmissionById(submissionId);
        if (!submission) {
            this.showError('Submission not found');
            modal.remove();
            return;
        }
        
        const title = modal.querySelector('#discoveryTitle').value || submission.siteName;
        const siteType = modal.querySelector('#discoveryType').value;
        const period = modal.querySelector('#discoveryPeriod').value || 'Unknown period';
        const significance = modal.querySelector('#discoverySignificance').value;
        
        const discoveryData = {
            title: title,
            siteType: siteType,
            period: period,
            location: submission.location,
            country: submission.country,
            summary: `Oral history site documented by ${submission.storyteller?.name || 'local storyteller'}. ${submission.story.substring(0, 150)}...`,
            detailedReport: `**Oral History Record**\n\n${submission.story}\n\n**Submitted by:** ${oricaData.getUserById(submission.collectorId)?.name || 'Unknown collector'}\n**Storyteller:** ${submission.storyteller?.name || 'Unknown'}\n**Location:** ${submission.location}, ${submission.country}\n\n**Archaeologist Notes:**\n${submission.archaeologistNotes}`,
            scientificData: {
                artifactsFound: ['Oral history record'],
                estimatedAge: period,
                significance: significance
            },
            confidenceLevel: submission.confidenceLevel || 'medium',
            archaeologistId: this.currentUser.id,
            archaeologistName: this.currentUser.name,
            isPublic: true,
            image: 'https://images.unsplash.com/photo-1547234935-80c7145ec969?w=400&h=300&fit=crop',
            images: ['https://images.unsplash.com/photo-1547234935-80c7145ec969?w=400&h=300&fit=crop'],
            filesCount: 1,
            createdAt: new Date().toISOString(),
            likes: 0,
            views: 0,
            sourceSubmissionId: submissionId
        };
        
        const discovery = oricaData.createDiscovery(discoveryData);
        
        modal.remove();
        
        if (discovery) {
            this.showSuccess(`Submission approved and discovery "${discovery.title}" created successfully!`);
            
            // Update homepage discoveries
            this.updateHomepageDiscoveries(discovery);
            
            // Notify about new discovery
            localStorage.setItem('orica_new_discovery', JSON.stringify({
                id: discovery.id,
                title: discovery.title,
                time: Date.now()
            }));
        } else {
            this.showSuccess('Submission approved successfully!');
        }
        
        this.refreshDashboard();
        this.showSection('review');
    }
    
    quickReject(submissionId) {
        if (!confirm('Are you sure you want to reject this submission?')) {
            return;
        }
        
        console.log('Quick rejecting submission:', submissionId);
        const submission = oricaData.getSubmissionById(submissionId);
        if (!submission) {
            this.showError('Submission not found');
            return;
        }
        
        const reviewData = {
            status: 'rejected',
            archaeologistId: this.currentUser.id,
            archaeologistName: this.currentUser.name,
            archaeologistNotes: 'Quick rejection - insufficient information or does not meet criteria.',
            confidenceLevel: 'low',
            reviewedAt: new Date().toISOString()
        };
        
        const updated = oricaData.updateSubmission(submissionId, reviewData);
        
        if (updated) {
            this.showSuccess('Submission rejected successfully!');
            this.refreshDashboard();
            this.showSection('review');
        } else {
            this.showError('Failed to reject submission');
        }
    }
    
    startQuickReview() {
        const pendingSubmissions = oricaData.getPendingSubmissions();
        if (pendingSubmissions.length === 0) {
            this.showInfo('No submissions to review');
            return;
        }
        
        // Get the oldest pending submission
        const submission = pendingSubmissions.sort((a, b) => 
            new Date(a.submittedAt) - new Date(b.submittedAt)
        )[0];
        
        this.startReview(submission.id);
    }
    
    startBatchReview() {
        const pendingSubmissions = oricaData.getPendingSubmissions();
        if (pendingSubmissions.length === 0) {
            this.showInfo('No submissions for batch review');
            return;
        }
        
        this.showInfo(`Starting batch review for ${pendingSubmissions.length} submissions. Please review them one by one.`);
        this.startReview(pendingSubmissions[0].id);
    }
    
    viewSubmission(submissionId) {
        console.log('Viewing submission:', submissionId);
        const submission = oricaData.getSubmissionById(submissionId);
        if (!submission) {
            this.showError('Submission not found');
            return;
        }
        
        this.startReview(submissionId);
    }
    
    // ======================
    // DISCOVERY MANAGEMENT
    // ======================
    
    showCreateDiscovery() {
        this.selectedFiles = [];

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';

        modal.innerHTML = `
            <div class="modal-container">
                <div class="modal-header">
                    <h2>Create New Discovery</h2>
                    <button class="modal-close" type="button" id="newDiscoveryCloseBtn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-content">
                    <form id="newDiscoveryForm" data-discovery-form>
                        <div class="discovery-form-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                            <div class="form-group">
                                <label class="form-label">Discovery Title *</label>
                                <input type="text" class="form-input" id="newDiscoveryTitle" required placeholder="e.g., Ancient Burial Site in Western Kenya">
                            </div>

                            <div class="form-group">
                                <label class="form-label">Site Type *</label>
                                <select class="form-input" id="newDiscoveryType" required>
                                    <option value="">Select Type</option>
                                    <option value="burial">Burial Site</option>
                                    <option value="settlement">Settlement</option>
                                    <option value="ritual">Ritual Site</option>
                                    <option value="artifact">Artifact Deposit</option>
                                    <option value="rockart">Rock Art</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Time Period *</label>
                                <input type="text" class="form-input" id="newDiscoveryPeriod" placeholder="e.g., Iron Age (500-1500 AD)" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Confidence Level</label>
                                <select class="form-input" id="newDiscoveryConfidence">
                                    <option value="high">High Confidence</option>
                                    <option value="medium" selected>Medium Confidence</option>
                                    <option value="low">Low Confidence (Needs verification)</option>
                                </select>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Location *</label>
                                <input type="text" class="form-input" id="newDiscoveryLocation" required placeholder="e.g., Western Kenya, near Lake Victoria">
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Country *</label>
                                <select class="form-input" id="newDiscoveryCountry" required>
                                    <option value="">Select Country</option>
                                    <option value="Kenya">Kenya</option>
                                    <option value="Rwanda">Rwanda</option>
                                    <option value="Tanzania">Tanzania</option>
                                    <option value="Uganda">Uganda</option>
                                    <option value="Ethiopia">Ethiopia</option>
                                    <option value="Nigeria">Nigeria</option>
                                    <option value="Ghana">Ghana</option>
                                    <option value="South Africa">South Africa</option>
                                    <option value="Egypt">Egypt</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Public Summary *</label>
                                <textarea class="form-input" id="newDiscoverySummary" rows="4" required placeholder="A brief summary for public display..."></textarea>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Detailed Report</label>
                                <textarea class="form-input" id="newDiscoveryReport" rows="6" placeholder="Detailed archaeological analysis, findings, methodology..."></textarea>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Scientific Data</label>
                                <div class="scientific-data-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin: 1rem 0;">
                                    <div>
                                        <label class="form-label">Artifacts Found</label>
                                        <input type="text" class="form-input" id="newDiscoveryArtifacts" placeholder="Pottery, tools, beads...">
                                    </div>
                                    <div>
                                        <label class="form-label">Estimated Age</label>
                                        <input type="text" class="form-input" id="newDiscoveryEstimatedAge" placeholder="e.g., 800-1200 years">
                                    </div>
                                    <div>
                                        <label class="form-label">Significance</label>
                                        <select class="form-input" id="newDiscoverySignificance">
                                            <option value="high">High</option>
                                            <option value="medium" selected>Medium</option>
                                            <option value="low">Low</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">Photos & Documentation (Optional)</label>
                                <div class="file-upload-area" id="newDiscoveryUploadArea">
                                    <i class="fas fa-camera fa-2x"></i>
                                    <p style="margin: 0.5rem 0;">Drag & drop photos or click to upload</p>
                                    <p class="form-hint" style="margin-bottom: 1rem;">Supports JPG, PNG, GIF, WEBP. Max 5MB per file.</p>
                                    <input type="file" id="newDiscoveryImages" multiple accept="image/*" style="display: none;">
                                    <button type="button" class="btn btn-outline btn-small" id="newDiscoveryBrowseBtn">
                                        <i class="fas fa-folder-open"></i> Browse Files
                                    </button>
                                </div>

                                <div id="newDiscoveryPreview" style="margin-top: 1rem; display: none;">
                                    <h4>Selected Files</h4>
                                    <div id="newDiscoveryPreviewList" class="file-preview-grid"></div>
                                </div>
                            </div>
                        </div>

                        <div class="modal-footer">
                            <button type="button" class="btn btn-outline" id="newDiscoveryCancelBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="newDiscoverySubmitBtn">
                                <i class="fas fa-check"></i> Create Discovery
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const form = modal.querySelector('#newDiscoveryForm');
        if (form) {
            form.setAttribute('novalidate', 'novalidate');
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitDiscoveryForm(modal);
            });
        }

        const submitBtn = modal.querySelector('#newDiscoverySubmitBtn');
        if (submitBtn) {
            submitBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.submitDiscoveryForm(modal);
            });
        }

        const cancelBtn = modal.querySelector('#newDiscoveryCancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                modal.remove();
            });
        }

        const closeBtn = modal.querySelector('#newDiscoveryCloseBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.remove();
            });
        }

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        const closeOnEscape = (e) => {
            if (e.key === 'Escape') {
                modal.remove();
                document.removeEventListener('keydown', closeOnEscape);
            }
        };
        document.addEventListener('keydown', closeOnEscape);

        const uploadArea = modal.querySelector('#newDiscoveryUploadArea');
        const fileInput = modal.querySelector('#newDiscoveryImages');
        const browseBtn = modal.querySelector('#newDiscoveryBrowseBtn');
        const previewContainer = modal.querySelector('#newDiscoveryPreview');
        const previewList = modal.querySelector('#newDiscoveryPreviewList');

        if (uploadArea && fileInput && browseBtn && previewContainer && previewList) {
            uploadArea.addEventListener('click', (e) => {
                if (e.target !== browseBtn && e.target !== fileInput) {
                    fileInput.click();
                }
            });

            browseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                fileInput.click();
            });

            fileInput.addEventListener('change', (e) => {
                const files = Array.from(e.target.files || []);

                const validFiles = files.filter(file => {
                    const maxSize = 5 * 1024 * 1024;
                    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

                    if (file.size > maxSize) {
                        this.showError(`File "${file.name}" is too large. Max size is 5MB.`);
                        return false;
                    }

                    if (!validTypes.includes(file.type)) {
                        this.showError(`File "${file.name}" has unsupported format. Only images are allowed.`);
                        return false;
                    }

                    return true;
                });

                this.selectedFiles = validFiles;
                this.updateFilePreview(previewList, this.selectedFiles, previewContainer);
                previewContainer.style.display = this.selectedFiles.length > 0 ? 'block' : 'none';

                fileInput.value = '';
            });

            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = 'var(--accent-gold)';
                uploadArea.style.background = 'rgba(212, 175, 55, 0.05)';
            });

            uploadArea.addEventListener('dragleave', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = 'var(--border-color)';
                uploadArea.style.background = 'transparent';
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = 'var(--border-color)';
                uploadArea.style.background = 'transparent';

                const files = Array.from(e.dataTransfer.files || []);
                const dataTransfer = new DataTransfer();
                files.forEach(file => dataTransfer.items.add(file));
                fileInput.files = dataTransfer.files;

                const event = new Event('change', { bubbles: true });
                fileInput.dispatchEvent(event);
            });
        }
    }
    
    setupFileUpload(modal) {
        if (!modal) return;

        const uploadArea = modal.querySelector('#fileUploadArea');
        const fileInput = modal.querySelector('#discoveryImages');
        const browseBtn = modal.querySelector('#browseFilesBtn');
        const previewContainer = modal.querySelector('#filePreview');
        const previewList = modal.querySelector('#previewList');

        if (!uploadArea || !fileInput || !browseBtn || !previewContainer || !previewList) {
            console.warn('Discovery file upload elements not found. Uploads will be disabled.');
            return;
        }
        
        uploadArea.addEventListener('click', (e) => {
            if (e.target !== browseBtn && e.target !== fileInput) {
                fileInput.click();
            }
        });
        
        browseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            fileInput.click();
        });
        
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            
            const validFiles = files.filter(file => {
                const maxSize = 5 * 1024 * 1024;
                const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
                
                if (file.size > maxSize) {
                    this.showError(`File "${file.name}" is too large. Max size is 5MB.`);
                    return false;
                }
                
                if (!validTypes.includes(file.type)) {
                    this.showError(`File "${file.name}" has unsupported format. Only images are allowed.`);
                    return false;
                }
                
                return true;
            });
            
            this.selectedFiles = [...this.selectedFiles, ...validFiles];
            this.updateFilePreview(previewList, this.selectedFiles, previewContainer);
            
            if (this.selectedFiles.length > 0) {
                previewContainer.style.display = 'block';
            } else {
                previewContainer.style.display = 'none';
            }
            
            fileInput.value = '';
        });
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--accent-gold)';
            uploadArea.style.background = 'rgba(212, 175, 55, 0.05)';
        });
        
        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--border-color)';
            uploadArea.style.background = 'transparent';
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--border-color)';
            uploadArea.style.background = 'transparent';
            
            const files = Array.from(e.dataTransfer.files);
            const dataTransfer = new DataTransfer();
            files.forEach(file => dataTransfer.items.add(file));
            fileInput.files = dataTransfer.files;
            
            const event = new Event('change', { bubbles: true });
            fileInput.dispatchEvent(event);
        });
    }
    
    updateFilePreview(previewList, files, previewContainer = null) {
        previewList.innerHTML = '';
        
        files.forEach((file, index) => {
            const previewItem = document.createElement('div');
            previewItem.className = 'file-preview-item';
            
            const reader = new FileReader();
            reader.onload = (e) => {
                const imgPreview = document.createElement('img');
                imgPreview.src = e.target.result;
                imgPreview.className = 'file-preview-img';
                previewItem.appendChild(imgPreview);
            };
            reader.readAsDataURL(file);
            
            const icon = document.createElement('i');
            icon.className = 'fas fa-image';
            icon.style.cssText = 'color: #3498db; margin-bottom: 0.5rem;';
            
            const fileName = document.createElement('div');
            fileName.textContent = file.name.length > 15 ? file.name.substring(0, 15) + '...' : file.name;
            fileName.style.cssText = 'font-size: 0.8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';
            
            const fileSize = document.createElement('div');
            fileSize.textContent = this.formatFileSize(file.size);
            fileSize.style.cssText = 'font-size: 0.7rem; color: var(--text-muted); margin-top: 0.25rem;';
            
            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'remove-file-btn';
            removeBtn.innerHTML = '<i class="fas fa-times"></i>';
            removeBtn.onclick = () => {
                this.selectedFiles.splice(index, 1);
                this.updateFilePreview(previewList, this.selectedFiles, previewContainer);

                if (previewContainer && this.selectedFiles.length === 0) {
                    previewContainer.style.display = 'none';
                }
            };
            
            previewItem.appendChild(icon);
            previewItem.appendChild(fileName);
            previewItem.appendChild(fileSize);
            previewItem.appendChild(removeBtn);
            
            previewList.appendChild(previewItem);
        });
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    submitDiscoveryForm(modal) {
        console.log('Submitting discovery form...');

        const scope = modal || document;
        const titleInput = scope.querySelector('#newDiscoveryTitle') || scope.querySelector('#discoveryTitle');
        const siteTypeInput = scope.querySelector('#newDiscoveryType') || scope.querySelector('#discoveryType');
        const periodInput = scope.querySelector('#newDiscoveryPeriod') || scope.querySelector('#discoveryPeriod');
        const locationInput = scope.querySelector('#newDiscoveryLocation') || scope.querySelector('#discoveryLocation');
        const countryInput = scope.querySelector('#newDiscoveryCountry') || scope.querySelector('#discoveryCountry');
        const summaryInput = scope.querySelector('#newDiscoverySummary') || scope.querySelector('#discoverySummary');
        const reportInput = scope.querySelector('#newDiscoveryReport') || scope.querySelector('#discoveryReport');
        const artifactsInput = scope.querySelector('#newDiscoveryArtifacts') || scope.querySelector('#artifacts');
        const estimatedAgeInput = scope.querySelector('#newDiscoveryEstimatedAge') || scope.querySelector('#estimatedAge');
        const significanceInput = scope.querySelector('#newDiscoverySignificance') || scope.querySelector('#significance');
        const confidenceLevelInput = scope.querySelector('#newDiscoveryConfidence') || scope.querySelector('#confidenceLevel');
        const fileInput = scope.querySelector('#newDiscoveryImages') || scope.querySelector('#discoveryImages');

        if (!titleInput || !siteTypeInput || !periodInput || !locationInput || !countryInput || !summaryInput) {
            this.showError('Discovery form not found. Please reopen the form and try again.');
            return;
        }

        // Get form values
        const title = titleInput.value;
        const siteType = siteTypeInput.value;
        const period = periodInput.value;
        const location = locationInput.value;
        const country = countryInput.value;
        const summary = summaryInput.value;
        const detailedReport = reportInput ? reportInput.value : '';
        const artifacts = artifactsInput ? artifactsInput.value : '';
        const estimatedAge = estimatedAgeInput ? estimatedAgeInput.value : '';
        const significance = significanceInput ? significanceInput.value : 'medium';
        const confidenceLevel = confidenceLevelInput ? confidenceLevelInput.value : 'medium';
        
        // Validation
        if (!title || !siteType || !period || !location || !country || !summary) {
            this.showError('Please fill in all required fields (marked with *)');
            return;
        }
        
        // Convert the first image to Data URL if available
        let mainImage = '';
        const filesToUse = this.selectedFiles.length > 0
            ? this.selectedFiles
            : fileInput && fileInput.files ? Array.from(fileInput.files) : [];

        if (filesToUse.length > 0) {
            const reader = new FileReader();
            reader.onload = (e) => {
                mainImage = e.target.result;
                this.finishDiscoveryCreate({
                    title,
                    siteType,
                    period,
                    location,
                    country,
                    summary,
                    detailedReport,
                    artifacts,
                    estimatedAge,
                    significance,
                    confidenceLevel,
                    mainImage,
                    images: [mainImage],
                    filesCount: filesToUse.length,
                    modal
                });
            };
            
            reader.readAsDataURL(filesToUse[0]);
            return;
        }

        this.finishDiscoveryCreate({
            title,
            siteType,
            period,
            location,
            country,
            summary,
            detailedReport,
            artifacts,
            estimatedAge,
            significance,
            confidenceLevel,
            mainImage: '',
            images: [],
            filesCount: 0,
            modal
        });
    }

    finishDiscoveryCreate(payload) {
        const {
            title,
            siteType,
            period,
            location,
            country,
            summary,
            detailedReport,
            artifacts,
            estimatedAge,
            significance,
            confidenceLevel,
            mainImage,
            images,
            filesCount,
            modal
        } = payload;

        const formData = {
            title: title,
            siteType: siteType,
            period: period,
            location: location,
            country: country,
            summary: summary,
            detailedReport: detailedReport,
            scientificData: {
                artifactsFound: artifacts ? artifacts.split(',').map(item => item.trim()).filter(Boolean) : [],
                estimatedAge: estimatedAge,
                significance: significance
            },
            confidenceLevel: confidenceLevel,
            archaeologistId: this.currentUser.id,
            archaeologistName: this.currentUser.name,
            isPublic: true,
            image: mainImage,
            images: images,
            filesCount: filesCount,
            createdAt: new Date().toISOString(),
            likes: 0,
            views: 0
        };

        console.log('Creating discovery...');

        const discovery = oricaData.createDiscovery(formData);
        if (discovery) {
            console.log('Discovery created successfully:', discovery);
            
            if (modal && typeof modal.remove === 'function') {
                modal.remove();
            }
            this.showSuccess(`Discovery "${discovery.title}" created successfully! It is now public on the homepage.`);
            this.loadDiscoveries();
            this.showSection('discoveries');
            this.loadStatistics();
            this.updateHomepageDiscoveries(discovery);
            
            localStorage.setItem('orica_new_discovery', JSON.stringify({
                id: discovery.id,
                title: discovery.title,
                time: Date.now()
            }));
        } else {
            this.showError('Failed to create discovery. Please try again.');
        }
    }
    
    updateHomepageDiscoveries(discovery) {
        try {
            let homepageDiscoveries = JSON.parse(localStorage.getItem('orica_homepage_discoveries')) || [];
            
            homepageDiscoveries.unshift({
                id: discovery.id || Date.now(),
                title: discovery.title,
                summary: discovery.summary,
                location: discovery.location,
                country: discovery.country,
                period: discovery.period,
                siteType: discovery.siteType,
                image: discovery.image || 'https://images.unsplash.com/photo-1547234935-80c7145ec969?w=400&h=300&fit=crop',
                date: discovery.createdAt,
                likes: 0,
                views: 0
            });
            
            if (homepageDiscoveries.length > 6) {
                homepageDiscoveries = homepageDiscoveries.slice(0, 6);
            }
            
            localStorage.setItem('orica_homepage_discoveries', JSON.stringify(homepageDiscoveries));
        } catch (error) {
            console.error('Error updating homepage discoveries:', error);
        }
    }
    
    // ======================
    // DISCOVERY ACTION BUTTONS
    // ======================
    
    viewDiscovery(discoveryId) {
        console.log('Viewing discovery:', discoveryId);
        const discovery = oricaData.getDiscoveryById(discoveryId);
        if (!discovery) {
            this.showError('Discovery not found');
            return;
        }
        
        const date = this.getSafeDate(discovery.createdAt);
        const formattedDate = date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const content = `
            <h3>${discovery.title}</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin: 1.5rem 0;">
                <div>
                    <h4>Site Information</h4>
                    <p><strong>Location:</strong> ${discovery.location}</p>
                    <p><strong>Country:</strong> ${discovery.country}</p>
                    <p><strong>Type:</strong> ${discovery.siteType}</p>
                    <p><strong>Time Period:</strong> ${discovery.period}</p>
                </div>
                <div>
                    <h4>Publication Details</h4>
                    <p><strong>Published:</strong> ${formattedDate}</p>
                    <p><strong>Archaeologist:</strong> ${discovery.archaeologistName || 'Unknown'}</p>
                    <p><strong>Confidence:</strong> ${discovery.confidenceLevel || 'Medium'}</p>
                    <p><strong>Status:</strong> <span class="badge badge-success">Public</span></p>
                </div>
            </div>
            
            <h4>Public Summary</h4>
            <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0;">
                <p>${discovery.summary}</p>
            </div>
            
            ${discovery.detailedReport ? `
                <h4>Detailed Report</h4>
                <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0; max-height: 200px; overflow-y: auto;">
                    <p>${discovery.detailedReport}</p>
                </div>
            ` : ''}
            
            ${discovery.scientificData ? `
                <h4>Scientific Data</h4>
                <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0;">
                    ${discovery.scientificData.artifactsFound ? `<p><strong>Artifacts Found:</strong> ${Array.isArray(discovery.scientificData.artifactsFound) ? discovery.scientificData.artifactsFound.join(', ') : discovery.scientificData.artifactsFound}</p>` : ''}
                    ${discovery.scientificData.estimatedAge ? `<p><strong>Estimated Age:</strong> ${discovery.scientificData.estimatedAge}</p>` : ''}
                    ${discovery.scientificData.significance ? `<p><strong>Significance:</strong> ${discovery.scientificData.significance}</p>` : ''}
                </div>
            ` : ''}
            
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                    Close
                </button>
                <button type="button" class="btn btn-primary" onclick="archaeologistDashboard.shareDiscovery(${discoveryId}); this.closest('.modal-overlay').remove()">
                    <i class="fas fa-share-alt"></i> Share
                </button>
            </div>
        `;
        
        this.showModal('View Discovery', content);
    }
    
    editDiscovery(discoveryId) {
        console.log('Editing discovery:', discoveryId);
        const discovery = oricaData.getDiscoveryById(discoveryId);
        if (!discovery) {
            this.showError('Discovery not found');
            return;
        }
        
        this.currentDiscovery = discovery;
        
        const content = `
            <h3>Edit Discovery: ${discovery.title}</h3>
            <form id="editDiscoveryForm">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1rem 0;">
                    <div class="form-group">
                        <label class="form-label">Title *</label>
                        <input type="text" class="form-input" value="${discovery.title}" id="editTitle" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Site Type *</label>
                        <select class="form-input" id="editType" required>
                            <option value="burial" ${discovery.siteType === 'burial' ? 'selected' : ''}>Burial Site</option>
                            <option value="settlement" ${discovery.siteType === 'settlement' ? 'selected' : ''}>Settlement</option>
                            <option value="ritual" ${discovery.siteType === 'ritual' ? 'selected' : ''}>Ritual Site</option>
                            <option value="artifact" ${discovery.siteType === 'artifact' ? 'selected' : ''}>Artifact Deposit</option>
                            <option value="rockart" ${discovery.siteType === 'rockart' ? 'selected' : ''}>Rock Art</option>
                            <option value="other" ${!['burial', 'settlement', 'ritual', 'artifact', 'rockart'].includes(discovery.siteType) ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Time Period *</label>
                        <input type="text" class="form-input" value="${discovery.period || ''}" id="editPeriod" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Location *</label>
                        <input type="text" class="form-input" value="${discovery.location}" id="editLocation" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Country *</label>
                        <select class="form-input" id="editCountry" required>
                            <option value="Kenya" ${discovery.country === 'Kenya' ? 'selected' : ''}>Kenya</option>
                            <option value="Rwanda" ${discovery.country === 'Rwanda' ? 'selected' : ''}>Rwanda</option>
                            <option value="Tanzania" ${discovery.country === 'Tanzania' ? 'selected' : ''}>Tanzania</option>
                            <option value="Uganda" ${discovery.country === 'Uganda' ? 'selected' : ''}>Uganda</option>
                            <option value="Ethiopia" ${discovery.country === 'Ethiopia' ? 'selected' : ''}>Ethiopia</option>
                            <option value="Nigeria" ${discovery.country === 'Nigeria' ? 'selected' : ''}>Nigeria</option>
                            <option value="Ghana" ${discovery.country === 'Ghana' ? 'selected' : ''}>Ghana</option>
                            <option value="South Africa" ${discovery.country === 'South Africa' ? 'selected' : ''}>South Africa</option>
                            <option value="Egypt" ${discovery.country === 'Egypt' ? 'selected' : ''}>Egypt</option>
                            <option value="Other" ${discovery.country === 'Other' ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Public Summary *</label>
                    <textarea class="form-input" rows="4" id="editSummary" required>${discovery.summary}</textarea>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Detailed Report</label>
                    <textarea class="form-input" rows="6" id="editReport">${discovery.detailedReport || ''}</textarea>
                </div>
                
                <div class="form-group">
                    <label class="checkbox-group">
                        <input type="checkbox" id="editPublic" ${discovery.isPublic ? 'checked' : ''}>
                        Make this discovery public
                    </label>
                </div>
            </form>
            
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                    Cancel
                </button>
                <button type="button" class="btn btn-primary" onclick="archaeologistDashboard.saveDiscoveryEdit(${discovery.id})">
                    Save Changes
                </button>
            </div>
        `;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-container">
                <div class="modal-header">
                    <h2>Edit Discovery</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-content">
                    ${content}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    saveDiscoveryEdit(discoveryId) {
        const title = document.getElementById('editTitle').value;
        const siteType = document.getElementById('editType').value;
        const period = document.getElementById('editPeriod').value;
        const location = document.getElementById('editLocation').value;
        const country = document.getElementById('editCountry').value;
        const summary = document.getElementById('editSummary').value;
        const detailedReport = document.getElementById('editReport').value;
        const isPublic = document.getElementById('editPublic').checked;
        
        if (!title || !siteType || !period || !location || !country || !summary) {
            this.showError('Please fill in all required fields');
            return;
        }
        
        const updates = {
            title: title,
            siteType: siteType,
            period: period,
            location: location,
            country: country,
            summary: summary,
            detailedReport: detailedReport,
            isPublic: isPublic,
            updatedAt: new Date().toISOString()
        };
        
        const updated = oricaData.updateDiscovery(discoveryId, updates);
        if (updated) {
            this.showSuccess('Discovery updated successfully!');
            
            // Close all modals
            document.querySelectorAll('.modal-overlay').forEach(modal => modal.remove());
            
            this.loadDiscoveries();
            this.showSection('discoveries');
        } else {
            this.showError('Failed to update discovery');
        }
    }
    
    archiveDiscovery(discoveryId) {
        if (!confirm('Are you sure you want to archive this discovery? It will be removed from public view.')) {
            return;
        }
        
        console.log('Archiving discovery:', discoveryId);
        const discovery = oricaData.getDiscoveryById(discoveryId);
        if (!discovery) {
            this.showError('Discovery not found');
            return;
        }
        
        const updated = oricaData.updateDiscovery(discoveryId, {
            isPublic: false,
            archived: true,
            archivedAt: new Date().toISOString(),
            archivedBy: this.currentUser.id
        });
        
        if (updated) {
            this.showSuccess('Discovery archived successfully');
            this.loadDiscoveries();
            this.loadArchivedDiscoveries();
            
            // Also remove from homepage discoveries
            this.removeFromHomepageDiscoveries(discoveryId);
        } else {
            this.showError('Failed to archive discovery');
        }
    }

    restoreDiscovery(discoveryId) {
        if (!confirm('Restore this discovery to public view?')) {
            return;
        }

        const discovery = oricaData.getDiscoveryById(discoveryId);
        if (!discovery) {
            this.showError('Discovery not found');
            return;
        }

        const updated = oricaData.updateDiscovery(discoveryId, {
            isPublic: true,
            archived: false,
            archivedAt: null,
            archivedBy: null
        });

        if (updated) {
            this.showSuccess('Discovery restored successfully');
            this.updateHomepageDiscoveries(updated);
            this.loadDiscoveries();
            this.loadArchivedDiscoveries();
            this.loadStatistics();
        } else {
            this.showError('Failed to restore discovery');
        }
    }

    deleteDiscovery(discoveryId) {
        if (!confirm('Delete this discovery permanently? This cannot be undone.')) {
            return;
        }

        const removed = oricaData.removeDiscoveryPermanently(discoveryId);
        if (removed) {
            this.removeFromHomepageDiscoveries(discoveryId);
            this.showSuccess('Discovery deleted permanently');
            this.loadDiscoveries();
            this.loadArchivedDiscoveries();
            this.loadStatistics();
        } else {
            this.showError('Failed to delete discovery');
        }
    }
    
    removeFromHomepageDiscoveries(discoveryId) {
        try {
            let homepageDiscoveries = JSON.parse(localStorage.getItem('orica_homepage_discoveries')) || [];
            homepageDiscoveries = homepageDiscoveries.filter(d => d.id !== discoveryId);
            localStorage.setItem('orica_homepage_discoveries', JSON.stringify(homepageDiscoveries));
        } catch (error) {
            console.error('Error removing from homepage discoveries:', error);
        }
    }
    
    shareDiscovery(discoveryId) {
        const discovery = oricaData.getDiscoveryById(discoveryId);
        if (!discovery) {
            this.showError('Discovery not found');
            return;
        }
        
        const shareUrl = `${window.location.origin}/index.html#discovery-${discoveryId}`;
        const shareText = `Check out this archaeological discovery on ORICA: ${discovery.title} - ${discovery.summary.substring(0, 100)}...`;
        
        const content = `
            <h3>Share Discovery</h3>
            <p>Share "${discovery.title}" with colleagues or the public.</p>
            
            <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0;">
                <p><strong>Share Link:</strong></p>
                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                    <input type="text" class="form-input" value="${shareUrl}" readonly style="flex: 1;">
                    <button class="btn btn-outline" onclick="navigator.clipboard.writeText('${shareUrl}'); this.innerHTML='<i class=\\'fas fa-check\\'></i> Copied!'; setTimeout(() => this.innerHTML='<i class=\\'fas fa-copy\\'></i> Copy', 2000)">
                        <i class="fas fa-copy"></i> Copy
                    </button>
                </div>
            </div>
            
            <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1.5rem;">
                <button class="btn btn-outline" onclick="window.open('https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}', '_blank')">
                    <i class="fab fa-twitter"></i> Twitter
                </button>
                <button class="btn btn-outline" onclick="window.open('https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}', '_blank')">
                    <i class="fab fa-linkedin"></i> LinkedIn
                </button>
                <button class="btn btn-outline" onclick="window.open('https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}', '_blank')">
                    <i class="fab fa-facebook"></i> Facebook
                </button>
                <button class="btn btn-outline" onclick="window.open('mailto:?subject=${encodeURIComponent(discovery.title)}&body=${encodeURIComponent(shareText + '\\n\\n' + shareUrl)}')">
                    <i class="fas fa-envelope"></i> Email
                </button>
            </div>
            
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                    Close
                </button>
            </div>
        `;
        
        this.showModal('Share Discovery', content);
    }
    
    // ======================
    // UTILITY METHODS
    // ======================
    
    showModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        
        modal.innerHTML = `
            <div class="modal-container">
                <div class="modal-header">
                    <h2>${title}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-content">
                    ${content}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    showSuccess(message) {
        this.showNotification(message, 'success');
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    showInfo(message) {
        this.showNotification(message, 'info');
    }
    
    showNotification(message, type = 'info') {
        const colors = {
            success: { bg: '#D4EDDA', text: '#155724', icon: 'fa-check-circle' },
            error: { bg: '#F8D7DA', text: '#721C24', icon: 'fa-exclamation-triangle' },
            info: { bg: '#D1ECF1', text: '#0C5460', icon: 'fa-info-circle' }
        };
        
        const color = colors[type] || colors.info;
        
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${color.bg};
            color: ${color.text};
            padding: 1rem 1.5rem;
            border-radius: var(--radius-md);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            display: flex;
            align-items: center;
            gap: 1rem;
            z-index: 9999;
            max-width: 400px;
            animation: slideIn 0.3s ease;
        `;
        
        notification.innerHTML = `
            <i class="fas ${color.icon}"></i>
            <div style="flex: 1;">
                <strong>${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
                <p style="margin: 0.25rem 0 0; font-size: 0.9rem;">${message}</p>
            </div>
            <button onclick="this.parentElement.remove()" style="background: none; border: none; color: ${color.text}; cursor: pointer; margin-left: auto;">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.remove();
            }
        }, 5000);
    }

    getSafeDate(value) {
        const date = new Date(value || Date.now());
        if (Number.isNaN(date.getTime())) {
            return new Date();
        }
        return date;
    }
    
    filterByTime(period) {
        this.showInfo(`Filtering data for: ${period}`);
    }
    
    filterReviewQueue(filter) {
        this.showInfo(`Filtering review queue: ${filter}`);
    }
    
    updateAnalytics(period) {
        this.showInfo(`Updating analytics for last ${period} days`);
    }
    
    exportAnalytics() {
        this.showInfo('Exporting analytics report...');
    }
    
    loadMoreDiscoveries() {
        this.showInfo('Loading more discoveries...');
    }
    
    refreshDashboard() {
        this.loadStatistics();
        this.loadReviewQueue();
        this.loadDiscoveries();
        this.loadArchivedDiscoveries();
        this.loadArchivedDidYouKnows();
        this.loadRecentActivity();
        this.showSuccess('Dashboard refreshed');
    }
}

// Initialize dashboardssss
let archaeologistDashboard;

document.addEventListener('DOMContentLoaded', function() {
    archaeologistDashboard = new ArchaeologistDashboard();
    window.archaeologistDashboard = archaeologistDashboard;
});

window.archaeologistDashboard = window.archaeologistDashboard || null;
