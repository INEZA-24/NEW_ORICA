// ORICA Collector Dashboard JavaScript
// Complete functionality for collector interface

class CollectorDashboard {
    constructor() {
        this.currentUser = null;
        this.currentStep = 1;
        this.totalSteps = 5;
        this.mediaFiles = {
            photos: [],
            audio: null
        };
        this.map = null;
        this.marker = null;
        this.isRecording = false;
        this.recorder = null;
        this.audioChunks = [];
        
        this.initDashboard();
    }
    
    initDashboard() {
        // Check authentication
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        if (!this.currentUser || this.currentUser.role !== 'collector') {
            window.location.href = 'login.html';
            return;
        }
        
        // Initialize dashboard
        this.loadUserInfo();
        this.loadStatistics();
        this.loadSubmissions();
        this.loadNotifications();
        this.setupEventListeners();
        this.initMap();
        this.setupNavigation();
    }
    
    loadUserInfo() {
        document.getElementById('collectorName').textContent = this.currentUser.name;
        document.getElementById('collectorRole').textContent = 'Collector';
        document.getElementById('collectorLocation').innerHTML = `<i class="fas fa-map-marker-alt"></i> ${this.currentUser.country || 'Not specified'}`;
    }
    
    loadStatistics() {
        const submissions = oricaData.getSubmissionsByCollector(this.currentUser.id);
        const discoveries = oricaData.getDiscoveries();
        
        // Count submissions by status
        const total = submissions.length;
        const approved = submissions.filter(s => s.status === 'approved').length;
        const pending = submissions.filter(s => s.status === 'pending').length;
        
        // Count discoveries from this collector's submissions
        const collectorDiscoveries = discoveries.filter(d => {
            if (!d.submissionId) return false;
            const submission = oricaData.getSubmissionById(d.submissionId);
            return submission && submission.collectorId === this.currentUser.id;
        }).length;
        
        document.getElementById('totalSubmissions').textContent = total;
        document.getElementById('approvedSubmissions').textContent = approved;
        document.getElementById('pendingSubmissions').textContent = pending;
        document.getElementById('discoveryCount').textContent = collectorDiscoveries;
    }
    
    loadSubmissions(filter = 'all') {
        const submissions = oricaData.getSubmissionsByCollector(this.currentUser.id);
        const tbody = document.getElementById('submissionsList');
        const noSubmissions = document.getElementById('noSubmissions');
        
        if (submissions.length === 0) {
            tbody.innerHTML = '';
            document.getElementById('submissionsTable').style.display = 'none';
            noSubmissions.style.display = 'block';
            return;
        }
        
        // Filter submissions
        let filteredSubmissions = submissions;
        if (filter !== 'all') {
            filteredSubmissions = submissions.filter(s => s.status === filter);
        }
        
        if (filteredSubmissions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-muted);">No submissions with selected status.</td></tr>';
            document.getElementById('submissionsTable').style.display = 'table';
            noSubmissions.style.display = 'none';
            return;
        }
        
        // Generate table rows
        let rows = '';
        filteredSubmissions.forEach(submission => {
            const date = new Date(submission.submittedAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            
            let statusClass = '';
            let statusText = '';
            switch(submission.status) {
                case 'pending':
                    statusClass = 'status-pending';
                    statusText = 'Under Review';
                    break;
                case 'approved':
                    statusClass = 'status-approved';
                    statusText = 'Approved';
                    break;
                case 'rejected':
                    statusClass = 'status-rejected';
                    statusText = 'Rejected';
                    break;
            }
            
            rows += `
                <tr>
                    <td><strong>${submission.siteName}</strong></td>
                    <td>${submission.location}</td>
                    <td>${formattedDate}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>
                        <button class="btn btn-outline btn-small" onclick="collectorDashboard.viewSubmission(${submission.id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        ${submission.status === 'pending' ? `
                            <button class="btn btn-outline btn-small" onclick="collectorDashboard.editSubmission(${submission.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        });
        
        tbody.innerHTML = rows;
        document.getElementById('submissionsTable').style.display = 'table';
        noSubmissions.style.display = 'none';
    }
    
    loadNotifications() {
        const notifications = oricaData.getUserNotifications(this.currentUser.id);
        const container = document.getElementById('notificationsList');
        const noNotifications = document.getElementById('noNotifications');
        const badge = document.getElementById('notificationCount');
        
        if (notifications.length === 0) {
            container.innerHTML = '';
            noNotifications.style.display = 'block';
            badge.textContent = '0';
            badge.style.display = 'none';
            return;
        }
        
        let notificationsHtml = '';
        notifications.forEach(notification => {
            const time = new Date(notification.createdAt);
            const formattedTime = time.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            let icon = 'fas fa-bell';
            if (notification.type === 'submission_reviewed') icon = 'fas fa-clipboard-check';
            if (notification.type === 'discovery_updated') icon = 'fas fa-map-marked-alt';
            
            notificationsHtml += `
                <div class="notification-item ${notification.read ? '' : 'unread'}" data-id="${notification.id}">
                    <div class="notification-icon">
                        <i class="${icon}"></i>
                    </div>
                    <div class="notification-content">
                        <h4>${notification.title}</h4>
                        <p>${notification.message}</p>
                        <div class="notification-time">${formattedTime}</div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = notificationsHtml;
        noNotifications.style.display = 'none';
        badge.textContent = notifications.filter(n => !n.read).length;
        badge.style.display = notifications.filter(n => !n.read).length > 0 ? 'flex' : 'none';
        
        // Add click events to notifications
        container.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => {
                const notificationId = parseInt(item.dataset.id);
                oricaData.markNotificationAsRead(notificationId);
                item.classList.remove('unread');
                this.loadNotifications();
            });
        });
    }
    
    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.showSection(section);
            });
        });
        
        // Form navigation
        document.getElementById('prevBtn').addEventListener('click', () => this.prevStep());
        document.getElementById('nextBtn').addEventListener('click', () => this.nextStep());
        document.getElementById('submitBtn').addEventListener('click', () => this.submitForm());
        
        // Get location button
        document.getElementById('getLocationBtn').addEventListener('click', () => this.getCurrentLocation());
        
        // Photo upload
        const photoUpload = document.getElementById('photoUpload');
        const photoUploadArea = document.getElementById('photoUploadArea');
        
        photoUploadArea.addEventListener('click', () => photoUpload.click());
        photoUpload.addEventListener('change', (e) => this.handlePhotoUpload(e));
        
        // Audio recording
        document.getElementById('recordBtn').addEventListener('click', () => this.toggleRecording());
        document.getElementById('audioUpload').addEventListener('change', (e) => this.handleAudioUpload(e));
        
        // Filter submissions
        document.getElementById('statusFilter').addEventListener('change', (e) => {
            this.loadSubmissions(e.target.value);
        });
        
        // Start first submission button
        document.getElementById('startFirstSubmission').addEventListener('click', () => {
            this.showSection('submit');
        });
        
        // Mark all notifications as read
        document.getElementById('markAllReadBtn').addEventListener('click', () => {
            // In a real app, you would mark all as read
            alert('In a full implementation, this would mark all notifications as read.');
        });
        
        // Help button
        document.getElementById('helpBtn').addEventListener('click', () => {
            this.showHelp();
        });
    }
    
    setupNavigation() {
        // Sidebar navigation
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Remove active class from all items
                document.querySelectorAll('.nav-item').forEach(nav => {
                    nav.classList.remove('active');
                });
                
                // Add active class to clicked item
                item.classList.add('active');
                
                // Show corresponding section
                const section = item.dataset.section;
                this.showSection(section);
            });
        });
    }
    
    showSection(section) {
        // Hide all sections
        document.querySelectorAll('.dashboard-section').forEach(sec => {
            sec.style.display = 'none';
        });
        
        // Remove active from all nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Show selected section
        document.getElementById(`${section}-section`).style.display = 'block';
        
        // Set active nav item
        document.querySelector(`.nav-item[data-section="${section}"]`).classList.add('active');
        
        // Update dashboard title
        const titles = {
            'submit': 'New Submission',
            'my-submissions': 'My Submissions',
            'notifications': 'Notifications',
            'guidelines': 'Guidelines'
        };
        document.getElementById('dashboardTitle').textContent = titles[section] || 'Dashboard';
    }
    
    initMap() {
        // Initialize map for location selection
        this.map = L.map('locationMap').setView([-1.9403, 29.8739], 8); // Center on Rwanda
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(this.map);
        
        // Add click event to map
        this.map.on('click', (e) => {
            this.updateLocation(e.latlng.lat, e.latlng.lng);
        });
    }
    
    getCurrentLocation() {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }
        
        document.getElementById('getLocationBtn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting location...';
        document.getElementById('getLocationBtn').disabled = true;
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                this.updateLocation(lat, lng);
                
                document.getElementById('getLocationBtn').innerHTML = '<i class="fas fa-map-marker-alt"></i> Get Current Location';
                document.getElementById('getLocationBtn').disabled = false;
            },
            (error) => {
                alert('Unable to retrieve your location. Please enter coordinates manually.');
                document.getElementById('getLocationBtn').innerHTML = '<i class="fas fa-map-marker-alt"></i> Get Current Location';
                document.getElementById('getLocationBtn').disabled = false;
            }
        );
    }
    
    updateLocation(lat, lng) {
        // Update form fields
        document.getElementById('latitude').value = lat.toFixed(6);
        document.getElementById('longitude').value = lng.toFixed(6);
        
        // Update map marker
        if (this.marker) {
            this.map.removeLayer(this.marker);
        }
        
        this.marker = L.marker([lat, lng]).addTo(this.map);
        this.map.setView([lat, lng], 12);
        
        // Add popup
        this.marker.bindPopup('Selected location').openPopup();
    }
    
    showStep(step) {
        // Hide all steps
        document.querySelectorAll('.form-step').forEach(stepEl => {
            stepEl.classList.remove('active');
        });
        
        // Show current step
        document.getElementById(`step-${step}`).classList.add('active');
        
        // Update progress indicators
        document.querySelectorAll('.progress-step').forEach(stepEl => {
            const stepNum = parseInt(stepEl.dataset.step);
            stepEl.classList.remove('active', 'completed');
            
            if (stepNum < step) {
                stepEl.classList.add('completed');
            } else if (stepNum === step) {
                stepEl.classList.add('active');
            }
        });
        
        // Update navigation buttons
        document.getElementById('prevBtn').disabled = step === 1;
        document.getElementById('nextBtn').style.display = step < this.totalSteps ? 'block' : 'none';
        document.getElementById('submitBtn').style.display = step === this.totalSteps ? 'block' : 'none';
        
        // If on review step, update review content
        if (step === this.totalSteps) {
            this.updateReview();
        }
    }
    
    nextStep() {
        if (this.currentStep < this.totalSteps) {
            // Validate current step before proceeding
            if (this.validateStep(this.currentStep)) {
                this.currentStep++;
                this.showStep(this.currentStep);
            }
        }
    }
    
    prevStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.showStep(this.currentStep);
        }
    }
    
    validateStep(step) {
        let isValid = true;
        
        switch(step) {
            case 1: // Site Information
                if (!document.getElementById('siteName').value.trim()) {
                    this.showError('siteName', 'Site name is required');
                    isValid = false;
                }
                if (!document.getElementById('country').value) {
                    this.showError('country', 'Please select a country');
                    isValid = false;
                }
                if (!document.getElementById('locationDesc').value.trim()) {
                    this.showError('locationDesc', 'Location description is required');
                    isValid = false;
                }
                break;
                
            case 2: // Storyteller Information
                if (!document.getElementById('storytellerName').value.trim()) {
                    this.showError('storytellerName', 'Storyteller name is required');
                    isValid = false;
                }
                if (!document.getElementById('knowledgeSource').value) {
                    this.showError('knowledgeSource', 'Please select knowledge source');
                    isValid = false;
                }
                break;
                
            case 3: // Archaeological Details
                if (!document.getElementById('siteType').value) {
                    this.showError('siteType', 'Please select site type');
                    isValid = false;
                }
                if (!document.getElementById('timePeriod').value) {
                    this.showError('timePeriod', 'Please select time period');
                    isValid = false;
                }
                if (!document.getElementById('story').value.trim() || document.getElementById('story').value.trim().length < 200) {
                    this.showError('story', 'Story must be at least 200 characters');
                    isValid = false;
                }
                break;
                
            case 4: // Media (optional, no validation needed)
                break;
                
            case 5: // Review
                if (!document.getElementById('confirmAccuracy').checked) {
                    alert('Please confirm the accuracy of your submission');
                    isValid = false;
                }
                if (!document.getElementById('confirmPermission').checked) {
                    alert('Please confirm you have necessary permissions');
                    isValid = false;
                }
                break;
        }
        
        return isValid;
    }
    
    showError(fieldId, message) {
        const field = document.getElementById(fieldId);
        field.style.borderColor = '#dc3545';
        
        // Create or update error message
        let errorEl = field.nextElementSibling;
        if (!errorEl || !errorEl.classList.contains('error-message')) {
            errorEl = document.createElement('div');
            errorEl.className = 'error-message';
            field.parentNode.insertBefore(errorEl, field.nextSibling);
        }
        
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        
        // Scroll to error
        field.scrollIntoView({ behavior: 'smooth', block: 'center' });
        field.focus();
    }
    
    updateReview() {
        // Site Information
        const siteInfo = `
            <p><strong>Site Name:</strong> ${document.getElementById('siteName').value}</p>
            <p><strong>Location:</strong> ${document.getElementById('locationDesc').value}, ${document.getElementById('country').options[document.getElementById('country').selectedIndex].text}</p>
            <p><strong>Coordinates:</strong> ${document.getElementById('latitude').value || 'Not specified'}, ${document.getElementById('longitude').value || 'Not specified'}</p>
        `;
        document.getElementById('reviewSiteInfo').innerHTML = siteInfo;
        
        // Storyteller Details
        const storytellerInfo = `
            <p><strong>Name:</strong> ${document.getElementById('storytellerName').value}</p>
            <p><strong>Age:</strong> ${document.getElementById('storytellerAge').value || 'Not specified'}</p>
            <p><strong>Community:</strong> ${document.getElementById('storytellerTribe').value || 'Not specified'}</p>
            <p><strong>Role:</strong> ${document.getElementById('storytellerRole').value || 'Not specified'}</p>
            <p><strong>Knowledge Source:</strong> ${document.getElementById('knowledgeSource').options[document.getElementById('knowledgeSource').selectedIndex].text}</p>
        `;
        document.getElementById('reviewStoryteller').innerHTML = storytellerInfo;
        
        // Archaeological Context
        const evidence = Array.from(document.querySelectorAll('input[name="evidence"]:checked'))
            .map(cb => cb.value)
            .join(', ');
        
        const contextInfo = `
            <p><strong>Site Type:</strong> ${document.getElementById('siteType').options[document.getElementById('siteType').selectedIndex].text}</p>
            <p><strong>Time Period:</strong> ${document.getElementById('timePeriod').options[document.getElementById('timePeriod').selectedIndex].text}</p>
            <p><strong>Visible Evidence:</strong> ${evidence || 'None specified'}</p>
            <p><strong>Sacred Site:</strong> ${document.querySelector('input[name="isSacred"]:checked').value === 'yes' ? 'Yes' : 'No'}</p>
            <p><strong>Permission to Share:</strong> ${document.querySelector('input[name="permission"]:checked').value === 'yes' ? 'Yes' : 'No'}</p>
            <p><strong>Story Preview:</strong> ${document.getElementById('story').value.substring(0, 200)}...</p>
        `;
        document.getElementById('reviewContext').innerHTML = contextInfo;
        
        // Media Attachments
        const mediaInfo = `
            <p><strong>Photos:</strong> ${this.mediaFiles.photos.length} uploaded</p>
            <p><strong>Audio:</strong> ${this.mediaFiles.audio ? '1 uploaded' : 'None'}</p>
            <p><strong>Additional Notes:</strong> ${document.getElementById('additionalNotes').value || 'None'}</p>
        `;
        document.getElementById('reviewMedia').innerHTML = mediaInfo;
    }
    
    handlePhotoUpload(event) {
        const files = Array.from(event.target.files);
        
        // Limit to 5 photos
        if (this.mediaFiles.photos.length + files.length > 5) {
            alert('Maximum 5 photos allowed. Please select fewer photos.');
            return;
        }
        
        files.forEach(file => {
            // Check file type
            if (!file.type.startsWith('image/')) {
                alert(`File ${file.name} is not an image.`);
                return;
            }
            
            // Check file size (5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert(`File ${file.name} is too large. Maximum size is 5MB.`);
                return;
            }
            
            // Create preview
            const reader = new FileReader();
            reader.onload = (e) => {
                const previewItem = document.createElement('div');
                previewItem.className = 'file-preview-item';
                previewItem.innerHTML = `
                    <img src="${e.target.result}" alt="Preview">
                    <button class="remove-file" data-name="${file.name}">
                        <i class="fas fa-times"></i>
                    </button>
                `;
                
                document.getElementById('photoPreview').appendChild(previewItem);
                
                // Add remove functionality
                previewItem.querySelector('.remove-file').addEventListener('click', () => {
                    this.removePhoto(file.name);
                    previewItem.remove();
                });
            };
            reader.readAsDataURL(file);
            
            // Store file reference
            this.mediaFiles.photos.push({
                name: file.name,
                file: file,
                url: URL.createObjectURL(file)
            });
        });
        
        // Reset file input
        event.target.value = '';
    }
    
    removePhoto(fileName) {
        this.mediaFiles.photos = this.mediaFiles.photos.filter(photo => photo.name !== fileName);
    }
    
    async toggleRecording() {
        if (!this.isRecording) {
            await this.startRecording();
        } else {
            this.stopRecording();
        }
    }
    
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.recorder = new MediaRecorder(stream);
            this.audioChunks = [];
            
            this.recorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };
            
            this.recorder.onstop = () => {
                const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
                this.mediaFiles.audio = {
                    name: `recording_${Date.now()}.webm`,
                    file: audioBlob,
                    url: URL.createObjectURL(audioBlob)
                };
                
                // Create audio preview
                this.createAudioPreview();
            };
            
            this.recorder.start();
            this.isRecording = true;
            
            // Update UI
            document.getElementById('recordBtn').classList.add('recording');
            document.getElementById('recordBtn').innerHTML = '<i class="fas fa-stop"></i>';
            document.getElementById('recordingStatus').textContent = 'Recording... Click to stop';
            document.getElementById('audioVisualizer').querySelector('.audio-wave').style.display = 'block';
        } catch (error) {
            console.error('Error accessing microphone:', error);
            alert('Unable to access microphone. Please check permissions.');
        }
    }
    
    stopRecording() {
        if (this.recorder && this.isRecording) {
            this.recorder.stop();
            this.isRecording = false;
            
            // Update UI
            document.getElementById('recordBtn').classList.remove('recording');
            document.getElementById('recordBtn').innerHTML = '<i class="fas fa-microphone"></i>';
            document.getElementById('recordingStatus').textContent = 'Recording saved';
            document.getElementById('audioVisualizer').querySelector('.audio-wave').style.display = 'none';
            
            // Stop all tracks
            this.recorder.stream.getTracks().forEach(track => track.stop());
        }
    }
    
    createAudioPreview() {
        const preview = document.getElementById('audioPreview');
        preview.innerHTML = `
            <div class="file-preview-item" style="width: auto; padding: 1rem;">
                <audio controls style="width: 300px;">
                    <source src="${this.mediaFiles.audio.url}" type="audio/webm">
                    Your browser does not support audio playback.
                </audio>
                <button class="remove-file" onclick="collectorDashboard.removeAudio()" style="position: static; margin-left: 1rem;">
                    <i class="fas fa-times"></i> Remove
                </button>
            </div>
        `;
    }
    
    removeAudio() {
        this.mediaFiles.audio = null;
        document.getElementById('audioPreview').innerHTML = '';
    }
    
    handleAudioUpload(event) {
        const file = event.target.files[0];
        
        if (!file.type.startsWith('audio/')) {
            alert('Please select an audio file.');
            return;
        }
        
        if (file.size > 10 * 1024 * 1024) {
            alert('Audio file is too large. Maximum size is 10MB.');
            return;
        }
        
        this.mediaFiles.audio = {
            name: file.name,
            file: file,
            url: URL.createObjectURL(file)
        };
        
        this.createAudioPreview();
        event.target.value = '';
    }
    
    async submitForm() {
        if (!this.validateStep(5)) {
            return;
        }
        
        // Show loading state
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        document.getElementById('submitBtn').disabled = true;
        
        // Collect form data
        const submissionData = {
            siteName: document.getElementById('siteName').value,
            location: document.getElementById('locationDesc').value,
            country: document.getElementById('country').value,
            latitude: document.getElementById('latitude').value ? parseFloat(document.getElementById('latitude').value) : null,
            longitude: document.getElementById('longitude').value ? parseFloat(document.getElementById('longitude').value) : null,
            storyteller: {
                name: document.getElementById('storytellerName').value,
                age: document.getElementById('storytellerAge').value ? parseInt(document.getElementById('storytellerAge').value) : null,
                tribe: document.getElementById('storytellerTribe').value || null,
                role: document.getElementById('storytellerRole').value || null
            },
            siteType: document.getElementById('siteType').value,
            period: document.getElementById('timePeriod').value,
            evidence: Array.from(document.querySelectorAll('input[name="evidence"]:checked')).map(cb => cb.value),
            story: document.getElementById('story').value,
            isSacred: document.querySelector('input[name="isSacred"]:checked').value === 'yes',
            permissionGranted: document.querySelector('input[name="permission"]:checked').value === 'yes',
            additionalNotes: document.getElementById('additionalNotes').value || '',
            collectorId: this.currentUser.id,
            knowledgeSource: document.getElementById('knowledgeSource').value
        };
        
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Create submission in database
        const newSubmission = oricaData.createSubmission(submissionData);
        
        // Show success message
        this.showSuccessMessage(newSubmission);
        
        // Reset form
        this.resetForm();
        
        // Update dashboard
        this.loadStatistics();
        this.loadSubmissions();
    }
    showSuccessMessage(submission) {
    const buttons = [
        {
            text: '<i class="fas fa-eye"></i> View Submission',
            class: 'btn btn-primary',
            action: `collectorDashboard.viewSubmission(${submission.id}); this.closest('.modal-overlay').remove()`
        },
        {
            text: '<i class="fas fa-list"></i> All Submissions',
            class: 'btn btn-outline',
            action: `this.closest('.modal-overlay').remove(); collectorDashboard.showSection('my-submissions')`
        }
    ];
    
    const content = `
        <div style="text-align: center;">
            <div style="font-size: 4rem; color: var(--accent-gold); margin-bottom: 1rem;">
                <i class="fas fa-check-circle"></i>
            </div>
            <h2 style="color: var(--soil-dark); margin-bottom: 1rem;">Submission Successful!</h2>
            <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">
                Your submission "<strong>${submission.siteName}</strong>" has been received and is now under review.
            </p>
            <div style="background: var(--bg-primary); padding: 1.5rem; border-radius: var(--radius-md); text-align: left; margin-bottom: 1.5rem;">
                <p style="margin: 0.5rem 0;"><strong>Submission ID:</strong> ORICA-${submission.id}</p>
                <p style="margin: 0.5rem 0;"><strong>Status:</strong> <span class="status-badge status-pending">Under Review</span></p>
                <p style="margin: 0.5rem 0;"><strong>Submitted:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <p style="color: var(--text-muted); margin-bottom: 1rem; font-size: 0.9rem;">
                You will be notified when an archaeologist reviews your submission.
            </p>
        </div>
    `;
    
    this.showModal('Submission Successful', content, buttons);
}
    
    resetForm() {
        // Reset all form fields
        document.getElementById('siteName').value = '';
        document.getElementById('country').value = '';
        document.getElementById('locationDesc').value = '';
        document.getElementById('latitude').value = '';
        document.getElementById('longitude').value = '';
        document.getElementById('storytellerName').value = '';
        document.getElementById('storytellerAge').value = '';
        document.getElementById('storytellerTribe').value = '';
        document.getElementById('storytellerRole').value = '';
        document.getElementById('knowledgeSource').value = '';
        document.getElementById('siteType').value = '';
        document.getElementById('timePeriod').value = '';
        document.querySelectorAll('input[name="evidence"]').forEach(cb => cb.checked = false);
        document.getElementById('story').value = '';
        document.querySelector('input[name="isSacred"][value="no"]').checked = true;
        document.querySelector('input[name="permission"][value="yes"]').checked = true;
        document.getElementById('additionalNotes').value = '';
        document.getElementById('confirmAccuracy').checked = false;
        document.getElementById('confirmPermission').checked = false;
        
        // Clear media
        this.mediaFiles = { photos: [], audio: null };
        document.getElementById('photoPreview').innerHTML = '';
        document.getElementById('audioPreview').innerHTML = '';
        
        // Reset map
        if (this.marker) {
            this.map.removeLayer(this.marker);
            this.marker = null;
        }
        this.map.setView([-1.9403, 29.8739], 8);
        
        // Reset to step 1
        this.currentStep = 1;
        this.showStep(1);
        
        // Reset submit button
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-paper-plane"></i> Submit to ORICA';
        document.getElementById('submitBtn').disabled = false;
    }
    
    viewSubmission(submissionId) {
        const submission = oricaData.getSubmissionById(submissionId);
        if (!submission) return;
        
        let modalContent = `
            <h2>${submission.siteName}</h2>
            <p><strong>Location:</strong> ${submission.location}, ${submission.country}</p>
            <p><strong>Submitted:</strong> ${new Date(submission.submittedAt).toLocaleDateString()}</p>
            <p><strong>Status:</strong> <span class="status-badge ${submission.status === 'pending' ? 'status-pending' : submission.status === 'approved' ? 'status-approved' : 'status-rejected'}">
                ${submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
            </span></p>
            
            <h3 style="margin-top: 1.5rem;">Storyteller Information</h3>
            <p><strong>Name:</strong> ${submission.storyteller.name}</p>
            ${submission.storyteller.age ? `<p><strong>Age:</strong> ${submission.storyteller.age}</p>` : ''}
            ${submission.storyteller.tribe ? `<p><strong>Community:</strong> ${submission.storyteller.tribe}</p>` : ''}
            ${submission.storyteller.role ? `<p><strong>Role:</strong> ${submission.storyteller.role}</p>` : ''}
            
            <h3 style="margin-top: 1.5rem;">Archaeological Details</h3>
            <p><strong>Site Type:</strong> ${submission.siteType}</p>
            <p><strong>Time Period:</strong> ${submission.period}</p>
            ${submission.evidence && submission.evidence.length > 0 ? `<p><strong>Evidence:</strong> ${submission.evidence.join(', ')}</p>` : ''}
            
            <h3 style="margin-top: 1.5rem;">The Story</h3>
            <div style="background: var(--bg-primary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0;">
                <p>${submission.story}</p>
            </div>
        `;
        
        if (submission.archaeologistNotes) {
            modalContent += `
                <h3 style="margin-top: 1.5rem;">Archaeologist Feedback</h3>
                <div style="background: #D4EDDA; color: #155724; padding: 1rem; border-radius: var(--radius-md);">
                    <p>${submission.archaeologistNotes}</p>
                    ${submission.reviewedAt ? `<p><small>Reviewed on ${new Date(submission.reviewedAt).toLocaleDateString()}</small></p>` : ''}
                </div>
            `;
        }
        
        if (submission.status === 'approved' && submission.id) {
            const discoveries = oricaData.getDiscoveries();
            const relatedDiscovery = discoveries.find(d => d.submissionId === submission.id);
            if (relatedDiscovery) {
                modalContent += `
                    <div style="background: var(--accent-gold); color: var(--soil-dark); padding: 1rem; border-radius: var(--radius-md); margin-top: 1.5rem;">
                        <h3><i class="fas fa-star"></i> Discovery Created!</h3>
                        <p>This submission has been published as a discovery: <strong>${relatedDiscovery.title}</strong></p>
                        <button onclick="alert('In a full version, this would open the discovery page.')" class="btn btn-primary" style="margin-top: 0.5rem;">
                            <i class="fas fa-external-link-alt"></i> View Discovery
                        </button>
                    </div>
                `;
            }
        }
        
        this.showModal('Submission Details', modalContent);
    }
    
    editSubmission(submissionId) {
        // In a full implementation, this would load the submission into the form for editing
        alert('Edit functionality would be implemented in a full version. For now, submissions cannot be edited after submission.');
    }
    
    showHelp() {
        const helpContent = `
            <h2><i class="fas fa-question-circle"></i> Collector Help Center</h2>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; margin: 2rem 0;">
                <div style="background: var(--bg-primary); padding: 1.5rem; border-radius: var(--radius-md);">
                    <h3><i class="fas fa-upload"></i> Submitting Stories</h3>
                    <p>Fill out all required fields in the submission form. The more detailed your submission, the better chance it has of being verified.</p>
                </div>
                
                <div style="background: var(--bg-primary); padding: 1.5rem; border-radius: var(--radius-md);">
                    <h3><i class="fas fa-clock"></i> Review Process</h3>
                    <p>Submissions are reviewed by professional archaeologists within 3-7 days. You'll receive notifications about status changes.</p>
                </div>
                
                <div style="background: var(--bg-primary); padding: 1.5rem; border-radius: var(--radius-md);">
                    <h3><i class="fas fa-star"></i> Successful Submissions</h3>
                    <p>Approved submissions may be published as archaeological discoveries, with credit given to you and the storyteller.</p>
                </div>
            </div>
            
            <div style="background: var(--accent-gold); color: var(--soil-dark); padding: 1rem; border-radius: var(--radius-md); margin-top: 1rem;">
                <p><strong>Need immediate assistance?</strong> Contact ORICA support at support@orica.africa or call +250 700 000 000.</p>
            </div>
        `;
        
        this.showModal('Help Center', helpContent);
    }
    
   showModal(title, content, buttons = []) {
    // Remove any existing modal
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    
    // Default buttons if none provided
    if (buttons.length === 0) {
        buttons = [
            {
                text: 'Close',
                class: 'btn btn-primary',
                action: 'close'
            }
        ];
    }
    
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
            <div class="modal-footer">
                ${buttons.map(btn => `
                    <button class="${btn.class}" onclick="${btn.action === 'close' ? 'this.closest(\'.modal-overlay\').remove()' : btn.action}">
                        ${btn.text}
                    </button>
                `).join('')}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    // Close with Escape key
    const closeOnEscape = (e) => {
        if (e.key === 'Escape') {
            modal.remove();
            document.removeEventListener('keydown', closeOnEscape);
        }
    };
    
    document.addEventListener('keydown', closeOnEscape);
    
    // Clean up event listener when modal is removed
    modal.addEventListener('remove', () => {
        document.removeEventListener('keydown', closeOnEscape);
    });
    
    return modal;
}
}

// Initialize dashboard when DOM is loaded
let collectorDashboard;

document.addEventListener('DOMContentLoaded', function() {
    collectorDashboard = new CollectorDashboard();
});

// Make dashboard instance available globally
window.collectorDashboard = collectorDashboard;