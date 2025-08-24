// Faculty Grading System JavaScript
// Create this file as: public/js/faculty-grading.js

let currentStudents = [];
let currentStudentData = null;
let gradingChanges = {};

// Initialize the grading system
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎓 Faculty Grading System Initialized');
    loadStudentsForGrading();
    loadGradingStats();
});

// REPLACE the existing loadStudentsForGrading function with this fixed version
async function loadStudentsForGrading() {
    try {
        console.log('👥 Loading students for grading...');
        
        const filters = {
            program: document.getElementById('programFilter')?.value || '',
            yearLevel: document.getElementById('yearLevelFilter')?.value || '',
            semester: document.getElementById('semesterFilter')?.value || '',
            search: document.getElementById('searchFilter')?.value || ''
        };
        
        // Build query string
        const queryParams = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value) queryParams.append(key, value);
        });
        
        // FIXED: Use the correct endpoint that exists
        // FIXED: Use the correct endpoint that exists
        const response = await fetch(`/api/enrollment/grading/students?${queryParams.toString()}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
    currentStudents = result.data;
    console.log('✅ Raw students data from API:', currentStudents);
    
    // DEBUG: Check subjects_parsed structure
    currentStudents.forEach((student, index) => {
        console.log(`🔍 Student ${index + 1} (${student.student_id}):`);
        console.log('   - subjects_count:', student.subjects_count);
        console.log('   - subjects_parsed length:', student.subjects_parsed?.length);
        if (student.subjects_parsed && student.subjects_parsed.length > 0) {
            console.log('   - First subject structure:', student.subjects_parsed[0]);
        }
    });
    
    // CRITICAL: Ensure subjects_parsed exists for each student
    currentStudents = currentStudents.map(student => {
        if (!student.subjects_parsed) {
            console.warn('⚠️ No subjects_parsed for student:', student.student_id);
            student.subjects_parsed = [];
            student.subjects_count = 0;
        }
        return student;
    });
            
            displayStudentsTable(currentStudents);
            updateStudentsCount(currentStudents.length);
            console.log('✅ Students loaded and displayed successfully:', currentStudents.length);
        } else {
            throw new Error(result.message || 'Failed to load students');
        }
        
    } catch (error) {
        console.error('❌ Error loading students:', error);
        showErrorMessage('Failed to load students: ' + error.message);
        
        // Show empty state
        const container = document.getElementById('studentsTableContainer');
        if (container) {
            container.innerHTML = `
                <div class="no-students">
                    <h3>❌ Error Loading Students</h3>
                    <p>${error.message}</p>
                    <button onclick="loadStudentsForGrading()" class="retry-btn">🔄 Retry</button>
                </div>
            `;
        }
    }
}

// Display students in table format
function displayStudentsTable(students) {
    const container = document.getElementById('studentsTableContainer');
    
    if (!students || students.length === 0) {
        container.innerHTML = `
            <div class="no-students">
                <h3>📭 No Students Found</h3>
                <p>No enrolled students match the selected filters.</p>
            </div>
        `;
        // ADDED: Update stats even when no students found
        updateStatsFromStudentData([]);
        return;
    }
    
    const tableHTML = `
        <table class="students-table">
            <thead>
                <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Program</th>
                    <th>Year Level</th>
                    <th>Semester</th>
                    <th>Type</th>
                    <th>Subjects</th>
                    <th>Grades Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${students.map(student => `
                    <tr>
                        <td><strong>${student.student_id}</strong></td>
                        <td>
                            <div class="student-info">
                                <div class="student-name">${student.student_name}</div>
                                <small class="student-email">${student.student_email || 'N/A'}</small>
                            </div>
                        </td>
                        <td><span class="program-badge">${student.program}</span></td>
                        <td>${student.year_level}</td>
                        <td>${student.semester}</td>
                        <td>
                            <span class="student-type-badge ${student.student_type || 'regular'}">
                                ${(student.student_type || 'regular').toUpperCase()}
                            </span>
                        </td>
                        <td>
                            <div class="subjects-info">
                                <strong>${student.subjects_count || 0}</strong> subjects
                            </div>
                        </td>
                        <td>
                            <div class="grades-status">
                                ${student.has_grades 
                                    ? '<span class="status-badge has-grades">✓ Has Grades</span>' 
                                    : '<span class="status-badge no-grades">⚠ No Grades</span>'
                                }
                            </div>
                        </td>
                        <td>
                            <button class="grade-btn" onclick="openGradingModal('${student.student_id}', ${student.enrolled_id})">
                                📊 Grade Student
                            </button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = tableHTML;
    updateStatsFromStudentData(students);
}

// Open grading modal for specific student - FIXED: Now filters by semester
async function openGradingModal(studentId, enrolledId) {
    try {
        console.log('📊 Opening grading modal for student:', studentId, 'enrolled ID:', enrolledId);
        
        // CRITICAL FIX: Get the SPECIFIC enrollment record first to get semester info
        const enrollmentResponse = await fetch(`/api/enrollment/enrolled-students/enrollment/${enrolledId}`);
        const enrollmentResult = await enrollmentResponse.json();
        
        if (!enrollmentResult.success || !enrollmentResult.data) {
            throw new Error('Could not find enrollment details');
        }
        
        const enrollmentData = enrollmentResult.data;
        console.log('📋 Retrieved enrollment data:', {
            enrolledId: enrollmentData.id,
            semester: enrollmentData.semester,
            yearLevel: enrollmentData.year_level,
            program: enrollmentData.program
        });
        
        // Set current student data with the specific enrollment info
        currentStudentData = {
            ...enrollmentData,
            enrolled_id: enrolledId
        };
        
        console.log('🎯 Current semester for grading:', currentStudentData.semester);
        
        // Load existing grades for this specific enrollment
        const gradesResponse = await fetch(`/api/enrollment/grades/student/${studentId}/enrollment/${enrolledId}`);
        const gradesResult = await gradesResponse.json();
        
        let existingGrades = {};
        if (gradesResult.success && gradesResult.data) {
            gradesResult.data.forEach(grade => {
                existingGrades[grade.subject_code] = grade;
            });
        }
        
        // Update modal content with semester-specific info
        document.getElementById('modalStudentName').textContent = `Grading: ${currentStudentData.student_name}`;
        document.getElementById('modalStudentInfo').innerHTML = `
            Student ID: ${currentStudentData.student_id} | Program: ${currentStudentData.program} | 
            Year: ${currentStudentData.year_level} | <strong>Semester: ${currentStudentData.semester}</strong>
        `;
        
        // Generate subjects table for THIS SPECIFIC semester
        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = generateGradingTable(currentStudentData, existingGrades);
        
        // Show modal
        document.getElementById('gradingModal').classList.add('active');
        
        // Reset changes tracking
        gradingChanges = {};
        updateChangesDisplay();
        
        console.log('✅ Grading modal opened for semester:', currentStudentData.semester);
        
    } catch (error) {
        console.error('❌ Error opening grading modal:', error);
        showErrorMessage('Failed to open grading modal: ' + error.message);
    }
}

// Generate grading table HTML - FIXED: Better semester display
function generateGradingTable(student, existingGrades) {
    if (!student.subjects_parsed || student.subjects_parsed.length === 0) {
        return `
            <div class="no-subjects">
                <h3>📭 No Subjects Found</h3>
                <p>This student has no enrolled subjects for <strong>${student.semester}</strong> to grade.</p>
            </div>
        `;
    }
    
    console.log('📚 Generating grading table for:', {
        semester: student.semester,
        subjectCount: student.subjects_parsed.length,
        academicYear: student.academic_year
    });
    
    return `
        <div class="semester-section">
            <div class="semester-header">
                <strong>${student.semester} - ${student.academic_year || '2025-2026'}</strong>
                <small style="display: block; color: #666; margin-top: 5px;">
                    ${student.subjects_parsed.length} subjects enrolled
                </small>
            </div>
            
            <table class="grades-table">
                <thead>
                    <tr>
                        <th>Subject Code</th>
                        <th>Subject Name</th>
                        <th>Units</th>
                        <th>Prelim<br><small>(33%)</small></th>
                        <th>Midterm<br><small>(33%)</small></th>
                        <th>Final<br><small>(34%)</small></th>
                        <th>Total</th>
                        <th>Letter Grade</th>
                        <th>Remarks</th>
                    </tr>
                </thead>
                <tbody>
                    ${student.subjects_parsed.map(subject => {
                        const existingGrade = existingGrades[subject.subject_code] || {};
                        
                        return `
                            <tr data-subject-code="${subject.subject_code}">
                                <td><strong>${subject.subject_code}</strong></td>
                                <td class="subject-name">${subject.subject_name}</td>
                                <td>${subject.units}</td>
                                <td>
                                    <input type="number" 
                                           class="grade-input" 
                                           data-grade-type="prelim_grade"
                                           data-subject-code="${subject.subject_code}"
                                           value="${existingGrade.prelim_grade || ''}"
                                           min="0" max="100" step="0.01"
                                           placeholder="0"
                                           onchange="handleGradeChange(this)">
                                </td>
                                <td>
                                    <input type="number" 
                                           class="grade-input" 
                                           data-grade-type="midterm_grade"
                                           data-subject-code="${subject.subject_code}"
                                           value="${existingGrade.midterm_grade || ''}"
                                           min="0" max="100" step="0.01"
                                           placeholder="0"
                                           onchange="handleGradeChange(this)">
                                </td>
                                <td>
                                    <input type="number" 
                                           class="grade-input" 
                                           data-grade-type="final_grade"
                                           data-subject-code="${subject.subject_code}"
                                           value="${existingGrade.final_grade || ''}"
                                           min="0" max="100" step="0.01"
                                           placeholder="0"
                                           onchange="handleGradeChange(this)">
                                </td>
                                <td class="total-grade" data-subject-code="${subject.subject_code}">
                                    ${existingGrade.total_grade ? parseFloat(existingGrade.total_grade).toFixed(2) : '-'}
                                </td>
                                <td class="letter-grade" data-subject-code="${subject.subject_code}">
                                    ${existingGrade.letter_grade || '-'}
                                </td>
                                <td class="remarks" data-subject-code="${subject.subject_code}">
                                    <span class="remarks-badge ${existingGrade.remarks ? existingGrade.remarks.toLowerCase() : 'incomplete'}">
                                        ${existingGrade.remarks || 'INCOMPLETE'}
                                    </span>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}


// Handle grade input changes
function handleGradeChange(input) {
    const subjectCode = input.dataset.subjectCode;
    const gradeType = input.dataset.gradeType;
    const value = input.value;
    
    // Track changes
    if (!gradingChanges[subjectCode]) {
        gradingChanges[subjectCode] = {};
    }
    gradingChanges[subjectCode][gradeType] = value;
    
    // Mark input as changed
    input.classList.add('changed');
    
    // Calculate total grade if all grades are filled
    calculateTotalGrade(subjectCode);
    
    // Update changes display
    updateChangesDisplay();
    
    console.log('📝 Grade changed:', subjectCode, gradeType, value);
}

// FIXED: Updated to 1.00-5.00 grading system (1.00 = highest, 5.00 = lowest)
function calculateTotalGrade(subjectCode) {
    const row = document.querySelector(`tr[data-subject-code="${subjectCode}"]`);
    const inputs = row.querySelectorAll('.grade-input');
    
    const grades = Array.from(inputs).map(input => parseFloat(input.value) || null);
    const validGrades = grades.filter(g => g !== null);
    
    if (validGrades.length === 3) { // All 3 grades present
        // Weighted calculation: Prelim 33%, Midterm 33%, Final 34%
        const total = (validGrades[0] * 0.33) + (validGrades[1] * 0.33) + (validGrades[2] * 0.34);
        
        // Update total display
        const totalCell = row.querySelector('.total-grade');
        totalCell.textContent = total.toFixed(2);
        
        // UPDATED: 1.00-5.00 grading system (1.00 = highest)
        let letterGrade = '';
        let remarks = '';
        
        if (total >= 97) { letterGrade = '1.00'; remarks = 'PASSED'; }
        else if (total >= 94) { letterGrade = '1.25'; remarks = 'PASSED'; }
        else if (total >= 91) { letterGrade = '1.50'; remarks = 'PASSED'; }
        else if (total >= 88) { letterGrade = '1.75'; remarks = 'PASSED'; }
        else if (total >= 85) { letterGrade = '2.00'; remarks = 'PASSED'; }
        else if (total >= 82) { letterGrade = '2.25'; remarks = 'PASSED'; }
        else if (total >= 79) { letterGrade = '2.50'; remarks = 'PASSED'; }
        else if (total >= 76) { letterGrade = '2.75'; remarks = 'PASSED'; }
        else if (total >= 75) { letterGrade = '3.00'; remarks = 'PASSED'; }
        else if (total >= 70) { letterGrade = '4.00'; remarks = 'CONDITIONAL'; }
        else { letterGrade = '5.00'; remarks = 'FAILED'; }
        
        // Update display
        const letterCell = row.querySelector('.letter-grade');
        const remarksCell = row.querySelector('.remarks');
        
        letterCell.textContent = letterGrade;
        remarksCell.innerHTML = `<span class="remarks-badge ${remarks.toLowerCase()}">${remarks}</span>`;
        
    } else {
        // Clear calculated fields if not all grades are present
        const totalCell = row.querySelector('.total-grade');
        const letterCell = row.querySelector('.letter-grade');
        const remarksCell = row.querySelector('.remarks');
        
        totalCell.textContent = '-';
        letterCell.textContent = '-';
        remarksCell.innerHTML = '<span class="remarks-badge incomplete">INCOMPLETE</span>';
    }
}

// Update changes display and enable/disable save button
function updateChangesDisplay() {
    const changesCount = Object.keys(gradingChanges).length;
    const changesText = document.getElementById('changesText');
    const saveBtn = document.getElementById('saveGradesBtn');
    
    if (changesCount > 0) {
        changesText.innerHTML = `<span class="changes-count">${changesCount}</span> subject${changesCount > 1 ? 's' : ''} modified`;
        saveBtn.disabled = false;
    } else {
        changesText.textContent = 'No changes made';
        saveBtn.disabled = true;
    }
}

// Save grades
async function saveGrades() {
    try {
        console.log('💾 Saving grades...');
        
        if (!currentStudentData || Object.keys(gradingChanges).length === 0) {
            showErrorMessage('No changes to save');
            return;
        }
        
        // Disable save button to prevent double-submission
        const saveBtn = document.getElementById('saveGradesBtn');
        const originalText = saveBtn.textContent;
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        
        // Prepare grades data
        const gradesData = [];
        
        Object.entries(gradingChanges).forEach(([subjectCode, changes]) => {
            // Get subject info
            const subject = currentStudentData.subjects_parsed.find(s => s.subject_code === subjectCode);
            if (!subject) return;
            
            // Get all current values for this subject (ONLY 3 INPUTS NOW)
            const row = document.querySelector(`tr[data-subject-code="${subjectCode}"]`);
            const inputs = row.querySelectorAll('.grade-input');
            
            const gradeData = {
                subject_code: subjectCode,
                subject_name: subject.subject_name,
                prelim_grade: inputs[0].value || null,
                midterm_grade: inputs[1].value || null,
                final_grade: inputs[2].value || null,  // No semi-final anymore
                semi_final_grade: null  // Always null now
            };
            
            gradesData.push(gradeData);
        });
        
        console.log('📊 Grades to save:', gradesData);
        
        // Send to backend
        const response = await fetch('/api/enrollment/grades/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                studentId: currentStudentData.student_id,
                enrolledStudentId: currentStudentData.enrolled_id,
                grades: gradesData,
                facultyId: getCurrentFacultyId()
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('✅ Grades saved successfully');
            showSuccessMessage('Grades saved successfully!');
            
            // Clear changes tracking
            gradingChanges = {};
            
            // Remove 'changed' class from inputs
            document.querySelectorAll('.grade-input.changed').forEach(input => {
                input.classList.remove('changed');
            });
            
            // Update changes display
            updateChangesDisplay();
            
            // Refresh students list to update grades status
            await loadStudentsForGrading();
            
        } else {
            throw new Error(result.message || 'Failed to save grades');
        }
        
    } catch (error) {
        console.error('❌ Error saving grades:', error);
        showErrorMessage('Failed to save grades: ' + error.message);
    } finally {
        // Re-enable save button
        const saveBtn = document.getElementById('saveGradesBtn');
        saveBtn.disabled = Object.keys(gradingChanges).length === 0;
        saveBtn.textContent = 'Save Grades';
    }
}

// Close grading modal
function closeGradingModal() {
    const modal = document.getElementById('gradingModal');
    modal.classList.remove('active');
    
    // Reset data
    currentStudentData = null;
    gradingChanges = {};
}

// REPLACE the existing filterStudents function with this ENHANCED version
function filterStudents() {
    console.log('🔍 Filtering students with enhanced matching...');
    
    // Get filter values
    const program = document.getElementById('programFilter')?.value || '';
    const yearLevel = document.getElementById('yearLevelFilter')?.value || '';
    const semester = document.getElementById('semesterFilter')?.value || '';
    const search = document.getElementById('searchFilter')?.value || '';
    
    console.log('🔍 Filter values:', { program, yearLevel, semester, search });
    
    // If we have current students loaded, do client-side filtering for better performance
    if (currentStudents && currentStudents.length > 0) {
        let filteredStudents = [...currentStudents];
        
        // Apply program filter with flexible matching
        if (program && program.trim() !== '') {
            filteredStudents = filteredStudents.filter(student => {
                const studentProgram = student.program || '';
                return studentProgram.toLowerCase().includes(program.toLowerCase()) ||
                       program.toLowerCase().includes(studentProgram.toLowerCase());
            });
            console.log('📊 After program filter:', filteredStudents.length);
        }
        
        // Apply year level filter
        if (yearLevel && yearLevel.trim() !== '') {
            filteredStudents = filteredStudents.filter(student => {
                return student.year_level === yearLevel;
            });
            console.log('📊 After year level filter:', filteredStudents.length);
        }
        
        // Apply semester filter
        if (semester && semester.trim() !== '') {
            filteredStudents = filteredStudents.filter(student => {
                return student.semester === semester;
            });
            console.log('📊 After semester filter:', filteredStudents.length);
        }
        
        // Apply search filter
        if (search && search.trim() !== '') {
            const searchTerm = search.toLowerCase();
            filteredStudents = filteredStudents.filter(student => {
                return (student.student_name && student.student_name.toLowerCase().includes(searchTerm)) ||
                       (student.student_id && student.student_id.toString().toLowerCase().includes(searchTerm)) ||
                       (student.student_email && student.student_email.toLowerCase().includes(searchTerm));
            });
            console.log('📊 After search filter:', filteredStudents.length);
        }
        
        // Update display with filtered results
        displayStudentsTable(filteredStudents);
        updateStudentsCount(filteredStudents.length);
        
    } else {
        // Fallback to server-side filtering
        loadStudentsForGrading();
    }
}

// Update students count display
function updateStudentsCount(count) {
    const studentsCountElement = document.getElementById('studentsCount');
    if (studentsCountElement) {
        studentsCountElement.textContent = count;
    }
}

// ADD this new function to update stats based on loaded student data
function updateStatsFromStudentData(students) {
    try {
        console.log('📊 Updating stats from loaded student data...');
        
        if (!students || students.length === 0) {
            console.log('⚠️ No students data to calculate stats from');
            return;
        }
        
        // Calculate stats from loaded students
        const totalStudents = students.length;
        const programs = new Set(students.map(s => s.program)).size;
        const activeClasses = new Set(students.map(s => `${s.program}-${s.year_level}-${s.semester}`)).size;
        const pendingGrades = students.filter(s => !s.has_grades).length;
        
        // Update the display
        const updateStat = (id, value) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
                console.log(`✅ Updated ${id} to:`, value);
            }
        };
        
        updateStat('totalStudents', totalStudents);
        updateStat('totalPrograms', programs);
        updateStat('activeClasses', activeClasses);
        updateStat('pendingGrades', pendingGrades);
        
        console.log('✅ Stats updated from student data:', {
            totalStudents, programs, activeClasses, pendingGrades
        });
        
    } catch (error) {
        console.error('❌ Error updating stats from student data:', error);
    }
}

// REPLACE the existing loadGradingStats function with this FIXED version
async function loadGradingStats() {
    try {
        console.log('📊 Loading grading statistics...');
        
        // FIXED: Use the correct endpoint that actually works
        const response = await fetch('/api/enrollment/grading/stats');
        
        if (response.ok) {
            const result = await response.json();
            
            if (result.success && result.stats) {
                const stats = result.stats;
                
                // FIXED: Update stats display with proper error handling
                const updateStat = (id, value) => {
                    const element = document.getElementById(id);
                    if (element) {
                        element.textContent = value || 0;
                        console.log(`✅ Updated stat ${id}:`, value);
                    } else {
                        console.warn('⚠️ Stats element not found:', id);
                    }
                };
                
                updateStat('totalStudents', stats.totalStudents);
                updateStat('totalPrograms', stats.totalPrograms);
                updateStat('activeClasses', stats.activeClasses);
                updateStat('pendingGrades', stats.pendingGrades);
                
                console.log('✅ Stats loaded successfully:', stats);
            } else {
                console.warn('⚠️ Stats response invalid:', result);
                // FALLBACK: Set stats to 0 if invalid response
                ['totalStudents', 'totalPrograms', 'activeClasses', 'pendingGrades'].forEach(id => {
                    const element = document.getElementById(id);
                    if (element) element.textContent = '0';
                });
            }
        } else {
            console.warn('⚠️ Stats endpoint returned error:', response.status);
            // FALLBACK: Set stats to 0 on error
            ['totalStudents', 'totalPrograms', 'activeClasses', 'pendingGrades'].forEach(id => {
                const element = document.getElementById(id);
                if (element) element.textContent = '0';
            });
        }
        
    } catch (error) {
        console.error('❌ Error loading stats:', error);
        // Don't show error to user for stats - they're not critical
        // Set fallback values
        ['totalStudents', 'totalPrograms', 'activeClasses', 'pendingGrades'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = '0';
        });
    }
}



// Get current faculty ID (implement based on your session management)
function getCurrentFacultyId() {
    // This should return the current logged-in faculty's ID
    // You might get this from session storage, a global variable, or an API call
    return localStorage.getItem('facultyId') || sessionStorage.getItem('userId') || 1;
}

// Utility functions for showing messages
function showSuccessMessage(message) {
    // Create or update a success message element
    showMessage(message, 'success');
}

function showErrorMessage(message) {
    // Create or update an error message element
    showMessage(message, 'error');
}

function showMessage(message, type) {
    // Remove existing message
    const existingMessage = document.querySelector('.message-popup');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message-popup ${type}`;
    messageDiv.innerHTML = `
        <div class="message-content">
            <span class="message-icon">${type === 'success' ? '✅' : '❌'}</span>
            <span class="message-text">${message}</span>
            <button class="message-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
        </div>
    `;
    
    // Add to page
    document.body.appendChild(messageDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageDiv && messageDiv.parentElement) {
            messageDiv.remove();
        }
    }, 5000);
}

// Add event listeners for filter inputs
document.addEventListener('DOMContentLoaded', function() {
    // Add enter key support for search
    const searchInput = document.getElementById('searchFilter');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                filterStudents();
            }
        });
    }
    
    // Add change listeners for select filters
    ['programFilter', 'yearLevelFilter', 'semesterFilter'].forEach(filterId => {
        const element = document.getElementById(filterId);
        if (element) {
            element.addEventListener('change', filterStudents);
        }
    });
});

// Keyboard shortcut for modal
document.addEventListener('keydown', function(e) {
    // Close modal with Escape key
    if (e.key === 'Escape') {
        const modal = document.getElementById('gradingModal');
        if (modal.classList.contains('active')) {
            closeGradingModal();
        }
    }
    
    // Save with Ctrl+S
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        const modal = document.getElementById('gradingModal');
        if (modal.classList.contains('active')) {
            const saveBtn = document.getElementById('saveGradesBtn');
            if (!saveBtn.disabled) {
                saveGrades();
            }
        }
    }
});
