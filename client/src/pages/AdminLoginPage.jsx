import React, { useState } from 'react';
import { Lock, ArrowLeft, KeyRound, UserPlus, Camera } from 'lucide-react';
import { apiService, compressImage } from '../services/api';
import {
    loadDirectoryOfficials,
    upsertDirectoryOfficial
} from '../utils/officialsStore';

function buildLoginOptions() {
    return loadDirectoryOfficials().map((o) =>
        o.committee ? `${o.name} (${o.position} - ${o.committee})` : `${o.name} (${o.position})`
    );
}

export default function AdminLoginPage({ onLoginSuccess, onBack }) {
    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [officialsList, setOfficialsList] = useState(buildLoginOptions);
    const [selectedOfficial, setSelectedOfficial] = useState(() => buildLoginOptions()[0]);
    const [password, setPassword] = useState('');

    // Register new official fields
    const [fullName, setFullName] = useState('');
    const [position, setPosition] = useState('Barangay Secretary');
    const [committee, setCommittee] = useState('');
    const [birthday, setBirthday] = useState('');
    const [contact, setContact] = useState('');
    const [email, setEmail] = useState('');
    const [photo, setPhoto] = useState('');
    const [authCode, setAuthCode] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(false);

    const handlePhotoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImage(file, 500, 0.8);
            setPhoto(compressed);
        } catch {
            setError('Hindi ma-process ang napiling larawan.');
        }
    };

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
            const roleLabel = committee.trim()
                ? `${position.trim()} - ${committee.trim()}`
                : position.trim();

            const res = await apiService.registerOfficial({
                full_name: fullName.trim(),
                role_title: roleLabel,
                position: position.trim(),
                committee: committee.trim(),
                birthday: birthday.trim(),
                contact: contact.trim(),
                email: email.trim(),
                photo,
                password: newPassword,
                created_by: 'Council Authorization Desk'
            });

            // Auto-add & sort in Barangay Maunlad Council Directory
            upsertDirectoryOfficial({
                id: res?.official?.id || `off-${Date.now()}`,
                name: fullName.trim(),
                position: position.trim(),
                committee: committee.trim(),
                birthday: birthday.trim(),
                contact: contact.trim(),
                email: email.trim(),
                photo
            });

            const updatedLoginOptions = buildLoginOptions();
            setOfficialsList(updatedLoginOptions);

            const createdLabel = res?.official?.name || `${fullName.trim()} (${roleLabel})`;
            setSelectedOfficial(createdLabel);
            setFullName('');
            setCommittee('');
            setBirthday('');
            setContact('');
            setEmail('');
            setPhoto('');
            setAuthCode('');
            setNewPassword('');
            setMode('login');
            setNotice(`Registered "${createdLabel}" and automatically added to the Council Directory.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-slate-100 flex items-center justify-center p-4 py-8">
            <div className="bg-white rounded-2xl max-w-lg w-full p-7 sm:p-8 shadow-lg border border-slate-200 border-t-[3px] border-t-[#0B1736]">
                <button
                    type="button"
                    onClick={onBack}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 mb-5"
                >
                    <ArrowLeft size={14} /> Back to Portal
                </button>

                <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-xl bg-[#0B1736] text-emerald-300 flex items-center justify-center shrink-0">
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
                                : 'Automatically updates the Barangay Maunlad Council Directory'}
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
                    <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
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
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-medium outline-none focus:border-[#0B1736] bg-white"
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
                                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-[#0B1736] hover:bg-blue-950 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
                        >
                            <Lock size={16} strokeWidth={1.8} />
                            {loading ? 'Verifying Credentials...' : 'Authenticate & Enter Dashboard'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                        {/* Profile Photo Upload */}
                        <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                            <img
                                src={photo || '/logo.png'}
                                alt="Official Preview"
                                className="w-14 h-14 rounded-full object-cover border-2 border-[#0B1736]/20 bg-white shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-slate-800">
                                    Official Portrait Photo
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    Displayed in Council Directory (editable anytime)
                                </p>
                                <label className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer transition">
                                    <Camera size={13} />
                                    {photo ? 'Change Photo' : 'Upload Photo'}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoUpload}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Official Full Name *
                            </label>
                            <input
                                required
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="e.g. Hon. Rosa Mendoza or Risa Robredo"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1736]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Official Position *
                                </label>
                                <select
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-[#0B1736] bg-white"
                                >
                                    <option value="Punong Barangay">Punong Barangay (Captain)</option>
                                    <option value="Barangay Kagawad">Barangay Kagawad</option>
                                    <option value="SK Chairperson">SK Chairperson</option>
                                    <option value="Barangay Secretary">Barangay Secretary</option>
                                    <option value="Barangay Treasurer">Barangay Treasurer</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Committee / Assignment
                                </label>
                                <input
                                    type="text"
                                    value={committee}
                                    onChange={(e) => setCommittee(e.target.value)}
                                    placeholder="e.g. Records & Secretariat"
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Birthday *
                                </label>
                                <input
                                    required
                                    type="date"
                                    value={birthday}
                                    onChange={(e) => setBirthday(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Contact Number *
                                </label>
                                <input
                                    required
                                    type="tel"
                                    value={contact}
                                    onChange={(e) => setContact(e.target.value)}
                                    placeholder="e.g. 0917-123-4567"
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Official Gmail Address *
                            </label>
                            <input
                                required
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="e.g. secretary.maunlad@gmail.com"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1736]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Password (min. 6 chars) *
                                </label>
                                <input
                                    required
                                    type="password"
                                    minLength={6}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Create password"
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Council Auth Code *
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={authCode}
                                    onChange={(e) => setAuthCode(e.target.value)}
                                    placeholder="MAUNLAD-2026"
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1736]"
                                />
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-[#0B1736] hover:bg-blue-950 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
                        >
                            <UserPlus size={16} strokeWidth={1.8} />
                            {loading ? 'Registering Official...' : 'Register Official & Sync Directory'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
