import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchExecutions } from '../api';
import { XRayExecutionSummary } from '../types';
import { Clock, CheckCircle, XCircle, RefreshCcw, Sparkles } from 'lucide-react';

export function ExecutionList() {
    const [executions, setExecutions] = useState<XRayExecutionSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    const loadExecutions = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        setError(null);
        try {
            const data = await fetchExecutions();
            setExecutions(data);
        } catch (err) {
            console.error(err);
            setError('Unable to load executions. Check that the backend is running.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadExecutions();
    }, [loadExecutions]);

    const stats = useMemo(() => {
        const total = executions.length;
        const successCount = executions.filter(e => e.status === 'SUCCESS').length;
        const failureCount = executions.filter(e => e.status === 'FAILURE').length;
        const durations = executions
            .filter(e => e.endTime)
            .map(e => (e.endTime ?? 0) - e.startTime);
        const avgDuration = durations.length
            ? durations.reduce((sum, value) => sum + value, 0) / durations.length
            : 0;
        const latestRun = executions[0]?.startTime;
        const successRate = total ? Math.round((successCount / total) * 100) : 0;

        return {
            total,
            successCount,
            failureCount,
            avgDuration,
            latestRun,
            successRate,
        };
    }, [executions]);

    const renderBody = () => {
        if (loading) {
            return (
                <div className="panel px-6 py-12 text-center text-sm text-[color:var(--muted)]">
                    Loading traces...
                </div>
            );
        }

        if (error) {
            return (
                <div className="panel px-6 py-10 text-center">
                    <div className="text-sm text-red-600 font-semibold mb-2">Could not load executions</div>
                    <div className="text-sm text-[color:var(--muted)] mb-4">{error}</div>
                    <button
                        onClick={() => loadExecutions(true)}
                        className="inline-flex items-center gap-2 rounded-full border border-[color:var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide"
                    >
                        <RefreshCcw size={14} /> Retry
                    </button>
                </div>
            );
        }

        if (executions.length === 0) {
            return (
                <div className="panel px-6 py-12 text-center">
                    <div className="text-lg font-semibold text-[color:var(--ink)] mb-2">No executions yet</div>
                    <div className="text-sm text-[color:var(--muted)]">
                        Run the demo pipeline to see a full decision trace appear here.
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-3">
                {executions.map((execution) => (
                    <Link
                        key={execution.id}
                        to={`/executions/${execution.id}`}
                        className="panel block px-5 py-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_60px_rgba(15,23,42,0.16)]"
                    >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex items-start gap-4">
                                <StatusIcon status={execution.status} />
                                <div>
                                    <div className="text-lg font-semibold text-[color:var(--ink)]">{execution.name}</div>
                                    <div className="text-xs text-[color:var(--muted)] font-mono mt-1">
                                        {execution.id}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-[color:var(--muted)]">
                                <div className="flex items-center gap-1">
                                    <Clock size={14} />
                                    {formatDateTime(execution.startTime)}
                                </div>
                                <div className="rounded-full border border-[color:var(--stroke)] px-3 py-1">
                                    {execution.stepCount ?? 0} steps
                                </div>
                                <div className="rounded-full border border-[color:var(--stroke)] px-3 py-1">
                                    {execution.endTime ? formatDuration(execution.endTime - execution.startTime) : 'ongoing'}
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-8">
            <section className="panel-strong px-6 py-8">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <div className="eyebrow mb-3">Decision Debugger</div>
                        <h1 className="text-3xl sm:text-4xl font-semibold text-[color:var(--ink)] mb-2">
                            Execution Library, Explained
                        </h1>
                        <p className="text-sm text-[color:var(--muted)] max-w-xl">
                            Inspect every decision step, understand why candidates were kept or rejected, and
                            replay the full reasoning trail from input to selection.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => loadExecutions(true)}
                            className="inline-flex items-center gap-2 rounded-full border border-[color:var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[color:var(--ink)] shadow-sm"
                        >
                            <RefreshCcw size={14} className={refreshing ? 'animate-spin' : ''} />
                            {refreshing ? 'Refreshing' : 'Refresh'}
                        </button>
                        <div className="inline-flex items-center gap-2 rounded-full bg-[color:var(--accent)]/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent-strong)]">
                            <Sparkles size={14} /> Live Trace
                        </div>
                    </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat label="Executions" value={stats.total.toString()} />
                    <Stat label="Success rate" value={`${stats.successRate}%`} />
                    <Stat label="Avg duration" value={stats.avgDuration ? formatDuration(stats.avgDuration) : '--'} />
                    <Stat label="Last run" value={stats.latestRun ? formatDateTime(stats.latestRun) : '--'} />
                </div>
            </section>

            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-[color:var(--ink)]">Recent executions</h2>
                        <p className="text-xs text-[color:var(--muted)] mt-1">
                            Click an execution to view candidate evaluations, filters, and reasoning.
                        </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-2 text-xs text-[color:var(--muted)]">
                        <span className="tag tag-success">Success {stats.successCount}</span>
                        <span className="tag tag-failure">Failure {stats.failureCount}</span>
                    </div>
                </div>
                {renderBody()}
            </section>
        </div>
    );
}

function StatusIcon({ status }: { status: string }) {
    if (status === 'SUCCESS') return <CheckCircle className="text-emerald-500" size={20} />;
    if (status === 'FAILURE') return <XCircle className="text-rose-500" size={20} />;
    return <div className="w-5 h-5 rounded-full border-2 border-[color:var(--stroke)] border-t-[color:var(--accent)] animate-spin" />;
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="metric-card">
            <div className="text-xs text-[color:var(--muted)] uppercase tracking-wider">{label}</div>
            <div className="mt-2 text-xl font-semibold text-[color:var(--ink)]">{value}</div>
        </div>
    );
}

function formatDuration(ms: number) {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    const seconds = ms / 1000;
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.round(seconds % 60);
    return `${minutes}m ${remainder}s`;
}

function formatDateTime(timestamp: number) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(timestamp));
}
