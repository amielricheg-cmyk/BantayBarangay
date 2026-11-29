import React, { useState, useRef, useEffect } from 'react';
import {
    ShieldCheck, PhoneCall, Users, Lock, LogOut,
    Home, ChevronDown, FileCheck2, Landmark, Clock, BookOpen
} from 'lucide-react';

export default function Navbar({
    view,
    setView,
    adminUser,
    onLogout,
    onOpenDocRequests
}) {
    const [imgError, setImgError] = useState(false);
    const [infoOpen, setInfoOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setInfoOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    const todayLabel = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });

    const navigateAndClose = (targetView) => {
        setView(targetView);
        setInfoOpen(false);
    };

    const navBtnClass = (isActive) =>
        `px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
            isActive
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`;

    return (
        <header className="sticky top-0 z-40 bg-[#0B1736] border-b border-slate-800/90 text-white shadow-md">
            {/* Top Civic Utility Strip */}
            <div className="bg-[#071026] border-b border-white/10 text-[11px] text-slate-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{todayLabel} • Barangay Maunlad Civic Portal</span>
                    <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                        <Clock size={11} className="text-emerald-400" /> Hall Hours: Mon–Fri, 8:00 AM – 5:00 PM
                    </span>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                {/* Brand / Seal */}
                <div
                    onClick={() => navigateAndClose('landing')}
                    className="flex items-center gap-3 cursor-pointer group"
                >
                    {!imgError ? (
                        <img
                            src="/logo.png"
                            alt="Barangay Maunlad Seal"
                            onError={() => setImgError(true)}
                            className="w-10 h-10 rounded-full object-cover border border-white/30 shadow-xs group-hover:scale-105 transition bg-white"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center shadow-xs group-hover:scale-105 transition">
                            <ShieldCheck size={20} className="text-white" />
                        </div>
                    )}
                    <div>
                        <h1 className="font-bold text-base sm:text-lg tracking-tight leading-none text-white">
                            Barangay Maunlad
                        </h1>
                        <p className="text-xs text-slate-300 font-medium mt-0.5">
                            Bantay-Barangay Transparency Portal
                        </p>
                    </div>
                </div>

                {/* Unified Navigation */}
                <nav className="flex items-center gap-1.5 sm:gap-2">
                    {adminUser && (
                        <div className="hidden lg:flex flex-col items-end mr-3 pr-3 border-r border-white/15 text-right">
                            <span className="text-xs font-bold text-white">
                                {adminUser.name}
                            </span>
                            <span className="text-[11px] text-emerald-400">
                                Active Council Session
                            </span>
                        </div>
                    )}

                    {/* Civic Info Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setInfoOpen((prev) => !prev)}
                            className={navBtnClass(infoOpen || view === 'about')}
                        >
                            <Landmark size={14} />
                            <span className="hidden sm:inline">Barangay Info</span>
                            <ChevronDown
                                size={13}
                                className={`transition-transform ${infoOpen ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {infoOpen && (
                            <div className="absolute right-0 mt-2 w-76 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-2 z-50 space-y-1">
                                <button
                                    type="button"
                                    onClick={() => navigateAndClose('about')}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition flex items-start gap-2.5"
                                >
                                    <BookOpen size={15} className="text-blue-700 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-extrabold text-slate-900">
                                            History &amp; Profile of Barangay Maunlad
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            Origin, Vision &amp; Mission, demographics &amp; milestones
                                        </div>
                                    </div>
                                </button>

                                {typeof onOpenDocRequests === 'function' && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setInfoOpen(false);
                                            onOpenDocRequests();
                                        }}
                                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition flex items-start gap-2.5"
                                    >
                                        <FileCheck2 size={15} className="text-blue-700 shrink-0 mt-0.5" />
                                        <div>
                                            <div className="text-xs font-extrabold text-slate-900">
                                                Document Pickup Scheduler
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                                Indigency, Cedula, Residency &amp; Clearance
                                            </div>
                                        </div>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => navigateAndClose('hotlines')}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition flex items-start gap-2.5"
                                >
                                    <PhoneCall size={15} className="text-blue-700 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-extrabold text-slate-900">
                                            Emergency Hotlines
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            Quick response contacts &amp; barangay desk
                                        </div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigateAndClose('officials')}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition flex items-start gap-2.5"
                                >
                                    <Users size={15} className="text-blue-700 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-extrabold text-slate-900">
                                            Barangay Officials
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            Punong Barangay, Kagawads &amp; sector leads
                                        </div>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => navigateAndClose('dashboard')}
                        className={navBtnClass(view === 'dashboard')}
                    >
                        <Home size={14} /> <span className="hidden sm:inline">Portal</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigateAndClose('hotlines')}
                        className={navBtnClass(view === 'hotlines')}
                    >
                        <PhoneCall size={14} /> <span className="hidden sm:inline">Hotlines</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigateAndClose('officials')}
                        className={navBtnClass(view === 'officials')}
                    >
                        <Users size={14} /> <span className="hidden sm:inline">Officials</span>
                    </button>

                    <div className="h-5 w-px bg-white/15 mx-1 hidden sm:block" />

                    {adminUser ? (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center gap-1.5 transition"
                        >
                            <LogOut size={13} /> Logout
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigateAndClose('login')}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 shadow-xs transition"
                        >
                            <Lock size={13} /> Official Login
                        </button>
                    )}
                </nav>
            </div>
        </header>
    );
}
