import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { ExecutionList } from './pages/ExecutionList';
import { ExecutionDetail } from './pages/ExecutionDetail';
import { Activity } from 'lucide-react';

function App() {
    return (
        <Router>
            <div className="relative min-h-screen flex flex-col overflow-hidden">
                <div className="pointer-events-none absolute inset-0">
                    <div className="soft-grid absolute inset-0 opacity-35" />
                    <div className="absolute -top-36 -left-24 h-80 w-80 rounded-full bg-[color:var(--accent)]/20 blur-3xl" />
                    <div className="absolute top-20 right-[-120px] h-[420px] w-[420px] rounded-full bg-[color:var(--accent-warm)]/20 blur-3xl" />
                </div>

                <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur">
                    <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
                        <Link to="/" className="flex items-center gap-3">
                            <div className="rounded-2xl bg-[color:var(--accent)]/15 p-2 text-[color:var(--accent-strong)]">
                                <Activity size={22} />
                            </div>
                            <div>
                                <div className="text-xl font-semibold tracking-tight">X-Ray</div>
                                <div className="text-xs text-[color:var(--muted)]">Decision Debugger Dashboard</div>
                            </div>
                        </Link>
                        <div className="hidden sm:flex items-center gap-3 text-xs text-[color:var(--muted)]">
                            <span className="rounded-full border border-[color:var(--stroke)] px-3 py-1">Pipeline Traces</span>
                            <span className="rounded-full border border-[color:var(--stroke)] px-3 py-1">SDK + Demo</span>
                        </div>
                    </div>
                </header>

                <main className="relative z-10 mx-auto flex-1 w-full max-w-6xl px-6 pb-12 pt-10">
                    <Routes>
                        <Route path="/" element={<ExecutionList />} />
                        <Route path="/executions/:id" element={<ExecutionDetail />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

export default App;
