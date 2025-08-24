// FacultySide/enrolled-students.js
// DESCRIPTION: Frontend JavaScript for faculty enrolled students management

class FacultyEnrolledStudents {
    constructor() {
        this.students = [];
        this.filteredStudents = [];
        this.currentFilters = {
            search: '',
            program: '',
            yearLevel: ''
        };
        
        this.init();
    }
    
    // MODIFY the existing init() method - ADD this line at the end
async init() {
    console.log('🎓 Initializing Faculty Enrolled Students Module...');
    
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.setupEventListeners());
    } else {
        this.setupEventListeners();
    }
    
    // Load initial data
    await this.loadEnrolledStudents();
    await this.loadStatistics();
    
    // ADD THIS LINE: Enable auto-refresh
    this.setupAutoRefresh();
}


    
    // REPLACE setupEventListeners method in FacultyEnrolledStudents class
setupEventListeners() {
    console.log('🔧 Setting up event listeners...');
    
    // Use more specific selectors to avoid conflicts
    const searchInput = document.querySelector('#studentSearch'); // More specific
    if (searchInput) {
        // Clear any existing listeners
        searchInput.removeEventListener('input', this.handleSearch);
        
        // Add new listener with proper binding
        searchInput.addEventListener('input', (e) => {
            console.log('🔍 Student search input changed:', e.target.value);
            this.handleSearch(e.target.value);
        });
        console.log('✅ Student search input listener added');
    }
    
    // Program filter - more specific selector
    const programFilter = document.querySelector('#programFilter');
    if (programFilter) {
        programFilter.addEventListener('change', (e) => {
            console.log('🎓 Program filter changed:', e.target.value);
            this.handleProgramFilter(e.target.value);
        });
        console.log('✅ Program filter listener added');
    }
    
    // Year filter - more specific selector
    const yearFilter = document.querySelector('#yearFilter');
    if (yearFilter) {
        yearFilter.addEventListener('change', (e) => {
            console.log('📅 Year filter changed:', e.target.value);
            this.handleYearFilter(e.target.value);
        });
        console.log('✅ Year filter listener added');
    }
    
    // Export and migration buttons
    const exportBtn = document.getElementById('exportStudents');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => this.exportStudentsList());
    }
    
    const migrateBtn = document.getElementById('migrateApprovedBtn');
    if (migrateBtn) {
        migrateBtn.addEventListener('click', () => this.migrateApprovedRequests());
    }
    
    // Setup modal and sorting
    this.setupModalEventListeners();
    this.setupSorting();
    
    console.log('✅ All enrolled students event listeners set up successfully');
}
    

    
    // REPLACE the existing loadEnrolledStudents method with enhanced debugging
async loadEnrolledStudents() {
    try {
        console.log('📚 Loading enrolled students...');
        this.showLoading(true);
        
        const response = await fetch('/api/enrollment/enrolled-students');
        console.log('📡 API Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const result = await response.json();
        console.log('📊 API Response:', result);
        
        if (result.success) {
            this.students = result.data || [];
            this.filteredStudents = [...this.students];
            console.log('✅ Loaded', this.students.length, 'enrolled students');
            
            // ENHANCED DEBUG - Show sample student data
            if (this.students.length > 0) {
                console.log('📋 Sample student data:', this.students[0]);
                console.log('📋 Student fields:', Object.keys(this.students[0]));
            }
            
            // Force display immediately
            this.displayStudents();
            
            if (result.metadata) {
                this.updateCounts(result.metadata);
                console.log('📊 Updated metadata:', result.metadata);
            }
            
            // Update statistics counters
            this.updateStatistics({
                totalStudents: this.students.length,
                activeStudents: this.students.filter(s => s.enrollment_status === 'active').length,
                newEnrollees: result.metadata?.newEnrollees || 0,
                coursesCount: result.metadata?.programs?.length || 0
            });
            
        } else {
            console.error('❌ API returned error:', result.message);
            this.showError('Failed to load enrolled students: ' + result.message);
        }
        
    } catch (error) {
        console.error('❌ Error loading enrolled students:', error);
        this.showError('Network error loading enrolled students: ' + error.message);
    } finally {
        this.showLoading(false);
    }
}

// ADD this function to your FacultySide/enrolled-students.js
async migrateApprovedRequests() {
    try {
        console.log('🔄 Starting migration of approved enrollment requests...');
        
        // Show loading state
        const migrateBtn = document.getElementById('migrateApprovedBtn');
        const resultDiv = document.getElementById('migrationResult');
        
        if (migrateBtn) {
            migrateBtn.disabled = true;
            migrateBtn.innerHTML = '🔄 Migrating...';
        }
        
        if (resultDiv) {
            resultDiv.innerHTML = '<div class="alert alert-info">🔄 Migration in progress...</div>';
        }
        
        const response = await fetch('/api/enrollment/migrate-approved', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('✅ Migration completed successfully:', result);
            
            // Show success message
            if (resultDiv) {
                resultDiv.innerHTML = `
                    <div class="alert alert-success">
                        ✅ Migration completed successfully!<br>
                        • ${result.migratedCount} students migrated<br>
                        • Academic Year: ${result.academicYear}<br>
                        ${result.errorCount > 0 ? `• ${result.errorCount} errors occurred` : ''}
                    </div>
                `;
            }
            
            // Refresh the enrolled students list
            await this.loadEnrolledStudents();
            await this.loadStatistics();
            
        } else {
            console.error('❌ Migration failed:', result.message);
            if (resultDiv) {
                resultDiv.innerHTML = `<div class="alert alert-danger">❌ Migration failed: ${result.message}</div>`;
            }
        }
        
    } catch (error) {
        console.error('❌ Error during migration:', error);
        const resultDiv = document.getElementById('migrationResult');
        if (resultDiv) {
            resultDiv.innerHTML = `<div class="alert alert-danger">❌ Error: ${error.message}</div>`;
        }
    } finally {
        // Reset button state
        const migrateBtn = document.getElementById('migrateApprovedBtn');
        if (migrateBtn) {
            migrateBtn.disabled = false;
            migrateBtn.innerHTML = '🔄 Migrate Approved Requests';
        }
    }
}

// ADD this to your setupEventListeners() method
setupEventListeners() {
    // ... your existing event listeners ...
    
    // ADD THIS: Migration button event listener
    const migrateBtn = document.getElementById('migrateApprovedBtn');
    if (migrateBtn) {
        migrateBtn.addEventListener('click', () => this.migrateApprovedRequests());
    }
}

// ADD this method to the FacultyEnrolledStudents class
async autoRefresh() {
    try {
        console.log('🔄 Auto-refreshing enrolled students data...');
        
        // Store current filters
        const currentFilters = { ...this.currentFilters };
        
        // Reload data
        await this.loadEnrolledStudents();
        await this.loadStatistics();
        
        // Reapply filters
        this.currentFilters = currentFilters;
        this.applyFilters();
        
        console.log('✅ Auto-refresh completed');
        
    } catch (error) {
        console.error('❌ Error during auto-refresh:', error);
    }
}

// FIXED: Setup auto-refresh with error handling
setupAutoRefresh() {
    // Clear any existing interval
    if (this.refreshInterval) {
        clearInterval(this.refreshInterval);
    }
    
    // Set up new interval with error handling
    this.refreshInterval = setInterval(async () => {
        try {
            await this.autoRefresh();
        } catch (error) {
            console.error('❌ Auto-refresh error:', error);
            // Don't stop auto-refresh on error, just log it
        }
    }, 30000); // 30 seconds
    
    console.log('🔄 Auto-refresh enabled (every 30 seconds) with error handling');
}

// ADD this method to FacultySide/enrolled-students.js
destroy() {
    // Clean up auto-refresh interval
    if (this.refreshInterval) {
        clearInterval(this.refreshInterval);
        this.refreshInterval = null;
        console.log('🔄 Auto-refresh disabled');
    }
}

// ADD this method to the FacultyEnrolledStudents class
async forceRefresh() {
    try {
        console.log('🔄 Force refreshing all data...');
        
        // Clear existing data
        this.students = [];
        this.filteredStudents = [];
        
        // Show loading
        this.showLoading(true);
        
        // Reload everything
        await Promise.all([
            this.loadEnrolledStudents(),
            this.loadStatistics()
        ]);
        
        console.log('✅ Force refresh completed');
        
    } catch (error) {
        console.error('❌ Error during force refresh:', error);
        this.showError('Failed to refresh data');
    } finally {
        this.showLoading(false);
    }
}
    
    async loadStatistics() {
        try {
            console.log('📊 Loading faculty statistics...');
            
            const response = await fetch('/api/enrollment/enrolled-students/stats');
            const result = await response.json();
            
            if (result.success) {
                this.updateStatistics(result.stats);
                console.log('✅ Statistics loaded successfully');
            } else {
                console.error('❌ Failed to load statistics:', result.message);
            }
            
        } catch (error) {
            console.error('❌ Error loading statistics:', error);
        }
    }
    
    updateStatistics(stats) {
        // Update the stat cards in the faculty dashboard
        const totalStudentsEl = document.getElementById('totalStudents');
        const activeStudentsEl = document.getElementById('activeStudents');
        const newEnrolleesEl = document.getElementById('newEnrollees');
        const coursesCountEl = document.getElementById('coursesCount');
        
        if (totalStudentsEl) totalStudentsEl.textContent = stats.totalStudents || 0;
        if (activeStudentsEl) activeStudentsEl.textContent = stats.activeStudents || 0;
        if (newEnrolleesEl) newEnrolleesEl.textContent = stats.newEnrollees || 0;
        if (coursesCountEl) coursesCountEl.textContent = stats.coursesCount || 0;
        
        console.log('📊 Statistics updated:', stats);
    }
    
    updateCounts(metadata) {
        // Additional metadata can be used for more detailed statistics
        console.log('📈 Metadata received:', metadata);
    }
    
    displayStudents() {
        const container = document.getElementById('facultyStudentsList');
        if (!container) {
            console.error('❌ Students list container not found');
            return;
        }
        
        // Clear loading and empty states
        const loadingEl = document.getElementById('loadingState');
        const emptyEl = document.getElementById('emptyState');
        
        if (loadingEl) loadingEl.style.display = 'none';
        
        if (this.filteredStudents.length === 0) {
            if (emptyEl) emptyEl.style.display = 'block';
            container.innerHTML = '';
            return;
        }
        
        if (emptyEl) emptyEl.style.display = 'none';
        
        // Generate students HTML
        const studentsHTML = this.filteredStudents.map((student, index) => {
            return this.generateStudentCard(student, index + 1);
        }).join('');
        
        container.innerHTML = studentsHTML;
        
        console.log('✅ Displayed', this.filteredStudents.length, 'students');
    }
    
    // REPLACE your existing generateStudentCard method with this fixed version
generateStudentCard(student, index) {
    // Parse subjects for display with better error handling
    const subjects = student.subjects_parsed || [];
    const subjectsCount = subjects.length;
    
    // Format enrollment date
    const enrollDate = new Date(student.enrollment_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    // Determine status badge
    const statusBadge = this.getStatusBadge(student.enrollment_status);
    
    // Generate proper CSS classes for styling
    const studentTypeClass = this.getStudentTypeClass(student.student_type);
    const programClass = this.getProgramClass(student.program);
    const yearClass = this.getYearClass(student.year_level);
    
    return `
        <div class="faculty-student-row" data-student-id="${student.student_id}" onclick="facultyEnrolledStudents.showStudentDetails(${student.id})">
            <div class="faculty-student-index">${index}</div>
            
            <div class="faculty-student-details">
                <div class="faculty-student-name">${student.student_name}</div>
                <div class="faculty-student-meta">
                    <span class="faculty-student-type ${studentTypeClass}">${(student.student_type || 'regular').toUpperCase()}</span>
                    <span class="faculty-student-subjects">📚 ${subjectsCount} subject${subjectsCount !== 1 ? 's' : ''}</span>
                    <span class="faculty-student-date">📅 ${enrollDate}</span>
                </div>
            </div>
            
            <div class="faculty-student-id">
                <code>${student.student_id}</code>
            </div>
            
            <div class="faculty-student-email">
                <a href="mailto:${student.student_email}" class="faculty-email-link" onclick="event.stopPropagation()">
                    ${student.student_email}
                </a>
            </div>
            
            <div class="faculty-student-program">
                <span class="faculty-program-badge ${programClass}">${student.program}</span>
            </div>
            
            <div class="faculty-student-year">
                <span class="faculty-year-badge ${yearClass}">${student.year_level}</span>
            </div>
            
            <div class="faculty-student-contact">
                ${student.phone !== 'N/A' ? `<span class="faculty-phone">📞 ${student.phone}</span>` : '<span class="faculty-no-contact">No contact</span>'}
            </div>
            
            <div class="faculty-student-status">
                ${statusBadge}
            </div>
        </div>
    `;
}

// ADD: Modal functionality for student details
showStudentDetails(enrolledStudentId) {
    console.log('👤 Opening student details modal for ID:', enrolledStudentId);
    
    // Find the student in our current data
    const student = this.students.find(s => s.id === enrolledStudentId);
    
    if (!student) {
        console.error('❌ Student not found with ID:', enrolledStudentId);
        alert('Student details not found. Please refresh and try again.');
        return;
    }
    
    console.log('👤 Found student data:', student);
    console.log('📚 Student subjects data:', student.subjects);
    console.log('📚 Student subjects_parsed:', student.subjects_parsed);
    
    this.displayStudentInModal(student);
}

displayStudentInModal(student) {
    // Populate modal with student data
    document.getElementById('modalStudentName').textContent = student.student_name;
    document.getElementById('modalStudentId').textContent = `Student ID: ${student.student_id}`;
    document.getElementById('modalStudentEmail').textContent = `Email: ${student.student_email}`;
    document.getElementById('modalStudentProgram').textContent = student.program;
    document.getElementById('modalStudentYear').textContent = student.year_level;
    document.getElementById('modalStudentType').textContent = student.student_type.toUpperCase();
    document.getElementById('modalTotalFees').textContent = `₱${parseFloat(student.total_fees).toFixed(2)}`;
    
    // Set student initials
    const initials = student.student_name.split(' ').map(name => name.charAt(0)).join('');
    document.getElementById('studentInitials').textContent = initials;
    
    // Display subjects
    this.displaySubjectsInModal(student.subjects_parsed || []);
    
    // Show modal
    document.getElementById('studentModalOverlay').style.display = 'flex';
}

// REPLACE displaySubjectsInModal method with this TABLE VERSION
displaySubjectsInModal(subjects) {
    const subjectsTable = document.getElementById('modalSubjectsList');
    
    console.log('📚 Raw subjects data received:', subjects);
    console.log('📚 Subjects type:', typeof subjects);
    
    if (!subjectsTable) {
        console.error('❌ Modal subjects table body not found');
        return;
    }
    
    // ENHANCED SUBJECT PARSING - Handle multiple data formats
    let parsedSubjects = [];
    
    try {
        if (typeof subjects === 'string' && subjects.trim() !== '') {
            const parsed = JSON.parse(subjects);
            console.log('📚 Parsed from string:', parsed);
            
            if (Array.isArray(parsed)) {
                parsedSubjects = parsed;
            } else if (typeof parsed === 'object' && parsed !== null) {
                parsedSubjects = Object.values(parsed);
            }
        } else if (Array.isArray(subjects)) {
            parsedSubjects = subjects;
        } else if (typeof subjects === 'object' && subjects !== null) {
            parsedSubjects = Object.values(subjects);
        }
        
        parsedSubjects = parsedSubjects.filter(subject => 
            subject && 
            (subject.subject_code || subject.code || subject.name || subject.subject_name)
        );
        
        console.log('📚 Final parsed subjects:', parsedSubjects);
        
    } catch (error) {
        console.error('❌ Error parsing subjects:', error);
        parsedSubjects = [];
    }
    
    // Display subjects in TABLE format or show empty state
    if (parsedSubjects.length === 0) {
        subjectsTable.innerHTML = `
            <tr class="no-subjects-row">
                <td colspan="6" class="no-subjects-message">
                    <div class="no-subjects-content">
                        <div class="no-subjects-icon">📚</div>
                        <div class="no-subjects-text">No subjects found for this student</div>
                        <div class="no-subjects-subtitle">Subject data may not be available</div>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('totalSubjects').textContent = '0';
        document.getElementById('totalUnits').textContent = '0';
        document.getElementById('totalUnits2').textContent = '0';
        return;
    }
    
    // Generate TABLE ROWS for subjects
    const subjectsHTML = parsedSubjects.map((subject, index) => {
        const subjectCode = subject.subject_code || subject.code || subject.subjectCode || `SUBJ-${index + 1}`;
        const subjectName = subject.subject_name || subject.name || subject.title || subject.description || 'No description available';
        const units = parseInt(subject.units || subject.credit_units || subject.credits) || 3;
        const schedule = subject.schedule || subject.time || subject.class_schedule || 'TBA';
        const section = subject.section || subject.class_section || 'A';
        const prerequisite = subject.prerequisite || subject.prereq || subject.prerequisites || '-';
        
        // Format schedule for better display
        let formattedSchedule = schedule;
        if (schedule !== 'TBA' && schedule.includes('-')) {
            const parts = schedule.split('-');
            if (parts.length === 2) {
                formattedSchedule = `${parts[0]}-${parts[1]}`;
            }
        }
        
        return `
            <tr class="subject-row">
                <td class="subject-code-cell">
                    <strong>${subjectCode}</strong>
                </td>
                <td class="subject-description-cell">
                    ${subjectName}
                </td>
                <td class="subject-section-cell">
                    <span class="section-badge">${section}</span>
                </td>
                <td class="subject-units-cell">
                    <span class="units-badge">${units}</span>
                </td>
                <td class="subject-prerequisite-cell">
                    ${prerequisite}
                </td>
                <td class="subject-schedule-cell">
                    <div class="schedule-info">
                        ${formattedSchedule}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    subjectsTable.innerHTML = subjectsHTML;
    
    // Calculate and display totals
    const totalUnits = parsedSubjects.reduce((sum, subject) => {
        const units = parseInt(subject.units || subject.credit_units || subject.credits) || 3;
        return sum + units;
    }, 0);
    
    document.getElementById('totalSubjects').textContent = parsedSubjects.length;
    document.getElementById('totalUnits').textContent = totalUnits;
    document.getElementById('totalUnits2').textContent = totalUnits;
    
    console.log('✅ Table updated with', parsedSubjects.length, 'subjects,', totalUnits, 'total units');
}



// REPLACE the existing setupModalEventListeners method with this FIXED version
setupModalEventListeners() {
    console.log('🔧 Setting up modal event listeners...');
    
    const modal = document.getElementById('studentModalOverlay');
    const closeBtn = document.getElementById('closeStudentModal');
    
    // Close button click handler - FIXED
    if (closeBtn) {
        closeBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('🚪 Close button clicked');
            this.closeModal();
        };
    }
    
    // Close modal on overlay click - FIXED
    if (modal) {
        modal.onclick = (e) => {
            if (e.target === modal) {
                console.log('🚪 Overlay clicked, closing modal');
                this.closeModal();
            }
        };
    }
    
    // Close modal on Escape key - ENHANCED
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('studentModalOverlay');
            if (modal && modal.style.display === 'flex') {
                console.log('🚪 Escape key pressed, closing modal');
                this.closeModal();
            }
        }
    });
    
    console.log('✅ Modal event listeners setup complete');
}

// ADD this method to FacultyEnrolledStudents class - MISSING closeModal method
closeModal() {
    console.log('🚪 Closing student details modal...');
    const modal = document.getElementById('studentModalOverlay');
    if (modal) {
        modal.style.display = 'none';
        // Clear modal content to prevent memory leaks
        document.getElementById('modalSubjectsList').innerHTML = '';
    }
}

// ADD: Sorting functionality
setupSorting() {
    this.currentSort = {
        column: 'student_name',
        direction: 'asc'
    };
}

// ENSURE this method exists in your FacultyEnrolledStudents class
sortStudents(column) {
    console.log('📊 Sorting students by:', column);
    
    // Initialize currentSort if it doesn't exist
    if (!this.currentSort) {
        this.currentSort = { column: 'student_name', direction: 'asc' };
    }
    
    // Toggle sort direction if clicking same column
    if (this.currentSort.column === column) {
        this.currentSort.direction = this.currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        this.currentSort.column = column;
        this.currentSort.direction = 'asc';
    }
    
    // Sort the filtered students
    this.filteredStudents.sort((a, b) => {
        let aValue = a[column] || '';
        let bValue = b[column] || '';
        
        // Handle different data types
        if (column === 'program') {
            const programOrder = { 'BSIT': 1, 'BSCS': 2, 'BSIS': 3, 'BSBA': 4 };
            aValue = programOrder[aValue] || 999;
            bValue = programOrder[bValue] || 999;
        } else if (column === 'year_level') {
            const yearOrder = { '1st Year': 1, '2nd Year': 2, '3rd Year': 3, '4th Year': 4 };
            aValue = yearOrder[aValue] || 999;
            bValue = yearOrder[bValue] || 999;
        } else {
            aValue = String(aValue).toLowerCase();
            bValue = String(bValue).toLowerCase();
        }
        
        let comparison = 0;
        if (aValue > bValue) comparison = 1;
        if (aValue < bValue) comparison = -1;
        
        return this.currentSort.direction === 'desc' ? -comparison : comparison;
    });
    
    this.displayStudents();
    this.updateSortIndicators();
}

updateSortIndicators() {
    // Remove all existing sort indicators
    document.querySelectorAll('.sort-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    // Add indicator to current sort column
    const headers = document.querySelectorAll('.faculty-table-header div[data-sort]');
    headers.forEach(header => {
        if (header.dataset.sort === this.currentSort.column) {
            const indicator = document.createElement('span');
            indicator.className = 'sort-indicator';
            indicator.textContent = this.currentSort.direction === 'asc' ? ' ↑' : ' ↓';
            header.appendChild(indicator);
        }
    });
}

// ADD this method to handle search input changes
handleSearch(searchTerm) {
    console.log('🔍 Search term entered:', searchTerm);
    this.currentFilters.search = searchTerm.toLowerCase();
    this.applyFilters();
}

// ADD these new helper methods to your FacultyEnrolledStudents class
getStudentTypeClass(studentType) {
    const type = studentType.toLowerCase();
    switch(type) {
        case 'regular': return 'regular';
        case 'irregular': return 'irregular';
        default: return 'regular'; // Default fallback
    }
}

getProgramClass(program) {
    const prog = program.toLowerCase();
    switch(prog) {
        case 'bsit': return 'bsit';
        case 'bscs': return 'bscs';
        case 'bsis': return 'bsis';
        case 'bsba': return 'bsba';
        default: return 'default-program'; // Fallback for unknown programs
    }
}

getYearClass(yearLevel) {
    const year = yearLevel.toLowerCase().replace(/\s+/g, '-');
    switch(year) {
        case '1st-year':
        case 'first-year': return 'first-year';
        case '2nd-year':
        case 'second-year': return 'second-year';
        case '3rd-year':
        case 'third-year': return 'third-year';
        case '4th-year':
        case 'fourth-year': return 'fourth-year';
        default: return 'default-year'; // Fallback
    }
}
    
    getStatusBadge(status) {
        const statusConfig = {
            'active': { class: 'faculty-status-active', text: 'Active' },
            'dropped': { class: 'faculty-status-dropped', text: 'Dropped' },
            'graduated': { class: 'faculty-status-graduated', text: 'Graduated' }
        };
        
        const config = statusConfig[status] || statusConfig['active'];
        return `<span class="faculty-status-badge ${config.class}">${config.text}</span>`;
    }
    
    handleSearch(searchTerm) {
        this.currentFilters.search = searchTerm.toLowerCase();
        this.applyFilters();
        console.log('🔍 Search applied:', searchTerm);
    }
    
    handleProgramFilter(program) {
        this.currentFilters.program = program;
        this.applyFilters();
        console.log('🎓 Program filter applied:', program);
    }
    
    handleYearFilter(yearLevel) {
        this.currentFilters.yearLevel = yearLevel;
        this.applyFilters();
        console.log('📅 Year level filter applied:', yearLevel);
    }
    
    // REPLACE the existing applyFilters method with this FIXED version
applyFilters() {
    console.log('🔍 Applying filters:', this.currentFilters);
    
    if (!this.students || this.students.length === 0) {
        console.log('⚠️ No students data to filter');
        this.filteredStudents = [];
        this.displayStudents();
        return;
    }
    
    this.filteredStudents = this.students.filter(student => {
        // FIXED: Enhanced search filter
        if (this.currentFilters.search && this.currentFilters.search.trim() !== '') {
            const searchTerm = this.currentFilters.search.toLowerCase().trim();
            
            // Create comprehensive searchable text with null safety
            const searchableFields = [
                student.student_name || '',
                student.student_email || '',
                student.student_id || '',
                student.program || '',
                student.year_level || '',
                student.phone || '',
                student.student_type || '',
                student.address || ''
            ];
            
            const searchableText = searchableFields.join(' ').toLowerCase();
            
            // Support partial matching
            if (!searchableText.includes(searchTerm)) {
                return false;
            }
        }
        
        // FIXED: Program filter with exact matching
        if (this.currentFilters.program && this.currentFilters.program !== '') {
            if (student.program !== this.currentFilters.program) {
                return false;
            }
        }
        
        // FIXED: Year level filter with exact matching
        if (this.currentFilters.yearLevel && this.currentFilters.yearLevel !== '') {
            if (student.year_level !== this.currentFilters.yearLevel) {
                return false;
            }
        }
        
        return true;
    });
    
    console.log('📋 Filters applied. Showing', this.filteredStudents.length, 'of', this.students.length, 'students');
    
    this.displayStudents();
}
    
    exportStudentsList() {
        try {
            console.log('📊 Exporting students list...');
            
            // Prepare data for export
            const exportData = this.filteredStudents.map(student => ({
                'Student ID': student.student_id,
                'Name': student.student_name,
                'Email': student.student_email,
                'Program': student.program,
                'Year Level': student.year_level,
                'Semester': student.semester,
                'Student Type': student.student_type.toUpperCase(),
                'Contact': student.phone !== 'N/A' ? student.phone : '',
                'Address': student.address !== 'N/A' ? student.address : '',
                'Status': student.enrollment_status,
                'Enrollment Date': new Date(student.enrollment_date).toLocaleDateString(),
                'Total Fees': `₱${student.total_fees}`
            }));
            
            // Convert to CSV
            const csv = this.convertToCSV(exportData);
            
            // Download file
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `enrolled_students_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            console.log('✅ Students list exported successfully');
            
        } catch (error) {
            console.error('❌ Error exporting students list:', error);
            alert('Failed to export students list. Please try again.');
        }
    }
    
    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
        ].join('\n');
        
        return csvContent;
    }
    
    showLoading(show) {
        const loadingEl = document.getElementById('loadingState');
        if (loadingEl) {
            loadingEl.style.display = show ? 'block' : 'none';
        }
    }
    
    showError(message) {
        console.error('❌ Error:', message);
        // You can implement a toast notification here
        alert(`Error: ${message}`);
    }
    
    // Method to refresh data
    async refresh() {
        console.log('🔄 Refreshing enrolled students data...');
        await this.loadEnrolledStudents();
        await this.loadStatistics();
    }
}



// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.facultyEnrolledStudents = new FacultyEnrolledStudents();
});

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FacultyEnrolledStudents;
}