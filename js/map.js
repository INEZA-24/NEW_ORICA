// ORICA Interactive Map with Leaflet.js
// Real map of Africa with archaeological sites

class ORICAMap {
    constructor() {
        this.map = null;
        this.markers = [];
        this.clusterGroup = null;
        this.currentFilter = 'all';
        this.initMap();
    }
    
    initMap() {
        // Initialize map centered on Africa
        this.map = L.map('africaMap').setView([2, 20], 3);
        
        // Add OpenStreetMap tiles (free, no API key needed)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 12,
            minZoom: 2
        }).addTo(this.map);
        
        // Add a subtle terrain layer for better context
        L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
            maxZoom: 10,
            opacity: 0.3,
            attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
        }).addTo(this.map);
        
        // Add country borders (simplified GeoJSON would be better, but for demo we'll use markers)
        this.loadArchaeologicalSites();
        this.setupMapControls();
    }
    
    loadArchaeologicalSites() {
        const discoveries = oricaData.getPublicDiscoveries();
        const submissions = oricaData.getSubmissions();
        
        // Clear existing markers
        if (this.clusterGroup) {
            this.map.removeLayer(this.clusterGroup);
        }
        
        this.clusterGroup = L.markerClusterGroup({
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            maxClusterRadius: 40
        });
        
        // Add discoveries as verified sites
        discoveries.forEach(discovery => {
            if (discovery.latitude && discovery.longitude) {
                const marker = this.createDiscoveryMarker(discovery);
                this.clusterGroup.addLayer(marker);
                this.markers.push({ marker, type: 'discovery', data: discovery });
            }
        });
        
        // Add submissions as oral story locations
        submissions.forEach(submission => {
            if (submission.latitude && submission.longitude && submission.status !== 'rejected') {
                const marker = this.createSubmissionMarker(submission);
                this.clusterGroup.addLayer(marker);
                this.markers.push({ marker, type: 'submission', data: submission });
            }
        });
        
        this.map.addLayer(this.clusterGroup);
        
        // Fit bounds to show all markers
        if (this.markers.length > 0) {
            const group = new L.featureGroup(this.markers.map(m => m.marker));
            this.map.fitBounds(group.getBounds().pad(0.1));
        }
    }
    
    createDiscoveryMarker(discovery) {
        // Custom icon for verified sites
        const verifiedIcon = L.divIcon({
            html: `<div class="map-marker verified">
                     <i class="fas fa-monument"></i>
                   </div>`,
            className: 'custom-marker',
            iconSize: [40, 40],
            iconAnchor: [20, 40],
            popupAnchor: [0, -40]
        });
        
        const marker = L.marker([discovery.latitude, discovery.longitude], {
            icon: verifiedIcon
        });
        
        const popupContent = `
            <div class="map-popup">
                <h4>${discovery.title}</h4>
                <p><i class="fas fa-map-marker-alt"></i> ${discovery.location}</p>
                <p><i class="fas fa-history"></i> ${discovery.period || 'Unknown period'}</p>
                <p><i class="fas fa-tag"></i> ${discovery.siteType || 'Archaeological site'}</p>
                <p class="popup-summary">${discovery.summary}</p>
                <button onclick="viewDiscoveryDetails(${discovery.id})" class="btn-popup">
                    <i class="fas fa-binoculars"></i> View Details
                </button>
            </div>
        `;
        
        marker.bindPopup(popupContent, {
            maxWidth: 300,
            className: 'orica-popup'
        });
        
        return marker;
    }
    
    createSubmissionMarker(submission) {
        // Different icon for oral story locations
        const status = submission.status || 'pending';
        const iconClass = status === 'approved' ? 'approved' : 'pending';
        
        const submissionIcon = L.divIcon({
            html: `<div class="map-marker ${iconClass}">
                     <i class="fas fa-comment-alt"></i>
                   </div>`,
            className: 'custom-marker',
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -36]
        });
        
        const marker = L.marker([submission.latitude, submission.longitude], {
            icon: submissionIcon
        });
        
        const statusText = status === 'approved' ? 'Verified' : 
                          status === 'pending' ? 'Under Review' : 'Rejected';
        
        const popupContent = `
            <div class="map-popup">
                <h4>${submission.siteName}</h4>
                <p><i class="fas fa-map-marker-alt"></i> ${submission.location}</p>
                <p><i class="fas fa-user"></i> Storyteller: ${submission.storyteller?.name || 'Unknown'}</p>
                <p><i class="fas fa-clipboard-check"></i> Status: ${statusText}</p>
                <p class="popup-story">${submission.story.substring(0, 150)}...</p>
                ${status === 'approved' ? 
                    `<button onclick="viewDiscoveryFromSubmission(${submission.id})" class="btn-popup">
                        <i class="fas fa-external-link-alt"></i> View Discovery
                    </button>` : 
                    `<p><i>Awaiting archaeological review</i></p>`
                }
            </div>
        `;
        
        marker.bindPopup(popupContent, {
            maxWidth: 300,
            className: 'orica-popup'
        });
        
        return marker;
    }
    
    setupMapControls() {
        // Zoom in button
        document.getElementById('zoomInBtn')?.addEventListener('click', () => {
            this.map.zoomIn();
        });
        
        // Zoom out button
        document.getElementById('zoomOutBtn')?.addEventListener('click', () => {
            this.map.zoomOut();
        });
        
        // Reset view button
        document.getElementById('resetViewBtn')?.addEventListener('click', () => {
            this.map.setView([2, 20], 3);
        });
        
        // Country filter
        document.getElementById('countryFilter')?.addEventListener('change', (e) => {
            this.filterByCountry(e.target.value);
        });
        
        // Type filter
        document.getElementById('typeFilter')?.addEventListener('change', (e) => {
            this.filterByType(e.target.value);
        });
        
        // Add scale control
        L.control.scale({ imperial: false }).addTo(this.map);
        
        // Add fullscreen control (optional)
        if (this.map.requestFullscreen) {
            L.control.fullscreen({
                position: 'topright',
                title: {
                    'false': 'View Fullscreen',
                    'true': 'Exit Fullscreen'
                }
            }).addTo(this.map);
        }
    }
    
    filterByCountry(country) {
        if (country === 'all') {
            // Show all markers
            this.markers.forEach(({ marker }) => {
                marker.addTo(this.clusterGroup);
            });
        } else {
            // Filter markers by country
            this.markers.forEach(({ marker, data }) => {
                const markerCountry = data.country?.toLowerCase();
                if (markerCountry && markerCountry.includes(country)) {
                    marker.addTo(this.clusterGroup);
                } else {
                    this.clusterGroup.removeLayer(marker);
                }
            });
        }
        
        // Re-cluster
        this.clusterGroup.refreshClusters();
    }
    
    filterByType(type) {
        if (type === 'all') {
            // Show all markers
            this.markers.forEach(({ marker }) => {
                marker.addTo(this.clusterGroup);
            });
        } else {
            // Filter markers by type
            this.markers.forEach(({ marker, data }) => {
                const markerType = data.siteType?.toLowerCase();
                if (markerType && markerType.includes(type)) {
                    marker.addTo(this.clusterGroup);
                } else {
                    this.clusterGroup.removeLayer(marker);
                }
            });
        }
        
        // Re-cluster
        this.clusterGroup.refreshClusters();
    }
    
    addNewSite(lat, lng, data) {
        const marker = this.createDiscoveryMarker({
            ...data,
            latitude: lat,
            longitude: lng
        });
        
        this.clusterGroup.addLayer(marker);
        this.markers.push({ marker, type: 'discovery', data });
        
        // Fly to new marker
        this.map.flyTo([lat, lng], 8);
        
        // Open popup
        setTimeout(() => {
            marker.openPopup();
        }, 1000);
        
        return marker;
    }
}

// Initialize map when DOM is loaded
let oricaMap = null;

document.addEventListener('DOMContentLoaded', function() {
    // Wait a bit for the map container to be fully rendered
    setTimeout(() => {
        if (document.getElementById('africaMap')) {
            oricaMap = new ORICAMap();
        }
    }, 500);
});

// Helper function to view discovery from submission
function viewDiscoveryFromSubmission(submissionId) {
    const submissions = oricaData.getSubmissions();
    const submission = submissions.find(s => s.id === submissionId);
    
    if (submission) {
        alert(`Submission Details:\n\nSite: ${submission.siteName}\nLocation: ${submission.location}\nStoryteller: ${submission.storyteller?.name}\nStatus: ${submission.status}\n\nStory: ${submission.story.substring(0, 200)}...\n\nIn a full implementation, this would link to the discovery page.`);
    }
}

// Make functions available globally
window.viewDiscoveryFromSubmission = viewDiscoveryFromSubmission;