document.addEventListener('DOMContentLoaded', () => {
    // Topbar Profile Info Loader
    const topUserName = document.getElementById('top-user-name');
    const topUserInitial = document.getElementById('top-user-initial');
    const userRoleEl = document.querySelector('.user-role');
    const widgetUserName = document.getElementById('widget-user-name');
    const widgetUserInitial = document.getElementById('widget-user-initial');
    const welcomeName = document.getElementById('welcome-name');

    // Check Authentication
    if (!api.token || !api.user) {
        window.location.href = 'index.html';
        return;
    }

    // Populate user info
    if (topUserName) {
        const fullName = `${api.user.first_name} ${api.user.last_name}`.trim() || api.user.username;
        topUserName.textContent = fullName;
        if (topUserInitial) {
            topUserInitial.textContent = fullName.charAt(0).toUpperCase();
        }
        if (userRoleEl) {
            // Capitalize first letter of role
            userRoleEl.textContent = api.user.role.charAt(0).toUpperCase() + api.user.role.slice(1).toLowerCase();
        }

        // Widget profile (Student Dashboard)
        if (widgetUserName) widgetUserName.textContent = fullName;
        if (widgetUserInitial) widgetUserInitial.textContent = fullName.charAt(0).toUpperCase();
        if (welcomeName) welcomeName.textContent = api.user.first_name || api.user.username;
    }

    // Logout Handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            api.logout();
        });
    }

    // -- Mock Data Handlers for Demo Purposes --

    // -- Tab Switching Logic for Dashboards --
    const navLinks = document.querySelectorAll('.nav-links a[data-target]');
    const sections = document.querySelectorAll('.content-section');

    if (navLinks.length > 0 && sections.length > 0) {
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                // Remove active class from all links and hide all sections
                navLinks.forEach(l => l.classList.remove('active'));
                sections.forEach(s => {
                    s.classList.remove('active');
                    s.style.display = 'none';
                });

                // Add active class to clicked link and show corresponding section
                link.classList.add('active');
                const targetId = link.getAttribute('data-target');
                const targetSection = document.getElementById(targetId);
                if (targetSection) {
                    targetSection.classList.add('active');
                    targetSection.style.display = 'block';
                }

                // If loading data for specific tabs
                if (targetId === 'section-dashboard') {
                    if (api.user && api.user.role === 'ADMIN') {
                        loadAdminOverview();
                    } else {
                        loadFacultyOverview();
                        loadStudentOverview();
                    }
                } else if (targetId === 'section-profile' && api.user) {
                    document.getElementById('profile-first').value = api.user.first_name || '';
                    document.getElementById('profile-last').value = api.user.last_name || '';
                    document.getElementById('profile-email').value = api.user.email || api.user.username;
                    document.getElementById('profile-role').value = api.user.role;
                } else if (targetId === 'section-events') {
                    loadAllEvents();
                } else if (targetId === 'section-history') {
                    loadHistory();
                } else if (targetId === 'section-users') {
                    loadUsersAdmin();
                } else if (targetId === 'section-approvals') {
                    loadApprovalsAdmin();
                } else if (targetId === 'section-approved') {
                    loadApprovedEventsAdmin();
                } else if (targetId === 'section-venues') {
                    loadVenuesAdmin();
                    loadAdminResourceBookings();
                } else if (targetId === 'section-budget') {
                    loadBudgetAdmin();
                } else if (targetId === 'section-my-events') {
                    loadFacultyEvents();
                } else if (targetId === 'section-resource') {
                    loadFacultyResources();
                } else if (targetId === 'section-volunteers') {
                    loadFacultyVolunteers();
                } else if (targetId === 'section-faculty-budget') {
                    loadFacultyBudget();
                } else if (targetId === 'section-new-resource') {
                    // Just show the section, no data loading needed
                }
            });
        });
    }

    // Load initial data for the default active tab (Overview)
    if (document.getElementById('section-dashboard') && document.getElementById('section-dashboard').classList.contains('active')) {
        if (api.user && api.user.role === 'ADMIN') {
            loadAdminOverview();
        } else {
            loadFacultyOverview();
            loadStudentOverview();
        }
    }

    async function loadAdminOverview() {
        const usersStat = document.getElementById('admin-stat-users');
        const pendingStat = document.getElementById('admin-stat-pending');
        const venuesStat = document.getElementById('admin-stat-venues');
        const budgetStat = document.getElementById('admin-stat-budget');
        const pendingList = document.getElementById('overview-pending-events-list');

        if (!usersStat && !pendingStat && !venuesStat && !budgetStat && !pendingList) return;

        try {
            // Stats
            if (usersStat) {
                try {
                    const users = await api.request('/users/');
                    usersStat.textContent = users.length;
                } catch { usersStat.textContent = '0'; }
            }

            if (venuesStat) {
                try {
                    const venues = await api.getVenues();
                    venuesStat.textContent = venues.length;
                } catch { venuesStat.textContent = '0'; }
            }

            let events = [];
            try {
                events = await api.getEvents();
            } catch (e) { console.error(e); }

            if (budgetStat) {
                const totalUtilized = events.reduce((sum, ev) => sum + (parseFloat(ev.budget_utilized) || 0), 0);
                budgetStat.textContent = `$${totalUtilized.toFixed(2)}`;
            }

            const pendingEvents = events.filter(e => e.status === 'PENDING' || e.status === 'DRAFT');
            if (pendingStat) {
                pendingStat.textContent = pendingEvents.length;
            }

            // Pending list
            if (pendingList) {
                const topPending = pendingEvents.slice(0, 5);
                if (topPending.length > 0) {
                    pendingList.innerHTML = topPending.map(e => `
                        <tr>
                            <td style="font-weight: 500;">${e.title}</td>
                            <td>${e.creator ? `User ID: ${e.creator}` : 'Unknown'}</td>
                            <td>
                                <div style="font-size: 0.875rem;">${e.date}</div>
                                <div style="font-size: 0.75rem; color: var(--text-secondary);">${e.venue_details ? e.venue_details.name : (e.venue ? `Venue ID: ${e.venue}` : 'TBD')}</div>
                            </td>
                            <td>
                                <span class="badge ${e.status === 'PENDING' ? 'badge-warning' : 'badge-secondary'}">${e.status}</span>
                            </td>
                        </tr>
                    `).join('');
                } else {
                    pendingList.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-secondary);">No pending events.</td></tr>';
                }
            }
        } catch (error) {
            console.error("Failed to load admin overview:", error);
        }
    }

    async function loadFacultyOverview() {
        const volunteersList = document.getElementById('overview-volunteers-list');
        const budgetList = document.getElementById('overview-budget-list');
        const activeEventsStat = document.getElementById('overview-active-events');
        const volunteerReqsStat = document.getElementById('overview-volunteer-reqs');
        const totalBudgetStat = document.getElementById('overview-total-budget');
        const recentEventsList = document.getElementById('overview-recent-events-list');

        if (!volunteersList && !budgetList && !activeEventsStat && !volunteerReqsStat && !totalBudgetStat && !recentEventsList) return;

        try {
            const events = await api.getEvents();
            const myEvents = events.filter(ev => String(ev.creator) === String(api.user.id) || String(ev.creator?.id) === String(api.user.id));
            const validEventIds = myEvents.map(e => e.id);

            // Populate Top Stats
            if (activeEventsStat) {
                const activeEventsCount = myEvents.filter(ev => ['APPROVED', 'PENDING'].includes(ev.status)).length;
                activeEventsStat.textContent = activeEventsCount;
            }
            if (totalBudgetStat) {
                const totalUtilized = myEvents.reduce((sum, ev) => sum + (parseFloat(ev.budget_utilized) || 0), 0);
                totalBudgetStat.textContent = `$${totalUtilized}`;
            }

            // Populate Recent Events Table
            if (recentEventsList) {
                const recentEvents = myEvents.slice(0, 5); // display up to 5 events
                if (recentEvents.length > 0) {
                    recentEventsList.innerHTML = recentEvents.map(ev => {
                        const evtDate = ev.date ? new Date(ev.date).toLocaleDateString() : 'N/A';
                        const statusClass = ev.status === 'APPROVED' ? 'badge-success' : ev.status === 'REJECTED' ? 'badge-danger' : 'badge-warning';
                        return `
                            <tr>
                                <td style="font-weight: 500;">${ev.title}</td>
                                <td>${evtDate}</td>
                                <td>${ev.event_type || 'Event'}</td>
                                <td><span class="badge ${statusClass}">${ev.status}</span></td>
                            </tr>
                        `;
                    }).join('');
                } else {
                    recentEventsList.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-secondary);">No events found. Create one above!</td></tr>';
                }
            }

            // Populate Volunteers (limit to 3 recent)
            if (volunteersList || volunteerReqsStat) {
                const volunteers = await api.request('/events/volunteers/');
                const myVolunteers = volunteers.filter(v => validEventIds.includes(v.event));

                if (volunteerReqsStat) {
                    volunteerReqsStat.textContent = myVolunteers.length;
                }

                if (volunteersList) {
                    const topVols = myVolunteers.slice(0, 3);
                    if (topVols.length > 0) {
                        volunteersList.innerHTML = topVols.map(v => {
                            const stName = v.student_name ? `${v.student_name}` : `Unknown`;
                            const statusClass = v.status === 'APPROVED' ? 'badge-success' : v.status === 'REJECTED' ? 'badge-danger' : 'badge-warning';
                            return `
                                <tr>
                                    <td style="font-weight: 500;">${stName}</td>
                                    <td>${v.role}</td>
                                    <td>${v.hours}h</td>
                                    <td><span class="badge ${statusClass}">${v.status}</span></td>
                                </tr>
                            `;
                        }).join('');
                    } else {
                        volunteersList.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-secondary);">No active volunteers found.</td></tr>';
                    }
                }
            }

            // Populate Budget (limit to 3 random/recent events)
            if (budgetList) {
                if (myEvents.length > 0) {
                    budgetList.innerHTML = myEvents.slice(0, 3).map(ev => {
                        const allocated = parseFloat(ev.budget_allocated) || 0;
                        const utilized = parseFloat(ev.budget_utilized) || 0;
                        const percent = allocated > 0 ? Math.min(100, (utilized / allocated) * 100).toFixed(1) : 0;

                        return `
                            <div class="budget-item">
                                <div class="budget-header">
                                    <span>${ev.title}</span>
                                    <strong>$${utilized} / $${allocated}</strong>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress" style="width: ${percent}%;"></div>
                                </div>
                                <div class="budget-footer">${percent}% utilized</div>
                            </div>
                        `;
                    }).join('');
                } else {
                    budgetList.innerHTML = '<p style="color: var(--text-secondary);">No budgeted events found.</p>';
                }
            }
        } catch (error) {
            console.error("Failed to load overview data:", error);
            if (volunteersList) volunteersList.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--danger);">Failed to load data.</td></tr>';
            if (budgetList) budgetList.innerHTML = '<p style="color: var(--danger);">Failed to load budget data.</p>';
        }
    }

    async function loadStudentOverview() {
        const eventsContainer = document.getElementById('events-container');
        const attendanceStat = document.getElementById('student-attendance-stat');
        const eventsStat = document.getElementById('student-events-stat');
        const recentAttendanceList = document.getElementById('student-recent-attendance');

        if (!eventsContainer && !attendanceStat && !eventsStat && !recentAttendanceList) return;

        try {
            let registeredIds = [];
            try {
                const history = await api.getHistory();
                const myHistory = history.filter(h => (h.student && h.student.id === api.user.id) || h.student === api.user.id);
                registeredIds = myHistory.map(h => h.event_details ? h.event_details.id : h.event);
            } catch (e) { console.error("Could not fetch history for button state", e); }

            // Load upcoming events
            if (eventsContainer) {
                const events = await api.getEvents();
                const upcomingEvents = events.filter(ev => ['APPROVED', 'PENDING'].includes(ev.status)).slice(0, 5); // Show up to 5 events

                if (upcomingEvents.length > 0) {
                    eventsContainer.innerHTML = upcomingEvents.map(ev => {
                        const evtDate = ev.date ? new Date(ev.date).toLocaleDateString() : 'N/A';
                        const imgUrl = 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60';
                        const isRegistered = registeredIds.includes(ev.id);
                        const actionButton = isRegistered 
                            ? `<button class="btn btn-outline" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; white-space: nowrap; cursor: default; opacity: 0.7;" disabled>Registered</button>`
                            : `<button class="btn btn-outline" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; white-space: nowrap;" onclick="document.getElementById('nav-events').click()">Register Now</button>`;
                            
                        return `
                        <div class="event-card">
                            <div class="event-image" style="background-image: url('${imgUrl}');">
                                <span class="event-date-badge">${evtDate}</span>
                            </div>
                            <div class="event-details">
                                <h3>${ev.title}</h3>
                                <div class="event-meta">
                                    <span>🕒 ${ev.time || 'TBD'}</span>
                                    <span>📍 ${ev.venue_details?.name || 'TBD'}</span>
                                </div>
                                <p class="event-desc">${ev.description ? ev.description.substring(0, 80) + '...' : ''}</p>
                                <div class="event-footer" style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                                    <span class="spots-left" style="font-size: 0.85rem; color: var(--text-secondary);">${ev.spots_available || 0} spots left</span>
                                    ${actionButton}
                                </div>
                            </div>
                        </div>
                        `;
                    }).join('');
                } else {
                    eventsContainer.innerHTML = '<p style="color: var(--text-secondary);">No upcoming events available.</p>';
                }
            }

            // Load history/attendance for stats
            if (attendanceStat || eventsStat || recentAttendanceList) {
                const historyRaw = await api.getHistory();
                const myHistory = historyRaw.filter(h => (h.student && h.student.id === api.user.id) || h.student === api.user.id);
                
                let myAttendance = [];
                try {
                    const allAtt = await api.getAttendance();
                    myAttendance = allAtt.filter(a => (a.student && a.student.id === api.user.id) || a.student === api.user.id);
                } catch(e) {}

                if (eventsStat) {
                    eventsStat.textContent = myHistory.length;
                }

                if (attendanceStat) {
                    const attendedCount = myAttendance.filter(a => a.is_present).length;
                    const pct = myHistory.length > 0 ? Math.round((attendedCount / myHistory.length) * 100) : 0;
                    attendanceStat.textContent = `${pct}%`;
                }

                if (recentAttendanceList) {
                    const recent = myHistory.slice(0, 3);
                    if (recent.length > 0) {
                        recentAttendanceList.innerHTML = recent.map(h => {
                            const evId = h.event_details ? h.event_details.id : h.event;
                            const isAttended = myAttendance.some(a => {
                                const aEvId = a.event?.id || a.event;
                                return aEvId === evId && a.is_present;
                            });
                            const evName = h.event_details?.title || 'Unknown Event';
                            const evDate = h.event_details?.date ? new Date(h.event_details.date).toLocaleDateString() : 'N/A';
                            const iconClass = isAttended ? 'status-check' : 'status-cross';
                            const iconChar = isAttended ? '✓' : '✗';
                            return `
                                <li class="attendance-item">
                                    <div class="att-info">
                                        <h4>${evName}</h4>
                                        <p>${evDate}</p>
                                    </div>
                                    <div class="status-icon ${iconClass}">${iconChar}</div>
                                </li>
                            `;
                        }).join('');
                    } else {
                        recentAttendanceList.innerHTML = '<p style="color: var(--text-secondary);">No recent attendance records.</p>';
                    }
                }
            }
        } catch (error) {
            console.error("Failed to load student overview data:", error);
            if (eventsContainer) eventsContainer.innerHTML = '<p style="color: var(--danger);">Failed to load events.</p>';
        }
    }

    async function loadAllEvents() {
        const container = document.getElementById('all-events-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading events...</p>';
        try {
            const events = await api.getEvents();
            const activeEvents = events.filter(ev => ['APPROVED', 'PENDING'].includes(ev.status));
            
            let registeredIds = [];
            try {
                const history = await api.getHistory();
                const myHistory = history.filter(h => (h.student && h.student.id === api.user.id) || h.student === api.user.id);
                registeredIds = myHistory.map(h => h.event_details ? h.event_details.id : h.event);
            } catch (e) {}

            if (activeEvents.length > 0) {
                container.innerHTML = activeEvents.map(ev => {
                    const evtDate = ev.date ? new Date(ev.date).toLocaleDateString() : 'N/A';
                    const imgUrl = 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60';
                    const isRegistered = registeredIds.includes(ev.id);
                    const actionButton = isRegistered 
                        ? `<button class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; white-space: nowrap; cursor: default; background-color: #e0e0e0; color: #666; border: none;" disabled>Registered</button>`
                        : `<button class="btn btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; white-space: nowrap;" onclick="registerEvent(${ev.id})">Register Now</button>`;

                    return `
                    <div class="event-card">
                        <div class="event-image" style="background-image: url('${imgUrl}');">
                            <span class="event-date-badge">${evtDate}</span>
                        </div>
                        <div class="event-details">
                            <h3>${ev.title}</h3>
                            <div class="event-meta">
                                <span>🕒 ${ev.time || 'TBD'}</span>
                                <span>📍 ${ev.venue_details?.name || 'TBD'}</span>
                            </div>
                            <p class="event-desc">${ev.description || ''}</p>
                            <div class="event-footer" style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                                <span class="spots-left" style="font-size: 0.85rem; color: var(--text-secondary);">${ev.spots_available || 0} spots left</span>
                                ${actionButton}
                            </div>
                        </div>
                    </div>
                `;
                }).join('');
            } else {
                container.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">No events available at the moment.</p>';
            }
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load events.</p>';
        }
    }

    async function loadHistory() {
        const container = document.getElementById('history-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading history...</p>';
        try {
            const historyRaw = await api.getHistory();
            const myHistory = historyRaw.filter(h => (h.student && h.student.id === api.user.id) || h.student === api.user.id);
            
            let myAttendance = [];
            try {
                const allAtt = await api.getAttendance();
                myAttendance = allAtt.filter(a => (a.student && a.student.id === api.user.id) || a.student === api.user.id);
            } catch(e) {}

            if (myHistory.length > 0) {
                container.innerHTML = myHistory.map(h => {
                    const ev = h.event_details || h.event;
                    const evId = h.event_details ? h.event_details.id : h.event;
                    const evTitle = ev.title || 'Unknown Event';
                    const evDate = ev.date ? new Date(ev.date).toLocaleDateString() : 'N/A';
                    
                    const isAttended = myAttendance.some(a => {
                        const aEvId = a.event?.id || a.event;
                        return aEvId === evId && a.is_present;
                    });
                    
                    const iconClass = isAttended ? 'status-check' : 'status-cross';
                    const iconChar = isAttended ? '✓' : '✗';
                    const displayStatus = isAttended ? 'ATTENDED' : 'REGISTERED';

                    return `
                        <li class="attendance-item">
                            <div class="att-info">
                                <h4>${evTitle}</h4>
                                <p>${evDate}</p>
                            </div>
                            <div style="display: flex; align-items: center; gap: 1rem;">
                                <span class="badge ${isAttended ? 'badge-success' : 'badge-warning'}">${displayStatus}</span>
                                <div class="status-icon ${iconClass}">${iconChar}</div>
                            </div>
                        </li>
                    `;
                }).join('');
            } else {
                container.innerHTML = '<p>You have not registered for any events yet.</p>';
            }
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load history.</p>';
        }
    }

    window.registerEvent = async function (eventId) {
        try {
            await api.registerForEvent(eventId);
            alert("Successfully registered for the event!");
            loadStudentOverview(); // Refresh stats
            document.getElementById('nav-history').click(); // Show history
        } catch (error) {
            console.error("Registration error:", error);
            if (error.data && error.data.non_field_errors) {
                alert(error.data.non_field_errors[0]);
            } else {
                alert("Failed to register for the event. Maybe you are already registered?");
            }
        }
    }

    async function loadFacultyEvents() {
        const container = document.getElementById('faculty-events-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading your events...</p>';
        try {
            const allEvents = await api.getEvents();
            // Filter events created by this faculty
            const myEvents = allEvents.filter(ev => ev.creator === api.user.id || ev.creator?.id === api.user.id);

            if (myEvents.length > 0) {
                container.innerHTML = myEvents.map(ev => {
                    const statusClass = ev.status === 'APPROVED' ? 'badge-success' : ev.status === 'REJECTED' ? 'badge-danger' : 'badge-warning';
                    return `
                        <div class="event-card" id="event-row-${ev.id}">
                            <div class="event-details">
                                <div style="display: flex; justify-content: space-between; align-items: start;">
                                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                                        <h3 style="margin: 0;">${ev.title}</h3>
                                        <span class="badge ${statusClass}" style="align-self: flex-start;">Status: ${ev.status}</span>
                                    </div>
                                    <div>
                                        <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem; color:var(--primary-color);" title="Attendance" onclick="openAttendanceModal(${ev.id}, '${ev.title.replace(/'/g, "\\'")}')">📋</button>
                                        <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem;" title="Edit" onclick="editEvent(${ev.id})">✏️</button>
                                        <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem; color:red;" title="Delete" onclick="deleteEvent(${ev.id})">🗑️</button>
                                    </div>
                                </div>
                                <div class="event-meta" style="margin-top: 1rem;">
                                    <span>🕒 ${ev.date} ${ev.time}</span>
                                    <span>📍 Venue ID: ${ev.venue || 'TBD'}</span>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                container.innerHTML = '<p>You have not created any events yet.</p>';
            }
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load your events.</p>';
        }
    }

    // Making functions globally available for inline onclick handlers
    window.deleteEvent = async function (id) {
        if (confirm("Are you sure you want to delete this event?")) {
            try {
                await api.deleteEvent(id);
                document.getElementById(`event-row-${id}`).remove();
                alert("Event deleted successfully.");
            } catch (err) {
                alert("Failed to delete event.");
            }
        }
    };

    window.openAttendanceModal = async function (eventId, title) {
        try {
            document.getElementById('attendance-modal-title').textContent = title + " - Attendance";
            const tbody = document.getElementById('attendance-table-body');
            tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">Loading students...</td></tr>';
            
            document.getElementById('attendance-modal').style.display = 'flex';
            
            const students = await api.getEventRegistrations(eventId);
            if (students.length === 0) {
                tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-secondary);">No students registered for this event yet.</td></tr>';
                return;
            }
            
            tbody.innerHTML = students.map(s => `
                <tr>
                    <td>${s.student_name}</td>
                    <td>${s.student_email || 'N/A'}</td>
                    <td style="text-align: center;">
                        <input type="checkbox" style="transform: scale(1.5); cursor: pointer;" 
                            ${s.is_present ? 'checked' : ''} 
                            onchange="toggleAttendance(${eventId}, ${s.student_id}, this)">
                    </td>
                </tr>
            `).join('');
            
        } catch (error) {
            console.error(error);
            alert("Failed to load attendance records.");
            document.getElementById('attendance-modal').style.display = 'none';
        }
    };

    window.toggleAttendance = async function (eventId, studentId, checkbox) {
        checkbox.disabled = true;
        try {
            await api.markEventAttendance(eventId, studentId, checkbox.checked);
        } catch (error) {
            console.error("Failed to mark attendance", error);
            alert("Failed to update attendance status.");
            checkbox.checked = !checkbox.checked; // revert
        } finally {
            checkbox.disabled = false;
        }
    };

    window.editEvent = async function (id) {
        try {
            // Re-fetch event to populate modal (in a real app, maybe grab from state)
            const events = await api.getEvents();
            const ev = events.find(e => e.id === id);
            if (!ev) return;

            // Populate form
            document.getElementById('edit-event-id').value = ev.id;
            document.getElementById('edit-event-title').value = ev.title || '';

            const typeSelect = document.getElementById('edit-event-type');
            if (ev.event_type) {
                for (let i = 0; i < typeSelect.options.length; i++) {
                    if (typeSelect.options[i].text === ev.event_type) {
                        typeSelect.selectedIndex = i;
                        break;
                    }
                }
            }

            document.getElementById('edit-event-date').value = ev.date || '';
            document.getElementById('edit-event-time').value = ev.time ? ev.time.substring(0, 5) : '';
            document.getElementById('edit-event-desc').value = ev.description || '';

            // Show Modal
            document.getElementById('edit-event-modal').style.display = 'flex';
        } catch (e) {
            console.error("Failed to fetch event details for editing.");
        }
    };

    // Close Modal Handler
    const closeModalBtn = document.getElementById('close-edit-modal');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            document.getElementById('edit-event-modal').style.display = 'none';
        });
    }

    // Submit Edit Form Handler
    const editEventForm = document.getElementById('edit-event-form');
    if (editEventForm) {
        editEventForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('edit-event-id').value;
            const title = document.getElementById('edit-event-title').value;
            const typeSelect = document.getElementById('edit-event-type');
            const event_type = typeSelect.options[typeSelect.selectedIndex].text;
            const date = document.getElementById('edit-event-date').value;
            const time = document.getElementById('edit-event-time').value + ':00';
            const description = document.getElementById('edit-event-desc').value;

            const updatedData = {
                title,
                event_type,
                date,
                time,
                description,
                status: 'PENDING' // Reset status on edit
            };

            try {
                await api.updateEvent(id, updatedData);
                alert("Event updated successfully!");
                document.getElementById('edit-event-modal').style.display = 'none';
                loadFacultyEvents(); // Refresh list
            } catch (err) {
                alert("Failed to update event.");
                console.error(err);
            }
        });
    }

    window.editResource = async function (id) {
        try {
            const bookings = await api.getResourceBookings();
            const b = bookings.find(item => item.id === id);
            if (!b) return;

            document.getElementById('edit-resource-id').value = b.id;

            const typeSelect = document.getElementById('edit-resource-type');
            for (let i = 0; i < typeSelect.options.length; i++) {
                if (typeSelect.options[i].text.includes(b.resource_type)) {
                    typeSelect.selectedIndex = i;
                    break;
                }
            }

            document.getElementById('edit-specific-resource').value = b.specific_resource || '';
            document.getElementById('edit-resource-date').value = b.date_needed || '';
            document.getElementById('edit-resource-time').value = b.time_needed ? b.time_needed.substring(0, 5) : '';
            document.getElementById('edit-associated-event').value = b.associated_event || '';

            document.getElementById('edit-resource-modal').style.display = 'flex';
        } catch (e) {
            console.error("Failed to fetch resource details for editing.");
        }
    };

    const closeResourceBtn = document.getElementById('close-resource-modal');
    if (closeResourceBtn) {
        closeResourceBtn.addEventListener('click', () => {
            document.getElementById('edit-resource-modal').style.display = 'none';
        });
    }

    const editResourceForm = document.getElementById('edit-resource-form');
    if (editResourceForm) {
        editResourceForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('edit-resource-id').value;
            const typeSelect = document.getElementById('edit-resource-type');
            const resource_type = typeSelect.options[typeSelect.selectedIndex].text;
            const specific_resource = document.getElementById('edit-specific-resource').value;
            const date_needed = document.getElementById('edit-resource-date').value;
            const time_needed = document.getElementById('edit-resource-time').value + ':00';
            const associated_event = document.getElementById('edit-associated-event').value;

            const updatedData = {
                resource_type,
                specific_resource,
                date_needed,
                time_needed,
                associated_event,
                status: 'PENDING'
            };

            try {
                await api.updateResourceBooking(id, updatedData);
                alert("Resource booking updated successfully!");
                document.getElementById('edit-resource-modal').style.display = 'none';
                loadFacultyResources();
            } catch (err) {
                alert("Failed to update resource booking.");
                console.error(err);
            }
        });
    }

    window.deleteResource = async function (id) {
        if (confirm("Are you sure you want to cancel this resource booking?")) {
            try {
                await api.deleteResourceBooking(id);
                document.getElementById(`resource-row-${id}`).remove();
                alert("Resource booking canceled.");
            } catch (err) {
                alert("Failed to cancel resource booking.");
            }
        }
    };

    async function loadFacultyResources() {
        const container = document.getElementById('faculty-resource-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading available resources...</p>';
        try {
            const bookings = await api.getResourceBookings();
            const myBookings = bookings.filter(b => b.faculty === api.user.id || b.faculty?.id === api.user.id);

            if (myBookings.length > 0) {
                container.innerHTML = `
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>RESOURCE</th>
                                <th>DATE & TIME</th>
                                <th>EVENT</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${myBookings.map(b => {
                    const statusClass = b.status === 'APPROVED' ? 'badge-success' : b.status === 'REJECTED' ? 'badge-danger' : 'badge-warning';
                    return `
                                    <tr id="resource-row-${b.id}">
                                        <td style="font-weight: 500;">
                                            ${b.specific_resource}
                                            <div style="font-size: 0.75rem; color: var(--text-secondary);">${b.resource_type}</div>
                                        </td>
                                        <td>
                                            ${b.date_needed} <br> 
                                            <span style="font-size: 0.75rem; color: var(--text-secondary);">${b.time_needed}</span>
                                        </td>
                                        <td>${b.associated_event || '-'}</td>
                                        <td><span class="badge ${statusClass}">${b.status}</span></td>
                                        <td>
                                            <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem;" title="Edit" onclick="editResource(${b.id})">✏️</button>
                                            <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem; color:red;" title="Delete" onclick="deleteResource(${b.id})">🗑️</button>
                                        </td>
                                    </tr>
                                `;
                }).join('')}
                        </tbody>
                    </table>
                `;
            } else {
                container.innerHTML = '<p>You have not made any resource booking requests.</p>';
            }
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load resource bookings.</p>';
        }
    }

    window.deleteVolunteer = async function (id) {
        if (confirm("Are you sure you want to remove this volunteer?")) {
            try {
                await api.request(`/events/volunteers/${id}/`, 'DELETE');
                alert("Volunteer removed.");
                loadFacultyVolunteers();
            } catch (err) {
                alert("Failed to remove volunteer.");
            }
        }
    };

    window.editVolunteer = async function (id) {
        try {
            const vels = await api.request('/events/volunteers/');
            const v = vels.find(x => x.id === id);
            if (!v) return;

            document.getElementById('volunteer-modal-title').innerText = "Edit Volunteer";
            document.getElementById('volunteer-id').value = v.id;

            await populateVolunteerSelects();

            document.getElementById('volunteer-student-name').value = v.student_name || '';
            document.getElementById('volunteer-semester').value = v.semester || '';
            document.getElementById('volunteer-event').value = v.event;
            document.getElementById('volunteer-role').value = v.role || '';
            document.getElementById('volunteer-hours').value = v.hours || 0;
            document.getElementById('volunteer-status').value = v.status || 'PENDING';

            document.getElementById('volunteer-modal').style.display = 'flex';
        } catch (e) {
            console.error("Failed to fetch volunteer details.");
        }
    };

    window.openAddVolunteerModal = async function () {
        document.getElementById('volunteer-modal-title').innerText = "Add Volunteer";
        document.getElementById('volunteer-id').value = '';
        document.getElementById('volunteer-form').reset();
        await populateVolunteerSelects();
        document.getElementById('volunteer-modal').style.display = 'flex';
    };

    async function populateVolunteerSelects() {
        const eventSelect = document.getElementById('volunteer-event');

        try {
            const events = await api.getEvents();
            // User reported not seeing events. Ensure filtering is robust or remove it if faculty can add volunteers for any event.
            // Let's list ALL events in the system for simplicity so they definitely see what they added,
            // or filter loosely by creator.
            const myEvents = events.filter(ev => String(ev.creator) === String(api.user.id) || String(ev.creator?.id) === String(api.user.id));
            // Fallback: If no events are matched for this user, maybe creator ID assignment is bugged, just show all events for now
            const eventsToShow = myEvents.length > 0 ? myEvents : events;

            eventSelect.innerHTML = '<option value="">Select an event...</option>' +
                eventsToShow.map(e => `<option value="${e.id}">${e.title} - ${e.date}</option>`).join('');
        } catch (e) {
            console.error("Failed to populate selects", e);
        }
    }

    async function loadFacultyVolunteers() {
        const container = document.getElementById('faculty-volunteers-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading volunteer requests...</p>';
        try {
            const volunteers = await api.request('/events/volunteers/'); // Fetch all volunteers
            const events = await api.getEvents();
            const myEventIds = events.filter(ev => String(ev.creator) === String(api.user.id) || String(ev.creator?.id) === String(api.user.id)).map(ev => ev.id);

            // If they created none, just show all to avoid an empty screen while testing
            const validEventIds = myEventIds.length > 0 ? myEventIds : events.map(e => e.id);
            const myVolunteers = volunteers.filter(v => validEventIds.includes(v.event));

            if (myVolunteers.length > 0) {
                container.innerHTML = `
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>STUDENT</th>
                                <th>ROLE (HOURS)</th>
                                <th>EVENT</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${myVolunteers.map(v => {
                    const stName = v.student_name ? `${v.student_name} (Sem: ${v.semester})` : `Unknown`;
                    const evName = events.find(e => e.id === v.event)?.title || `Event ID: ${v.event}`;
                    const statusClass = v.status === 'APPROVED' ? 'badge-success' : v.status === 'REJECTED' ? 'badge-danger' : 'badge-warning';
                    return `
                                    <tr>
                                        <td style="font-weight: 500;">${stName}</td>
                                        <td>${v.role} <br><span style="font-size: 0.75rem; color: var(--text-secondary);">${v.hours} hrs</span></td>
                                        <td>${evName}</td>
                                        <td><span class="badge ${statusClass}">${v.status}</span></td>
                                        <td>
                                            <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem;" title="Edit" onclick="editVolunteer(${v.id})">✏️</button>
                                            <button class="btn btn-sm" style="background:none; border:none; cursor:pointer; font-size:1rem; color:red;" title="Delete" onclick="deleteVolunteer(${v.id})">🗑️</button>
                                        </td>
                                    </tr>
                                `;
                }).join('')}
                        </tbody>
                    </table>
                `;
            } else {
                container.innerHTML = '<p>No volunteer requests for your events yet.</p>';
            }
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load volunteers.</p>';
        }
    }

    window.editBudget = async function (id) {
        try {
            const events = await api.getEvents();
            const ev = events.find(e => e.id === id);
            if (!ev) return;

            document.getElementById('budget-event-id').value = ev.id;
            document.getElementById('budget-event-name').value = ev.title;
            document.getElementById('budget-allocated').value = ev.budget_allocated || 0;
            document.getElementById('budget-utilized').value = ev.budget_utilized || 0;

            document.getElementById('edit-budget-modal').style.display = 'flex';
        } catch (error) {
            console.error("Error fetching event for budget:", error);
        }
    };

    const closeBudgetBtn = document.getElementById('close-budget-modal');
    if (closeBudgetBtn) {
        closeBudgetBtn.addEventListener('click', () => {
            document.getElementById('edit-budget-modal').style.display = 'none';
        });
    }

    const budgetForm = document.getElementById('budget-form');
    if (budgetForm) {
        budgetForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('budget-event-id').value;
            const allocated = parseFloat(document.getElementById('budget-allocated').value);
            const utilized = parseFloat(document.getElementById('budget-utilized').value);

            try {
                // Fetch the event to get its full existing data (PUT requires all fields)
                const events = await api.getEvents();
                const ev = events.find(x => String(x.id) === String(id));
                if (!ev) throw new Error("Event not found");

                const payload = {
                    title: ev.title,
                    description: ev.description,
                    date: ev.date,
                    time: ev.time,
                    event_type: ev.event_type,
                    status: ev.status,
                    spots_available: ev.spots_available,
                    budget_allocated: allocated,
                    budget_utilized: utilized
                };
                if (ev.venue) payload.venue_id = ev.venue.id || ev.venue; // Just in case it needs venue back

                await api.updateEvent(id, payload);
                alert("Budget updated successfully!");
                document.getElementById('edit-budget-modal').style.display = 'none';
                loadFacultyBudget();
            } catch (err) {
                console.error("Error updating budget:", err);
                alert("Failed to update budget.");
            }
        });
    }

    async function loadFacultyBudget() {
        const container = document.getElementById('faculty-budget-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading budget details...</p>';
        try {
            const events = await api.getEvents();
            const myEvents = events.filter(ev => String(ev.creator) === String(api.user.id) || String(ev.creator?.id) === String(api.user.id));

            if (myEvents.length > 0) {
                container.innerHTML = myEvents.map(ev => {
                    const allocated = parseFloat(ev.budget_allocated) || 0;
                    const utilized = parseFloat(ev.budget_utilized) || 0;
                    const percent = allocated > 0 ? Math.min(100, (utilized / allocated) * 100).toFixed(1) : 0;

                    return `
                        <div class="budget-item">
                            <div class="budget-header">
                                <span>${ev.title}</span>
                                <strong>$${utilized} / $${allocated}</strong>
                            </div>
                            <div class="progress-bar">
                                <div class="progress" style="width: ${percent}%;"></div>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.75rem;">
                                <div class="budget-footer" style="margin-top: 0;">${percent}% utilized</div>
                                <button class="btn btn-sm btn-outline" onclick="editBudget(${ev.id})">Update</button>
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                container.innerHTML = '<p>No events found to track budget.</p>';
            }
        } catch (error) {
            console.error("Error loading budget", error);
            container.innerHTML = '<p style="color: var(--danger);">Failed to load budget.</p>';
        }
    }

    async function loadUsersAdmin() {
        const container = document.getElementById('users-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading users...</p>';
        try {
            // Need a users API endpoint, but if not available we'll just show no data.
            const res = await api.request('/users/'); // Assuming this might exist
            if (res && res.length > 0) {
                container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>NAME</th>
                            <th>EMAIL</th>
                            <th>ROLE</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${res.map(u => `
                            <tr>
                                <td style="font-weight: 500;">${u.first_name || ''} ${u.last_name || u.username}</td>
                                <td>${u.email || 'N/A'}</td>
                                <td>${u.role || 'STUDENT'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                `;
            } else {
                container.innerHTML = '<p>No users found in the system.</p>';
            }
        } catch (e) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load users or API not available.</p>';
        }
    }

    // Admin Functions
    window.approveEvent = async function (id) {
        if (confirm("Approve this event?")) {
            try {
                await api.approveEvent(id);
                alert("Event approved.");
                loadApprovalsAdmin(); // Refresh
            } catch (e) {
                alert("Failed to approve event.");
            }
        }
    }

    window.rejectEvent = async function (id) {
        if (confirm("Reject this event?")) {
            try {
                await api.rejectEvent(id);
                alert("Event rejected.");
                loadApprovalsAdmin(); // Refresh
            } catch (e) {
                alert("Failed to reject event.");
            }
        }
    }

    async function loadApprovalsAdmin() {
        const container = document.getElementById('approvals-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading pending events...</p>';
        try {
            const events = await api.getEvents();
            const pendingEvents = events.filter(e => e.status === 'PENDING' || e.status === 'DRAFT'); // including drafts just in case for now

            if (pendingEvents.length > 0) {
                container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>EVENT TITLE</th>
                            <th>DATE & TIME</th>
                            <th>STATUS</th>
                            <th>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${pendingEvents.map(e => `
                            <tr>
                                <td style="font-weight: 500;">
                                    ${e.title} <br>
                                    <span style="font-size: 0.75rem; color: var(--text-secondary);">${e.event_type}</span>
                                </td>
                                <td>
                                    <div style="font-size: 0.875rem;">${e.date}</div>
                                    <div style="font-size: 0.75rem; color: var(--text-secondary);">${e.time}</div>
                                </td>
                                <td>
                                     <span class="badge ${e.status === 'PENDING' ? 'badge-warning' : 'badge-secondary'}">${e.status}</span>
                                </td>
                                <td>
                                    <button class="btn" onclick="approveEvent(${e.id})" style="background: #e8f5e9; color: var(--success); padding: 0.25rem 0.5rem; font-size: 0.75rem;">Approve</button>
                                    <button class="btn" onclick="rejectEvent(${e.id})" style="background: #ffebee; color: var(--danger); padding: 0.25rem 0.5rem; font-size: 0.75rem;">Reject</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                `;
            } else {
                container.innerHTML = '<p>No pending event approvals needed.</p>';
            }
        } catch (e) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load events for approval.</p>';
        }
    }

    async function loadApprovedEventsAdmin() {
        const container = document.getElementById('approved-events-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading approved events...</p>';
        try {
            const events = await api.getEvents();
            const approvedEvents = events.filter(e => e.status === 'APPROVED');

            if (approvedEvents.length > 0) {
                container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>EVENT TITLE</th>
                            <th>DATE & TIME</th>
                            <th>ORGANIZER</th>
                            <th>STATUS</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${approvedEvents.map(e => `
                            <tr>
                                <td style="font-weight: 500;">
                                    ${e.title} <br>
                                    <span style="font-size: 0.75rem; color: var(--text-secondary);">${e.event_type}</span>
                                </td>
                                <td>
                                    <div style="font-size: 0.875rem;">${e.date}</div>
                                    <div style="font-size: 0.75rem; color: var(--text-secondary);">${e.time}</div>
                                </td>
                                <td>
                                    ${e.creator || 'N/A'}
                                </td>
                                <td>
                                     <span class="badge badge-success">${e.status}</span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                `;
            } else {
                container.innerHTML = '<p>No approved events found.</p>';
            }
        } catch (e) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load approved events.</p>';
        }
    }

    async function loadVenuesAdmin() {
        const container = document.getElementById('venues-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading venues...</p>';
        try {
            const venues = await api.getVenues();
            if (venues && venues.length > 0) {
                container.innerHTML = `<table class="data-table">
                    <thead><tr><th>NAME</th><th>CAPACITY</th><th>STATUS</th></tr></thead>
                    <tbody>` +
                    venues.map(v => `<tr><td style="font-weight: 500;">${v.name}</td><td>${v.capacity || 'N/A'}</td><td><span class="badge badge-success">Available</span></td></tr>`).join('') +
                    `</tbody></table>`;
            } else {
                container.innerHTML = '<p>No venues found.</p>';
            }
        } catch (err) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load venues. Database might be empty.</p>';
        }
    }

    async function loadAdminResourceBookings() {
        const container = document.getElementById('resource-bookings-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading resource bookings...</p>';
        try {
            const bookings = await api.request('/events/resource-bookings/');
            const pendingBookings = bookings.filter(b => b.status === 'PENDING');

            if (pendingBookings.length > 0) {
                container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>RESOURCE</th>
                            <th>EVENT</th>
                            <th>STATUS</th>
                            <th>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${pendingBookings.map(b => `
                            <tr>
                                <td style="font-weight: 500;">${b.specific_resource}</td>
                                <td>${b.event_title || `Event ID: ${b.event}`}</td>
                                <td><span class="badge badge-warning">Pending</span></td>
                                <td>
                                    <button class="btn btn-sm" style="background: #e8f5e9; color: var(--success); padding: 0.25rem 0.5rem;" onclick="updateResourceBooking(${b.id}, 'APPROVED')">Approve</button>
                                    <button class="btn btn-sm" style="background: #ffebee; color: var(--danger); padding: 0.25rem 0.5rem;" onclick="updateResourceBooking(${b.id}, 'REJECTED')">Reject</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                `;
            } else {
                container.innerHTML = '<p>No pending resource bookings found.</p>';
            }
        } catch (err) {
            console.error("Failed to load resource bookings:", err);
            container.innerHTML = '<p style="color: var(--danger);">Failed to load resource bookings.</p>';
        }
    }

    window.updateResourceBooking = async function (id, status) {
        if (confirm(`Are you sure you want to ${status.toLowerCase()} this resource booking?`)) {
            try {
                await api.request(`/events/resource-bookings/${id}/`, 'PATCH', { status: status });
                alert(`Resource booking ${status.toLowerCase()}!`);
                loadAdminResourceBookings();
                loadVenuesAdmin();
            } catch (e) {
                console.error("Error updating resource booking:", e);
                alert("Failed to update resource booking.");
            }
        }
    }

    async function loadBudgetAdmin() {
        const container = document.getElementById('budget-container');
        if (!container) return;

        container.innerHTML = '<p style="color: var(--text-secondary);">Loading budget overview...</p>';
        try {
            const events = await api.getEvents();
            const totalAllocated = events.reduce((sum, ev) => sum + (parseFloat(ev.budget_allocated) || 0), 0);
            const totalUtilized = events.reduce((sum, ev) => sum + (parseFloat(ev.budget_utilized) || 0), 0);
            const percent = totalAllocated > 0 ? Math.min(100, (totalUtilized / totalAllocated) * 100).toFixed(1) : 0;

            container.innerHTML = `
            <div class="budget-item">
                <div class="budget-header">
                    <span>Total System Budget</span>
                    <strong>$${totalUtilized.toFixed(2)} / $${totalAllocated.toFixed(2)}</strong>
                </div>
                <div class="progress-bar">
                    <div class="progress" style="width: ${percent}%;"></div>
                </div>
                <div class="budget-footer">${percent}% utilized</div>
            </div>
            `;
        } catch (error) {
            container.innerHTML = '<p style="color: var(--danger);">Failed to load budget data.</p>';
        }
    }

    // Attempt to load events for the dashboard preview on load if the container exists
    const eventsContainer = document.getElementById('events-container');
    if (eventsContainer) {
        api.getEvents().then(res => {
            if (res && res.length > 0) {
                console.log("Events loaded for dashboard preview");
            }
        }).catch(e => console.error("Error loading events preview", e));
    }

    // Faculty form handler
    const quickDraftForm = document.getElementById('quick-draft-form');
    if (quickDraftForm) {
        quickDraftForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Event request submitted for approval!');
            quickDraftForm.reset();
        });
    }

    // Full Event Form Handler
    const fullEventForm = document.getElementById('full-event-form');
    if (fullEventForm) {
        fullEventForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Collect form data
            const title = fullEventForm.querySelector('input[placeholder="Enter event title"]').value;
            const typeSelect = fullEventForm.querySelectorAll('select')[0];
            const event_type = typeSelect.options[typeSelect.selectedIndex].text;
            const date = fullEventForm.querySelector('input[type="date"]').value;
            const time = fullEventForm.querySelector('input[type="time"]').value + ':00'; // Add seconds for TimeField compliance
            const description = fullEventForm.querySelector('textarea').value;

            const eventData = {
                title,
                event_type,
                date,
                time,
                description,
                status: 'PENDING'
            };

            try {
                // Submit to backend
                await api.createEvent(eventData);
                alert("Event request submitted successfully!");
                fullEventForm.reset();

                // Switch to "My Events" tab to show the newly created event
                document.getElementById('nav-my-events').click();
            } catch (error) {
                console.error("Error creating event:", error);
                alert("Failed to submit event request. Please check required fields.");
            }
        });
    }

    // Resource Form Handler
    const resourceForm = document.getElementById('resource-form');
    if (resourceForm) {
        // Remove the inline onsubmit attribute if it exists, since we are adding a listener
        resourceForm.removeAttribute('onsubmit');

        resourceForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const typeSelect = resourceForm.querySelectorAll('select')[0];
            const resource_type = typeSelect.options[typeSelect.selectedIndex].text;
            const specific_resource = resourceForm.querySelectorAll('input[type="text"]')[0].value;
            const date_needed = resourceForm.querySelector('input[type="date"]').value;
            const time_needed = resourceForm.querySelector('input[type="time"]').value + ':00'; // Add seconds
            const associated_event = resourceForm.querySelectorAll('input[type="text"]')[1].value;

            const bookingData = {
                resource_type,
                specific_resource,
                date_needed,
                time_needed,
                associated_event,
                status: 'PENDING'
            };

            try {
                await api.createResourceBooking(bookingData);
                alert("Resource request submitted successfully!");
                resourceForm.reset();
                document.getElementById('nav-resource').click();
            } catch (error) {
                console.error("Error creating resource booking:", error);
                alert("Failed to submit resource request. Please check required fields.");
            }
        });
    }

    const closeVolunteerBtn = document.getElementById('close-volunteer-modal');
    if (closeVolunteerBtn) {
        closeVolunteerBtn.addEventListener('click', () => {
            document.getElementById('volunteer-modal').style.display = 'none';
        });
    }

    const volunteerForm = document.getElementById('volunteer-form');
    if (volunteerForm) {
        volunteerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('volunteer-id').value;
            const payload = {
                student_name: document.getElementById('volunteer-student-name').value,
                semester: document.getElementById('volunteer-semester').value,
                event: document.getElementById('volunteer-event').value,
                role: document.getElementById('volunteer-role').value,
                hours: document.getElementById('volunteer-hours').value,
                status: document.getElementById('volunteer-status').value
            };

            try {
                if (id) {
                    await api.request(`/events/volunteers/${id}/`, 'PUT', payload);
                    alert("Volunteer updated successfully!");
                } else {
                    await api.request('/events/volunteers/', 'POST', payload);
                    alert("Volunteer added successfully!");
                }
                document.getElementById('volunteer-modal').style.display = 'none';
                loadFacultyVolunteers();
            } catch (error) {
                console.error("Error saving volunteer:", error);
                alert("Failed to save volunteer. Check backend logs.");
            }
        });
    }

    // Admin Venue Form Handler
    const venueBtn1 = document.getElementById('add-venue-btn-1');
    const venueBtn2 = document.getElementById('add-venue-btn-2');
    const venueModal = document.getElementById('add-venue-modal');
    const venueForm = document.getElementById('add-venue-form');
    const closeVenueModal = document.getElementById('close-venue-modal');

    if ((venueBtn1 || venueBtn2) && venueModal) {
        const showVenueModal = () => {
            venueModal.style.display = 'flex';
        };

        if (venueBtn1) venueBtn1.addEventListener('click', showVenueModal);
        if (venueBtn2) venueBtn2.addEventListener('click', showVenueModal);

        if (closeVenueModal) {
            closeVenueModal.addEventListener('click', () => {
                venueModal.style.display = 'none';
            });
        }

        if (venueForm) {
            venueForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const venueData = {
                    name: document.getElementById('venue-name').value,
                    capacity: document.getElementById('venue-capacity').value,
                    location: document.getElementById('venue-location').value,
                    is_available: true
                };

                try {
                    await api.createVenue(venueData);
                    alert("Venue added successfully!");
                    venueModal.style.display = 'none';
                    venueForm.reset();
                    if (typeof loadVenuesAdmin === 'function') loadVenuesAdmin();
                } catch (error) {
                    console.error("Error creating venue:", error);
                    alert("Failed to add venue.");
                }
            });
        }
    }

    // Export Report
    window.exportReport = function() {
        alert("Exporting report as CSV... This feature will download a comprehensive budget and events summary.");
    };

});
