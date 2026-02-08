// ORICA Data Management System
// Handles all data operations using localStorage

class ORICAData {
    constructor() {
        this.initializeDatabase();
    }
    
    // Initialize database with sample data if empty
    initializeDatabase() {
        // Users database
        if (!localStorage.getItem('orica_users')) {
            const defaultUsers = [
                {
                    id: 1,
                    email: "collector@orica.africa",
                    password: "collector123",
                    name: "John Kamau",
                    role: "collector",
                    country: "Kenya",
                    region: "Western Kenya",
                    approved: true,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 2,
                    email: "archaeologist@orica.africa",
                    password: "arch123",
                    name: "Dr. Amina Okafor",
                    role: "archaeologist",
                    country: "Nigeria",
                    expertise: "Iron Age Archaeology",
                    institution: "University of Lagos",
                    approved: true,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 3,
                    email: "admin@orica.africa",
                    password: "admin123",
                    name: "System Administrator",
                    role: "admin",
                    approved: true,
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('orica_users', JSON.stringify(defaultUsers));
        }
        
        // Submissions database
        if (!localStorage.getItem('orica_submissions')) {
            const sampleSubmissions = [
                {
                    id: 1001,
                    siteName: "Ancient Burial Mounds",
                    location: "Near Lake Kivu, Western Rwanda",
                    country: "Rwanda",
                    latitude: -2.0000,
                    longitude: 29.5000,
                    storyteller: {
                        name: "Elder Mukamana",
                        age: 82,
                        tribe: "Banyarwanda",
                        role: "Community Elder"
                    },
                    siteType: "burial",
                    period: "pre_colonial",
                    story: "My grandfather showed me where our ancestors were buried. The mounds contain pottery and tools from the Iron Age. The site has been sacred for generations.",
                    isSacred: true,
                    permissionGranted: true,
                    photos: [],
                    audio: "",
                    collectorId: 1,
                    status: "approved",
                    archaeologistNotes: "High confidence site. Correlates with known Iron Age settlements in the region.",
                    submittedAt: "2024-02-15T10:30:00Z",
                    reviewedAt: "2024-02-20T14:20:00Z",
                    reviewedBy: 2
                },
                {
                    id: 1002,
                    siteName: "Rock Art Caves",
                    location: "Tsavo West, Kenya",
                    country: "Kenya",
                    latitude: -2.9833,
                    longitude: 38.4667,
                    storyteller: {
                        name: "Mzee Simba",
                        age: 75,
                        tribe: "Kamba",
                        role: "Traditional Healer"
                    },
                    siteType: "cave",
                    period: "ancient",
                    story: "The caves have paintings of animals and people. My father said they were made by our ancestors thousands of years ago. Only certain families know the location.",
                    isSacred: true,
                    permissionGranted: true,
                    photos: [],
                    audio: "",
                    collectorId: 1,
                    status: "pending",
                    submittedAt: "2024-03-01T09:15:00Z"
                }
            ];
            localStorage.setItem('orica_submissions', JSON.stringify(sampleSubmissions));
        }
        
        // Discoveries database
        if (!localStorage.getItem('orica_discoveries')) {
            localStorage.setItem('orica_discoveries', JSON.stringify([]));
        }
        
        // One-time cleanup for legacy demo discoveries
        if (!localStorage.getItem('orica_discoveries_migrated')) {
            try {
                const discoveries = JSON.parse(localStorage.getItem('orica_discoveries')) || [];
                const cleaned = discoveries.filter(d => ![2001, 2002].includes(d.id));
                localStorage.setItem('orica_discoveries', JSON.stringify(cleaned));
                
                const homepageDiscoveries = JSON.parse(localStorage.getItem('orica_homepage_discoveries')) || [];
                const cleanedHomepage = homepageDiscoveries.filter(d => ![2001, 2002].includes(d.id));
                localStorage.setItem('orica_homepage_discoveries', JSON.stringify(cleanedHomepage));
            } catch (e) {
                // If parsing fails, reset to empty to avoid demo data leaks
                localStorage.setItem('orica_discoveries', JSON.stringify([]));
                localStorage.setItem('orica_homepage_discoveries', JSON.stringify([]));
            }
            
            localStorage.setItem('orica_discoveries_migrated', 'true');
        }

        // Did You Know database
        if (!localStorage.getItem('orica_did_you_knows')) {
            const sampleFacts = [
                {
                    id: 1,
                    title: "Early Iron Smelting in Africa",
                    fact: "Archaeological evidence shows iron smelting in sub-Saharan Africa began as early as 1000 BCE, shaping farming and toolmaking across the continent.",
                    authorId: 2,
                    authorName: "Dr. Amina Okafor",
                    source: "ORICA Research Archive",
                    isActive: true,
                    createdAt: "2024-02-10T09:00:00Z",
                    updatedAt: "2024-02-10T09:00:00Z"
                },
                {
                    id: 2,
                    title: "Rock Art Story Maps",
                    fact: "Many African rock art sites are still mapped through oral traditions, helping archaeologists locate panels hidden in remote landscapes.",
                    authorId: 2,
                    authorName: "Dr. Amina Okafor",
                    source: "ORICA Field Notes",
                    isActive: true,
                    createdAt: "2024-03-05T12:30:00Z",
                    updatedAt: "2024-03-05T12:30:00Z"
                }
            ];
            localStorage.setItem('orica_did_you_knows', JSON.stringify(sampleFacts));
        }
        
        // Notifications database
        if (!localStorage.getItem('orica_notifications')) {
            localStorage.setItem('orica_notifications', JSON.stringify([]));
        }
        
        // Settings
        if (!localStorage.getItem('orica_settings')) {
            localStorage.setItem('orica_settings', JSON.stringify({
                theme: 'light',
                demoMode: true,
                lastReset: new Date().toISOString()
            }));
        }
    }
    
    // ===== USER MANAGEMENT =====
    getUsers() {
        return JSON.parse(localStorage.getItem('orica_users')) || [];
    }
    
    getUserById(id) {
        const users = this.getUsers();
        return users.find(user => user.id === id);
    }
    
    getUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }
    
    authenticateUser(email, password) {
        const user = this.getUserByEmail(email);
        if (user && user.password === password && user.approved) {
            // Remove password from session data
            const { password, ...userData } = user;
            return { success: true, user: userData };
        }
        return { success: false, message: "Invalid credentials or account not approved" };
    }
    
    createUser(userData) {
        const users = this.getUsers();
        const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
        
        const newUser = {
            id: newId,
            ...userData,
            approved: userData.role === 'admin', // Admins auto-approved
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem('orica_users', JSON.stringify(users));
        
        // Remove password from returned data
        const { password, ...userWithoutPassword } = newUser;
        return userWithoutPassword;
    }
    
    // ===== SUBMISSIONS MANAGEMENT =====
    getSubmissions() {
        return JSON.parse(localStorage.getItem('orica_submissions')) || [];
    }
    
    getSubmissionById(id) {
        const submissions = this.getSubmissions();
        return submissions.find(sub => sub.id === id);
    }
    
    getSubmissionsByCollector(collectorId) {
        const submissions = this.getSubmissions();
        return submissions.filter(sub => sub.collectorId === collectorId);
    }
    
    getPendingSubmissions() {
        const submissions = this.getSubmissions();
        return submissions.filter(sub => sub.status === 'pending');
    }
    
    createSubmission(submissionData) {
        const submissions = this.getSubmissions();
        const newId = submissions.length > 0 ? Math.max(...submissions.map(s => s.id)) + 1 : 1001;
        
        const newSubmission = {
            id: newId,
            ...submissionData,
            status: 'pending',
            submittedAt: new Date().toISOString()
        };
        
        submissions.push(newSubmission);
        localStorage.setItem('orica_submissions', JSON.stringify(submissions));
        return newSubmission;
    }
    
    updateSubmissionStatus(submissionId, status, archaeologistNotes = '', reviewedBy = null) {
        const submissions = this.getSubmissions();
        const index = submissions.findIndex(sub => sub.id === submissionId);
        
        if (index !== -1) {
            submissions[index].status = status;
            submissions[index].archaeologistNotes = archaeologistNotes;
            submissions[index].reviewedBy = reviewedBy;
            submissions[index].reviewedAt = new Date().toISOString();
            
            localStorage.setItem('orica_submissions', JSON.stringify(submissions));
            
            // Create notification for collector
            if (status === 'approved' || status === 'rejected') {
                this.createNotification({
                    userId: submissions[index].collectorId,
                    type: 'submission_reviewed',
                    title: `Your submission has been ${status}`,
                    message: `Submission "${submissions[index].siteName}" has been ${status} by an archaeologist.`,
                    relatedId: submissionId,
                    read: false
                });
            }
            
            return submissions[index];
        }
        return null;
    }

    updateSubmission(submissionId, updates = {}) {
        const submissions = this.getSubmissions();
        const index = submissions.findIndex(sub => sub.id === submissionId);

        if (index !== -1) {
            submissions[index] = {
                ...submissions[index],
                ...updates
            };

            localStorage.setItem('orica_submissions', JSON.stringify(submissions));

            // Create notification for collector when reviewed
            if (updates.status === 'approved' || updates.status === 'rejected') {
                this.createNotification({
                    userId: submissions[index].collectorId,
                    type: 'submission_reviewed',
                    title: `Your submission has been ${updates.status}`,
                    message: `Submission "${submissions[index].siteName}" has been ${updates.status} by an archaeologist.`,
                    relatedId: submissionId,
                    read: false
                });
            } else if (updates.status === 'needs_info') {
                this.createNotification({
                    userId: submissions[index].collectorId,
                    type: 'submission_needs_info',
                    title: 'More information requested',
                    message: `An archaeologist requested more information for "${submissions[index].siteName}".`,
                    relatedId: submissionId,
                    read: false
                });
            }

            return submissions[index];
        }
        return null;
    }
    
    // ===== DISCOVERIES MANAGEMENT =====
    getDiscoveries() {
        return JSON.parse(localStorage.getItem('orica_discoveries')) || [];
    }
    
    getPublicDiscoveries() {
        const discoveries = this.getDiscoveries();
        return discoveries.filter(discovery => discovery.isPublic);
    }
    
    getDiscoveryById(id) {
        const discoveries = this.getDiscoveries();
        return discoveries.find(discovery => discovery.id === id);
    }
    
    createDiscovery(discoveryData) {
        const discoveries = this.getDiscoveries();
        const newId = discoveries.length > 0 ? Math.max(...discoveries.map(d => d.id)) + 1 : 2001;
        
        const newDiscovery = {
            id: newId,
            ...discoveryData,
            likes: 0,
            shares: 0,
            views: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        discoveries.push(newDiscovery);
        localStorage.setItem('orica_discoveries', JSON.stringify(discoveries));
        return newDiscovery;
    }
    
    updateDiscovery(discoveryId, updates) {
        const discoveries = this.getDiscoveries();
        const index = discoveries.findIndex(d => d.id === discoveryId);
        
        if (index !== -1) {
            discoveries[index] = {
                ...discoveries[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            
            localStorage.setItem('orica_discoveries', JSON.stringify(discoveries));
            
            // Notify original collector if this was from a submission
            if (discoveries[index].submissionId) {
                const submission = this.getSubmissionById(discoveries[index].submissionId);
                if (submission) {
                    this.createNotification({
                        userId: submission.collectorId,
                        type: 'discovery_updated',
                        title: 'Discovery has been updated',
                        message: `The discovery based on your submission has been updated by an archaeologist.`,
                        relatedId: discoveryId,
                        read: false
                    });
                }
            }
            
            return discoveries[index];
        }
        return null;
    }
    
    deleteDiscovery(discoveryId, reason = '') {
        const discoveries = this.getDiscoveries();
        const index = discoveries.findIndex(d => d.id === discoveryId);
        
        if (index !== -1) {
            // Instead of deleting, mark as archived
            discoveries[index].isPublic = false;
            discoveries[index].archived = true;
            discoveries[index].archiveReason = reason;
            discoveries[index].archivedAt = new Date().toISOString();
            
            localStorage.setItem('orica_discoveries', JSON.stringify(discoveries));
            return true;
        }
        return false;
    }

    removeDiscoveryPermanently(discoveryId) {
        const discoveries = this.getDiscoveries();
        const filtered = discoveries.filter(d => d.id !== discoveryId);
        localStorage.setItem('orica_discoveries', JSON.stringify(filtered));
        return filtered.length !== discoveries.length;
    }
    
    likeDiscovery(discoveryId) {
        const discoveries = this.getDiscoveries();
        const index = discoveries.findIndex(d => d.id === discoveryId);
        
        if (index !== -1) {
            discoveries[index].likes = (discoveries[index].likes || 0) + 1;
            localStorage.setItem('orica_discoveries', JSON.stringify(discoveries));
            return discoveries[index].likes;
        }
        return 0;
    }

    // ===== DID YOU KNOW =====
    getDidYouKnows() {
        return JSON.parse(localStorage.getItem('orica_did_you_knows')) || [];
    }

    createDidYouKnow(factData) {
        const facts = this.getDidYouKnows();
        const newId = facts.length > 0 ? Math.max(...facts.map(f => f.id)) + 1 : 1;

        const newFact = {
            id: newId,
            ...factData,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        facts.unshift(newFact);
        localStorage.setItem('orica_did_you_knows', JSON.stringify(facts));
        return newFact;
    }

    updateDidYouKnow(factId, updates = {}) {
        const facts = this.getDidYouKnows();
        const index = facts.findIndex(f => f.id === factId);

        if (index !== -1) {
            facts[index] = {
                ...facts[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };

            localStorage.setItem('orica_did_you_knows', JSON.stringify(facts));
            return facts[index];
        }
        return null;
    }

    archiveDidYouKnow(factId) {
        return this.updateDidYouKnow(factId, { isActive: false, archived: true });
    }

    removeDidYouKnowPermanently(factId) {
        const facts = this.getDidYouKnows();
        const filtered = facts.filter(f => f.id !== factId);
        localStorage.setItem('orica_did_you_knows', JSON.stringify(filtered));
        return filtered.length !== facts.length;
    }
    
    // ===== NOTIFICATIONS =====
    createNotification(notificationData) {
        const notifications = JSON.parse(localStorage.getItem('orica_notifications')) || [];
        const newId = notifications.length > 0 ? Math.max(...notifications.map(n => n.id)) + 1 : 1;
        
        const newNotification = {
            id: newId,
            ...notificationData,
            createdAt: new Date().toISOString()
        };
        
        notifications.push(newNotification);
        localStorage.setItem('orica_notifications', JSON.stringify(notifications));
        return newNotification;
    }
    
    getUserNotifications(userId) {
        const notifications = JSON.parse(localStorage.getItem('orica_notifications')) || [];
        return notifications.filter(notif => notif.userId === userId && !notif.read);
    }
    
    markNotificationAsRead(notificationId) {
        const notifications = JSON.parse(localStorage.getItem('orica_notifications')) || [];
        const index = notifications.findIndex(n => n.id === notificationId);
        
        if (index !== -1) {
            notifications[index].read = true;
            localStorage.setItem('orica_notifications', JSON.stringify(notifications));
            return true;
        }
        return false;
    }
    
    // ===== STATISTICS =====
    getStatistics() {
        const submissions = this.getSubmissions();
        const discoveries = this.getPublicDiscoveries();
        const users = this.getUsers();
        
        const countries = new Set();
        submissions.forEach(sub => {
            if (sub.country) countries.add(sub.country);
        });
        discoveries.forEach(dis => {
            if (dis.country && dis.country !== 'Regional') countries.add(dis.country);
        });
        
        return {
            totalStories: submissions.length,
            verifiedSites: discoveries.length,
            pendingSubmissions: submissions.filter(s => s.status === 'pending').length,
            countriesCount: countries.size,
            totalCollectors: users.filter(u => u.role === 'collector' && u.approved).length,
            totalArchaeologists: users.filter(u => u.role === 'archaeologist' && u.approved).length,
            totalLikes: discoveries.reduce((sum, dis) => sum + (dis.likes || 0), 0)
        };
    }
    
    // ===== SETTINGS =====
    getSettings() {
        return JSON.parse(localStorage.getItem('orica_settings')) || {};
    }
    
    updateSettings(newSettings) {
        const currentSettings = this.getSettings();
        const updatedSettings = { ...currentSettings, ...newSettings };
        localStorage.setItem('orica_settings', JSON.stringify(updatedSettings));
        return updatedSettings;
    }
    
    // ===== DEMO DATA MANAGEMENT =====
    resetDemoData() {
        localStorage.removeItem('orica_submissions');
        localStorage.removeItem('orica_discoveries');
        localStorage.removeItem('orica_notifications');
        this.initializeDatabase();
        
        this.updateSettings({
            demoMode: true,
            lastReset: new Date().toISOString()
        });
        
        return { success: true, message: "Demo data reset successfully" };
    }
}

// Create global instance
const oricaData = new ORICAData();
