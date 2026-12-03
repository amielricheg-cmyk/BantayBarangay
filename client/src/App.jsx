import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiService } from './services/api';
import { loadDirectoryOfficials } from './utils/officialsStore';
import Navbar from './components/Navbar';
import LegalModal from './components/LegalModal';
import DocumentRequestModal from './components/DocumentRequestModal';
import BarangayChatbot from './components/BarangayChatbot';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AdminLoginPage from './pages/AdminLoginPage';
import HotlinesPage from './pages/HotlinesPage';
import OfficialsPage from './pages/OfficialsPage';
import BarangayInfoPage from './pages/BarangayInfoPage';

const DEFAULT_SUMMARY = {
    total_allocated: 0,
    total_spent: 0,
    completed_projects: 0,
    ongoing_projects: 0
};

const readCache = (key, fallback) => {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
};

export default function App() {
    const [view, setView] = useState('landing');
    const [legalType, setLegalType] = useState(null);
    const [docModalOpen, setDocModalOpen] = useState(false);

    const retryTimerRef = useRef(null);

    const [docRequests, setDocRequests] = useState(() =>
        readCache('bb_doc_requests', [])
    );

    const [adminUser, setAdminUser] = useState(() =>
        readCache('bb_admin_user', null)
    );

    const [projects, setProjects] = useState(() =>
        readCache('bb_cache_projects', [])
    );
    const [summary, setSummary] = useState(() =>
        readCache('bb_cache_summary', DEFAULT_SUMMARY)
    );
    const [sectorBreakdown, setSectorBreakdown] = useState(() =>
        readCache('bb_cache_sectors', [])
    );
    const [comments, setComments] = useState(() =>
        readCache('bb_cache_comments', [])
    );
    const [officials, setOfficials] = useState(loadDirectoryOfficials);
    const [authLogs, setAuthLogs] = useState([]);
    const [systemLogs, setSystemLogs] = useState([]);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    useEffect(() => {
        localStorage.setItem('bb_doc_requests', JSON.stringify(docRequests));
    }, [docRequests]);

    useEffect(() => {
        setOfficials(loadDirectoryOfficials());
    }, [view, adminUser]);

    const loadAllData = useCallback(async () => {
        if (retryTimerRef.current) {
            clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
        }

        try {
            const [projData, commentData, docReqData, authLogData, sysLogData] = await Promise.all([
                apiService.getProjects(search, statusFilter),
                apiService.getComments(),
                apiService.getDocRequests(),
                apiService.getAuthLogs(),
                apiService.getSystemLogs()
            ]);

            const nextProjects = projData.projects || [];
            const nextSummary = projData.summary || DEFAULT_SUMMARY;
            const nextSectors = projData.sectorBreakdown || [];
            const nextComments = commentData.comments || [];
            const nextRequests = docReqData.requests || [];

            setProjects(nextProjects);
            setSummary(nextSummary);
            setSectorBreakdown(nextSectors);
            setComments(nextComments);
            setDocRequests(nextRequests);
            setAuthLogs(authLogData.logs || []);
            setSystemLogs(sysLogData.logs || []);

            if (!search && !statusFilter) {
                localStorage.setItem('bb_cache_projects', JSON.stringify(nextProjects));
                localStorage.setItem('bb_cache_summary', JSON.stringify(nextSummary));
                localStorage.setItem('bb_cache_sectors', JSON.stringify(nextSectors));
                localStorage.setItem('bb_cache_comments', JSON.stringify(nextComments));
                localStorage.setItem('bb_doc_requests', JSON.stringify(nextRequests));
            }
        } catch (err) {
            console.warn('Backend waking up silently, retrying in 5s...', err);
            retryTimerRef.current = setTimeout(() => {
                loadAllData();
            }, 5000);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        loadAllData();
        const intervalId = setInterval(() => {
            loadAllData();
        }, 8000);

        return () => {
            clearInterval(intervalId);
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        };
    }, [loadAllData]);

    const handleLogout = async () => {
        if (adminUser?.name) {
            await apiService.logoutAdmin(adminUser.name);
        }
        localStorage.removeItem('bb_admin_token');
        localStorage.removeItem('bb_admin_user');
        setAdminUser(null);
        await loadAllData();
        setView('landing');
    };

    const handleCreateProject = async (formData) => {
        try {
            await apiService.createProject({ ...formData, username: adminUser?.name });
            await loadAllData();
            alert('Bagong proyekto ay matagumpay na naidagdag!');
        } catch (err) {
            console.error('Failed to create project:', err);
            alert(err?.message || 'Hindi naidagdag ang bagong proyekto. I-check ang server.');
            throw err;
        }
    };

    const handleUpdateProject = async (id, formData) => {
        try {
            await apiService.updateProject(id, { ...formData, username: adminUser?.name });
            await loadAllData();
            alert('Project updated successfully!');
        } catch (err) {
            console.error('Failed to update project:', err);
            alert(err?.message || 'Hindi na-save ang project update. I-check ang backend server o login session.');
            throw err;
        }
    };

    const handleSubmitComment = async (residentName, message) => {
        await apiService.submitComment(residentName, message);
        await loadAllData();
    };

    const handleDeleteComment = async (id) => {
        if (!window.confirm('Burahin ang komentong ito? (Para lamang sa spam o walang kabuluhang mensahe)')) return;
        await apiService.deleteComment(id);
        await loadAllData();
    };

    const handleSubmitDocRequest = async (newReq) => {
        try {
            await apiService.submitDocRequest(newReq);
            await loadAllData();
        } catch (err) {
            console.error('Failed to sync document request:', err);
            alert(err?.message || 'Hindi na-save ang document request sa database. Subukan muli.');
        }
    };

    const handleMarkDocReady = async (id) => {
        try {
            await apiService.updateDocRequestStatus(id, 'Ready for Pickup');
            await loadAllData();
        } catch (err) {
            console.error('Failed to mark request ready:', err);
            alert(err?.message || 'Hindi na-update ang status.');
        }
    };

    const handleMarkDocPickedUp = async (id) => {
        try {
            await apiService.updateDocRequestStatus(id, 'Picked Up');
            await loadAllData();
        } catch (err) {
            console.error('Failed to mark request picked up:', err);
            alert(err?.message || 'Hindi na-update ang status.');
        }
    };

    const pendingDocCount = docRequests.filter(
        (r) => r.status !== 'Picked Up' && r.status !== 'Done'
    ).length;

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-slate-100 text-slate-900 font-sans pb-16 sm:pb-0">
            <Navbar
                view={view}
                setView={setView}
                adminUser={adminUser}
                onLogout={handleLogout}
                onOpenDocRequests={() => setDocModalOpen(true)}
            />

            {view === 'landing' && (
                <LandingPage
                    summary={summary}
                    projects={projects}
                    onEnterResident={() => setView('dashboard')}
                    onEnterLogin={() => setView(adminUser ? 'dashboard' : 'login')}
                    onOpenLegal={(type) => setLegalType(type)}
                    onOpenDocRequests={() => setDocModalOpen(true)}
                    onEnterHotlines={() => setView('hotlines')}
                />
            )}

            {view === 'login' && (
                <AdminLoginPage
                    onLoginSuccess={(admin) => {
                        setAdminUser(admin);
                        setOfficials(loadDirectoryOfficials());
                        loadAllData();
                        setView('dashboard');
                    }}
                    onBack={() => setView('landing')}
                />
            )}

            {view === 'dashboard' && (
                <DashboardPage
                    projects={projects}
                    summary={summary}
                    sectorBreakdown={sectorBreakdown}
                    comments={comments}
                    authLogs={authLogs}
                    systemLogs={systemLogs}
                    adminUser={adminUser}
                    search={search}
                    setSearch={setSearch}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    onCreateProject={handleCreateProject}
                    onUpdateProject={handleUpdateProject}
                    onSubmitComment={handleSubmitComment}
                    onDeleteComment={handleDeleteComment}
                    onOpenDocRequests={() => setDocModalOpen(true)}
                    docRequestCount={pendingDocCount}
                />
            )}

            {view === 'hotlines' && <HotlinesPage onBack={() => setView('dashboard')} />}
            {view === 'officials' && (
                <OfficialsPage
                    onBack={() => setView('dashboard')}
                    isAdmin={Boolean(adminUser)}
                />
            )}
            {view === 'about' && (
                <BarangayInfoPage
                    onBack={() => setView('landing')}
                    onOpenLedger={() => setView('dashboard')}
                    onOpenOfficials={() => setView('officials')}
                />
            )}

            <DocumentRequestModal
                isOpen={docModalOpen}
                onClose={() => setDocModalOpen(false)}
                isAdmin={Boolean(adminUser)}
                requests={docRequests}
                onSubmitRequest={handleSubmitDocRequest}
                onMarkReady={handleMarkDocReady}
                onMarkPickedUp={handleMarkDocPickedUp}
            />

            <BarangayChatbot
                summary={summary}
                projects={projects}
                sectorBreakdown={sectorBreakdown}
                comments={comments}
                docRequests={docRequests}
                officials={officials.map((o) => ({
                    name: o.name,
                    position: o.position,
                    focus: o.committee
                }))}
            />

            <LegalModal type={legalType} onClose={() => setLegalType(null)} />
        </div>
    );
}
