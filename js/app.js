// ORICA Main Application Logic
// Handles UI interactions, theme toggling, and main functionality

document.addEventListener('DOMContentLoaded', function() {
    // Initialize application
    initApp();
    
    // Set up event listeners
    setupEventListeners();
    
    // Load initial data
    loadHomepageData();
});

let didYouKnowIndex = 0;
let didYouKnowInterval = null;

function initApp() {
    // Set theme from shared theme handler when available
    if (window.oricaTheme && typeof window.oricaTheme.sync === 'function') {
        window.oricaTheme.sync();
    } else {
        const settings = oricaData.getSettings();
        const savedTheme = settings.theme || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeToggle(savedTheme);
    }
    
    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('current_user'));
    if (currentUser && window.location.pathname.includes('index.html')) {
        // User is logged in but on homepage, suggest going to dashboard
        showWelcomeBackMessage(currentUser);
    }
}

function setupEventListeners() {
    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle && !(window.oricaTheme && typeof window.oricaTheme.bind === 'function')) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }
    
    // Country filter
    const countryFilter = document.getElementById('countryFilter');
    if (countryFilter) {
        countryFilter.addEventListener('change', filterDiscoveriesByCountry);
    }
    
    // Type filter
    const typeFilter = document.getElementById('typeFilter');
    if (typeFilter) {
        typeFilter.addEventListener('change', filterDiscoveriesByType);
    }
    
    // Load more button
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', loadMoreDiscoveries);
    }
    
    // Judge access link
    const judgeAccess = document.getElementById('judgeAccess');
    if (judgeAccess) {
        judgeAccess.addEventListener('click', showJudgeAccess);
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    updateThemeToggle(newTheme);
    
    // Save preference
    oricaData.updateSettings({ theme: newTheme });
}

function updateThemeToggle(theme) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const sunIcon = themeToggle.querySelector('.fa-sun');
        const moonIcon = themeToggle.querySelector('.fa-moon');
        
        if (theme === 'dark') {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }
}

function toggleMobileMenu() {
    const nav = document.querySelector('.nav');
    if (nav) {
        nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
        
        if (nav.style.display === 'flex') {
            nav.style.flexDirection = 'column';
            nav.style.position = 'absolute';
            nav.style.top = '100%';
            nav.style.right = '0';
            nav.style.background = 'var(--bg-secondary)';
            nav.style.padding = 'var(--spacing-md)';
            nav.style.borderRadius = 'var(--radius-md)';
            nav.style.boxShadow = '0 4px 20px var(--shadow-heavy)';
            nav.style.zIndex = '1000';
            nav.style.gap = 'var(--spacing-md)';
            nav.style.minWidth = '200px';
        }
    }
}

function loadHomepageData() {
    // Update statistics
    updateStatistics();
    
    // Load discoveries
    loadDiscoveries();
    
    // Load map pins
    loadMapPins();

    // Load Did You Know facts
    loadDidYouKnow();
}

function loadDidYouKnow() {
    const card = document.getElementById('didYouKnowCard');
    if (!card) return;

    rotateDidYouKnow();
    startDidYouKnowRotation();
}

function getDidYouKnowPool() {
    const facts = oricaData.getDidYouKnows();
    return facts.filter(fact => fact.isActive !== false);
}

function rotateDidYouKnow() {
    const pool = getDidYouKnowPool();

    if (pool.length === 0) {
        renderDidYouKnow({
            title: 'Did You Know?',
            fact: 'New archaeological facts will appear here after verification.',
            authorName: 'ORICA Research Team',
            updatedAt: new Date().toISOString()
        });
        return;
    }

    if (didYouKnowIndex >= pool.length) {
        didYouKnowIndex = 0;
    }

    renderDidYouKnow(pool[didYouKnowIndex]);
}

function startDidYouKnowRotation() {
    if (didYouKnowInterval) {
        clearInterval(didYouKnowInterval);
    }

    didYouKnowInterval = setInterval(() => {
        const pool = getDidYouKnowPool();
        if (pool.length === 0) {
            rotateDidYouKnow();
            return;
        }

        didYouKnowIndex = (didYouKnowIndex + 1) % pool.length;
        renderDidYouKnow(pool[didYouKnowIndex]);
    }, 10000);
}

function renderDidYouKnow(fact) {
    const bodyEl = document.querySelector('.did-you-know-body');
    const titleEl = document.getElementById('didYouKnowTitle');
    const textEl = document.getElementById('didYouKnowText');
    const authorEl = document.getElementById('didYouKnowAuthor');
    const updatedEl = document.getElementById('didYouKnowUpdated');

    if (!titleEl || !textEl || !authorEl || !updatedEl) return;

    if (bodyEl) {
        bodyEl.classList.add('is-fading');
    }

    const updateContent = () => {
        titleEl.textContent = fact.title || 'Did You Know?';
        textEl.textContent = fact.fact || 'New archaeological facts will appear here.';
        authorEl.textContent = fact.authorName ? `By ${fact.authorName}` : 'By ORICA Archaeologist';

        const updatedDate = getSafeDate(fact.updatedAt || fact.createdAt);
        updatedEl.textContent = `Updated ${updatedDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        })}`;

        if (bodyEl) {
            requestAnimationFrame(() => {
                bodyEl.classList.remove('is-fading');
            });
        }
    };

    setTimeout(updateContent, 350);
}

function updateStatistics() {
    const stats = oricaData.getStatistics();
    
    const storiesCount = document.getElementById('storiesCount');
    const sitesCount = document.getElementById('sitesCount');
    const countriesCount = document.getElementById('countriesCount');
    
    if (storiesCount) storiesCount.textContent = stats.totalStories;
    if (sitesCount) sitesCount.textContent = stats.verifiedSites;
    if (countriesCount) countriesCount.textContent = stats.countriesCount;
}

function loadDiscoveries() {
    const discoveriesGrid = document.getElementById('discoveriesGrid');
    if (!discoveriesGrid) return;
    
    // Clear loading placeholders
    discoveriesGrid.innerHTML = '';
    
    // Always use approved/public discoveries from storage
    const discoveries = oricaData.getPublicDiscoveries();
    
    if (discoveries.length === 0) {
        discoveriesGrid.innerHTML = `
            <div class="no-discoveries">
                <i class="fas fa-search fa-3x"></i>
                <h3>No Discoveries Yet</h3>
                <p>Be the first to contribute to preserving Africa's history.</p>
            </div>
        `;
        return;
    }
    
    // Display first 6 discoveries
    const displayDiscoveries = discoveries.slice(0, 6);
    
    displayDiscoveries.forEach(discovery => {
        const discoveryCard = createDiscoveryCard(discovery);
        discoveriesGrid.appendChild(discoveryCard);
    });
    
    // Show notification if there's a new discovery
    checkForNewDiscovery();
}
function checkForNewDiscovery() {
    const newDiscoveryNotification = localStorage.getItem('orica_new_discovery');
    if (newDiscoveryNotification) {
        try {
            const notification = JSON.parse(newDiscoveryNotification);
            const timeDiff = Date.now() - notification.time;
            
            // Show notification if discovery was created in the last 5 minutes
            if (timeDiff < 5 * 60 * 1000) {
                setTimeout(() => {
                    showNotification(`New discovery added: "${notification.title}"`, 'success');
                }, 1000);
                
                // Clear the notification
                localStorage.removeItem('orica_new_discovery');
            }
        } catch (e) {
            console.error('Error parsing new discovery notification:', e);
        }
    }
}
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `toast toast-${type}`;
    
    notification.innerHTML = `
        <div class="toast-icon">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-triangle' : 'fa-info-circle'}"></i>
        </div>
        <div style="flex: 1;">
            <strong>${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
            <p style="margin: 0.25rem 0 0; font-size: 0.9rem;">${message}</p>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()" aria-label="Dismiss">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (document.body.contains(notification)) {
            notification.remove();
        }
    }, 5000);
}
function createDiscoveryCard(discovery) {
    const card = document.createElement('div');
    card.className = 'discovery-card';
    
    // Format date
    const date = getSafeDate(discovery.createdAt);
    const formattedDate = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    // Get site type icon
    const typeIcon = getSiteTypeIcon(discovery.siteType);
    
    // Use the actual image from the discovery data
    // If no image exists, use a fallback gradient
    const imageStyle = discovery.image 
        ? `background-image: url('${discovery.image}'); background-size: cover; background-position: center;`
        : 'background: linear-gradient(135deg, var(--soil-medium), var(--earth-red));';
    
    // IMPORTANT: Match the HTML structure from index.html
    card.innerHTML = `
        <div class="discovery-image" style="${imageStyle}">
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
            <p>${discovery.summary.substring(0, 120)}...</p>
            <div class="discovery-meta">
                <span><i class="far fa-calendar"></i> ${formattedDate}</span>
                <span><i class="fas fa-heart"></i> ${discovery.likes || 0}</span>
            </div>
            <button class="btn btn-outline btn-small" onclick="viewDiscoveryDetails(${discovery.id})">
                <i class="fas fa-eye"></i> View Details
            </button>
        </div>
    `;
    
    return card;
}
function getSiteTypeIcon(type) {
    const icons = {
        burial: 'fas fa-monument',
        settlement: 'fas fa-home',
        ritual: 'fas fa-church',
        artifact: 'fas fa-history',
        rockart: 'fas fa-paint-brush',
        default: 'fas fa-map-marker-alt'
    };
    
    return icons[type] || icons.default;
}

function loadMapPins() {
    const mapPins = document.getElementById('mapPins');
    if (!mapPins) return;
    
    const discoveries = oricaData.getPublicDiscoveries();
    
    // Clear existing pins
    mapPins.innerHTML = '';
    
    // Add pins for each discovery with coordinates
    discoveries.forEach(discovery => {
        if (discovery.latitude && discovery.longitude) {
            // Convert lat/long to SVG coordinates (simplified)
            const x = 400 + (discovery.longitude * 0.8);
            const y = 200 - (discovery.latitude * 0.8);
            
            // Only show if within Africa bounds
            if (x > 100 && x < 700 && y > 100 && y < 350) {
                const pin = createMapPin(x, y, discovery);
                mapPins.appendChild(pin);
            }
        }
    });
}

function createMapPin(x, y, discovery) {
    const pin = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    pin.innerHTML = `
        <circle cx="${x}" cy="${y}" r="8" fill="#D4AF37" stroke="#5D4037" stroke-width="2" class="map-pin"/>
        <title>${discovery.title} - ${discovery.location}</title>
    `;
    
    // Add hover effect
    const circle = pin.querySelector('circle');
    circle.addEventListener('mouseenter', () => {
        circle.setAttribute('r', '10');
        circle.setAttribute('fill', '#FFD54F');
    });
    
    circle.addEventListener('mouseleave', () => {
        circle.setAttribute('r', '8');
        circle.setAttribute('fill', '#D4AF37');
    });
    
    // Add click event
    circle.addEventListener('click', () => {
        viewDiscoveryDetails(discovery.id);
    });
    
    return pin;
}

function filterDiscoveriesByCountry() {
    const countryFilter = document.getElementById('countryFilter');
    const selectedCountry = countryFilter.value;
    
    if (selectedCountry === 'all') {
        loadDiscoveries();
        loadMapPins();
        return;
    }
    
    const discoveries = oricaData.getPublicDiscoveries();
    const filteredDiscoveries = discoveries.filter(discovery => 
        discovery.country && discovery.country.toLowerCase().includes(selectedCountry)
    );
    
    const discoveriesGrid = document.getElementById('discoveriesGrid');
    if (!discoveriesGrid) return;
    
    discoveriesGrid.innerHTML = '';
    
    if (filteredDiscoveries.length === 0) {
        discoveriesGrid.innerHTML = `
            <div class="no-discoveries">
                <i class="fas fa-search fa-3x"></i>
                <h3>No Discoveries in ${selectedCountry.charAt(0).toUpperCase() + selectedCountry.slice(1)}</h3>
                <p>Try selecting a different country.</p>
            </div>
        `;
    } else {
        filteredDiscoveries.forEach(discovery => {
            const discoveryCard = createDiscoveryCard(discovery);
            discoveriesGrid.appendChild(discoveryCard);
        });
    }
    
    // Also filter map pins
    filterMapPinsByCountry(selectedCountry);
}

function filterDiscoveriesByType() {
    const typeFilter = document.getElementById('typeFilter');
    const selectedType = typeFilter.value;
    
    if (selectedType === 'all') {
        loadDiscoveries();
        return;
    }
    
    const discoveries = oricaData.getPublicDiscoveries();
    const filteredDiscoveries = discoveries.filter(discovery => 
        discovery.siteType && discovery.siteType.toLowerCase().includes(selectedType)
    );
    
    const discoveriesGrid = document.getElementById('discoveriesGrid');
    if (!discoveriesGrid) return;
    
    discoveriesGrid.innerHTML = '';
    
    if (filteredDiscoveries.length === 0) {
        discoveriesGrid.innerHTML = `
            <div class="no-discoveries">
                <i class="fas fa-search fa-3x"></i>
                <h3>No ${selectedType} Discoveries</h3>
                <p>Try selecting a different site type.</p>
            </div>
        `;
    } else {
        filteredDiscoveries.forEach(discovery => {
            const discoveryCard = createDiscoveryCard(discovery);
            discoveriesGrid.appendChild(discoveryCard);
        });
    }
}

function filterMapPinsByCountry(country) {
    const mapPins = document.getElementById('mapPins');
    if (!mapPins) return;
    
    const pins = mapPins.querySelectorAll('g');
    pins.forEach(pin => {
        // In a real app, you would filter based on data
        // For now, just show/hide all
        if (country === 'all') {
            pin.style.display = 'block';
        } else {
            // Simplified - in reality you would filter by country
            pin.style.display = 'block';
        }
    });
}

function loadMoreDiscoveries() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) {
        loadMoreBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        loadMoreBtn.disabled = true;
        
        // Simulate loading delay
        setTimeout(() => {
            // In a real app, this would load more from server
            // For demo, just show a message
            alert('In a full implementation, this would load more discoveries from the database. For demo, all discoveries are already shown.');
            
            loadMoreBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Load More Discoveries';
            loadMoreBtn.disabled = false;
        }, 1000);
    }
}

function likeDiscovery(discoveryId) {
    const newLikes = oricaData.likeDiscovery(discoveryId);
    
    // Update like count in UI
    const likeButton = document.querySelector(`button[onclick="likeDiscovery(${discoveryId})"]`);
    if (likeButton) {
        likeButton.innerHTML = `<i class="fas fa-heart"></i> ${newLikes}`;
        likeButton.style.color = 'var(--accent-gold)';
    }
}

function viewDiscoveryDetails(discoveryId) {
    const discovery = oricaData.getDiscoveryById(discoveryId);
    if (!discovery) {
        alert('Discovery not found');
        return;
    }

    const date = getSafeDate(discovery.createdAt);
    const formattedDate = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    // Create modal with image
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    
    modal.innerHTML = `
        <div class="modal-container">
            <div class="modal-header">
                <h2>${discovery.title}</h2>
                <button class="modal-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-content">
                <div class="discovery-detail-image" style="width: 100%; height: 300px; background-image: url('${discovery.image || 'https://images.unsplash.com/photo-1547234935-80c7145ec969?w=400&h=300&fit=crop'}'); background-size: cover; background-position: center; border-radius: var(--radius-md); margin-bottom: 1.5rem;"></div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                    <div>
                        <h4>Site Information</h4>
                        <p><strong>Location:</strong> ${discovery.location}</p>
                        <p><strong>Country:</strong> ${discovery.country || 'Not specified'}</p>
                        <p><strong>Type:</strong> ${discovery.siteType}</p>
                        <p><strong>Time Period:</strong> ${discovery.period || 'Not specified'}</p>
                    </div>
                    <div>
                        <h4>Publication Details</h4>
                        <p><strong>Published:</strong> ${formattedDate}</p>
                        <p><strong>Archaeologist:</strong> ${discovery.archaeologistName || 'Unknown'}</p>
                        <p><strong>Confidence:</strong> ${discovery.confidenceLevel || 'Medium'}</p>
                        <p><strong>Likes:</strong> ${discovery.likes || 0}</p>
                    </div>
                </div>
                
                <h4>Summary</h4>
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
                
                <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); text-align: center;">
                    <button class="btn btn-outline share-discovery-btn" data-id="${discovery.id}">
                        <i class="fas fa-share-alt"></i> Share This Discovery
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add close functionality
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => {
        modal.remove();
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    // Add share functionality
    const shareBtn = modal.querySelector('.share-discovery-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', function() {
            const shareUrl = `${window.location.origin}/index.html#discovery-${discovery.id}`;
            const shareText = `Check out this archaeological discovery on ORICA: ${discovery.title} - ${discovery.summary.substring(0, 100)}...`;
            
            if (navigator.share) {
                navigator.share({
                    title: discovery.title,
                    text: shareText,
                    url: shareUrl
                });
            } else {
                navigator.clipboard.writeText(shareUrl).then(() => {
                    alert('Link copied to clipboard!');
                });
            }
        });
    }
}

function showWelcomeBackMessage(user) {
    // Create a welcome back message
    const welcomeMsg = document.createElement('div');
    welcomeMsg.className = 'welcome-back';
    welcomeMsg.innerHTML = `
        <div class="welcome-content">
            <p>Welcome back, ${user.name}! <a href="dashboard.html">Go to your dashboard</a></p>
            <button class="close-welcome">&times;</button>
        </div>
    `;
    
    welcomeMsg.className = 'welcome-back toast toast-info';
    
    document.body.appendChild(welcomeMsg);
    
    // Close button
    const closeBtn = welcomeMsg.querySelector('.close-welcome');
    closeBtn.addEventListener('click', () => {
        welcomeMsg.remove();
    });
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (document.body.contains(welcomeMsg)) {
            welcomeMsg.remove();
        }
    }, 5000);
}

function getSafeDate(value) {
    const date = new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) {
        return new Date();
    }
    return date;
}

function showJudgeAccess() {
    const password = prompt('Enter judge access password:');
    if (password === 'FLL2024' || password === 'orica2024') {
        window.location.href = 'admin.html';
    } else {
        alert('Access denied. Please contact the ORICA team for judge access.');
    }
}

// Make functions available globally
window.likeDiscovery = likeDiscovery;
window.viewDiscoveryDetails = viewDiscoveryDetails;
// Global logout function
window.logoutUser = function() {
    localStorage.removeItem('current_user');
    window.location.href = 'login.html';
};

// Add logout to all pages
document.addEventListener('DOMContentLoaded', function() {
    // Find all logout buttons/links
    const logoutButtons = document.querySelectorAll('[href*="logout"], [onclick*="logout"], .logout-btn');
    
    logoutButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            logoutUser();
        });
    });
});
