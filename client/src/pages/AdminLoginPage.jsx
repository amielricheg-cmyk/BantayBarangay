import React, { useState } from 'react';
import { Lock, ArrowLeft, KeyRound, UserPlus } from 'lucide-react';
import { apiService } from '../services/api';

const DEFAULT_OFFICIALS = [
    'Hon. Juan Dela Cruz (Punong Barangay)',
    'Hon. Elena Reyes (Kagawad - Peace & Disaster)',
    'Hon. Pedro Penduko (Kagawad - Infrastructure)',
    'Hon. Maria Santos (Kagawad - Health)',
    'Hon. Carlos Lakandula (SK Chairperson)'
];

const CUSTOM_OFFICIALS_KEY = 'bb_custom_officials';

function loadOfficialsList() {
    try {
        const saved = JSON.parse(localStorage.getItem(CUSTOM_OFFICIALS_KEY) || '[]');
        return Array.from(new Set([...DEFAULT_OFFICIALS, ...saved]));
    } catch {
        return DEFAULT_OFFICIALS;
    }
}

export default function AdminLoginPage({ onLoginSuccess, onBack }) {
    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [officialsList, setOfficialsList] = useState(loadOfficialsList);
    const [selectedOfficial, setSelectedOfficial] = useState(() => loadOfficialsList()[0]);
    const [password, setPassword] = useState('');

    // Register new official fields
    const [fullName, setFullName] = useState('');
    const [roleTitle, setRoleTitle] = useState('Barangay Secretary');
    const [authCode, setAuthCode] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setNotice('');
        setLoading(true);
        try {
            const res = await apiService.loginAdmin(selectedOfficial, password);
            localStorage.setItem('bb_admin_token', res.token);
            localStorage.setItem('bb_admin_user', JSON.stringify(res.admin));
            onLoginSuccess(res.admin);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setNotice('');

        const cleanCode = authCode.trim().toUpperCase();
        if (cleanCode !== 'MAUNLAD-2026' && authCode.trim() !== 'admin123') {
            setError('Invalid Council Authorization Code. Use MAUNLAD-2026 for authorized registration.');
            return;
        }

        setLoading(true);
        try {
            const res = await apiService.registerOfficial({
                full_name: fullName.trim(),
                role_title: roleTitle.trim(),
                password: newPassword,
                created_by: 'Council Authorization Desk'
            });

            const createdLabel = res?.official?.name || `${fullName.trim()} (${roleTitle.trim()})`;
            const updatedList = Array.from(new Set([...officialsList, createdLabel]));
            setOfficialsList(updatedList);
            localStorage.setItem(
                CUSTOM_OFFICIALS_KEY,
                JSON.stringify(updatedList.filter((item) => !DEFAULT_OFFICIALS.includes(item)))
            );

            setSelectedOfficial(createdLabel);
            setFullName('');
            setAuthCode('');
            setNewPassword('');
            setMode('login');
            setNotice(`Registered "${createdLabel}". You can now log in above.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-xl border border-slate-200">
                <button
                    type="button"
                    onClick={onBack}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 mb-6"
                >
                    <ArrowLeft size={14} /> Back to Portal
                </button>

                <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-2xl bg-slate-900 text-emerald-300 border border-slate-800 flex items-center justify-center shadow-sm">
                        {mode === 'login' ? (
                            <KeyRound size={20} strokeWidth={1.8} />
                        ) : (
                            <UserPlus size={20} strokeWidth={1.8} />
                        )}
                    </div>
                    <div>
                        <h2 className="text-xl font-extrabold text-slate-900">
                            {mode === 'login' ? 'Official Admin Login' : 'Register Official Account'}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {mode === 'login'
                                ? 'Protected by JWT Encryption & Audit Logging'
                                : 'Authorized Council Onboarding • Logged in Audit Trail'}
                        </p>
                    </div>
                </div>

                {/* Mode Switcher */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 mb-5 text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => {
                            setMode('login');
                            setError('');
                        }}
                        className={`py-2 rounded-lg transition ${
                            mode === 'login' ? 'bg-[#0B1736] text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Official Login
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode('register');
                            setError('');
                            setNotice('');
                        }}
                        className={`py-2 rounded-lg transition ${
                            mode === 'register' ? 'bg-[#0B1736] text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Create Official Account
                    </button>
                </div>

                {notice && (
                    <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
                        {notice}
                    </div>
                )}

                {error && (
                    <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        {error}
                    </div>
                )}

                {mode === 'login' ? (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Barangay Official Account
                            </label>
                            <select
                                name="username"
                                autoComplete="username"
                                value={selectedOfficial}
                                onChange={(e) => setSelectedOfficial(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-medium outline-none focus:border-blue-600 bg-white"
                            >
                                {officialsList.map((off) => (
                                    <option key={off} value={off}>
                                        {off}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Security Passcode / Password
                            </label>
                            <div className="relative">
                                <KeyRound
                                    size={16}
                                    strokeWidth={1.8}
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    required
                                    type="password"
                                    name="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter password (e.g. admin123)"
                                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm outline-none focus:border-blue-600"
                                />
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
                        >
                            <Lock size={16} strokeWidth={1.8} />
                            {loading ? 'Verifying Credentials...' : 'Authenticate & Enter Dashboard'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Official Full Name *
                            </label>
                            <input
                                required
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="e.g. Hon. Rosa Mendoza"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Position / Committee *
                            </label>
                            <input
                                required
                                type="text"
                                value={roleTitle}
                                onChange={(e) => setRoleTitle(e.target.value)}
                                placeholder="e.g. Barangay Secretary / Kagawad - Finance"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Account Password (min. 6 chars) *
                            </label>
                            <input
                                required
                                type="password"
                                minLength={6}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Create password"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Council Authorization Code *
                            </label>
                            <input
                                required
                                type="text"
                                value={authCode}
                                onChange={(e) => setAuthCode(e.target.value)}
                                placeholder="Enter MAUNLAD-2026"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                            />
                        </div>

                        <button
                            disabled={loading}
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
                        >
                            <UserPlus size={16} strokeWidth={1.8} />
                            {loading ? 'Registering Official...' : 'Register Official Account'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
