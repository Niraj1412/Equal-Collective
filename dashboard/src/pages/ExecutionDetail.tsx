import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchExecution } from '../api';
import { CandidateEvaluation, XRayExecution, XRayStep } from '../types';
import {
    ArrowLeft,
    Check,
    ChevronDown,
    ChevronRight,
    Clock,
    Filter,
    Info,
    ListChecks,
    X,
} from 'lucide-react';
import clsx from 'clsx';

export function ExecutionDetail() {
    const { id } = useParams<{ id: string }>();
    const [execution, setExecution] = useState<XRayExecution | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            if (!id) return;
            setLoading(true);
            setError(null);
            try {
                const data = await fetchExecution(id);
                setExecution(data);
            } catch (err) {
                console.error(err);
                setError('Unable to load this execution. Check that the backend is running.');
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [id]);

    if (loading) {
        return (
            <div className="panel px-6 py-12 text-center text-sm text-[color:var(--muted)]">
                Loading execution details...
            </div>
        );
    }

    if (error || !execution) {
        return (
            <div className="panel px-6 py-12 text-center">
                <div className="text-sm font-semibold text-red-600 mb-2">Could not load execution</div>
                <div className="text-sm text-[color:var(--muted)] mb-4">{error ?? 'Execution not found.'}</div>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 rounded-full border border-[color:var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide"
                >
                    <ArrowLeft size={14} /> Back to list
                </Link>
            </div>
        );
    }

    return (
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
            <aside className="space-y-6 lg:sticky lg:top-28">
                <div className="panel px-5 py-6">
                    <div className="eyebrow mb-3">Execution</div>
                    <h2 className="text-2xl font-semibold text-[color:var(--ink)]">{execution.name}</h2>
                    <div className="text-xs text-[color:var(--muted)] font-mono mt-2">{execution.id}</div>

                    <div className="mt-5 space-y-3 text-xs text-[color:var(--muted)]">
                        <SummaryRow label="Status">
                            <StatusPill status={execution.status} />
                        </SummaryRow>
                        <SummaryRow label="Duration">
                            {execution.endTime ? formatDuration(execution.endTime - execution.startTime) : 'Ongoing'}
                        </SummaryRow>
                        <SummaryRow label="Started">
                            {formatDateTime(execution.startTime)}
                        </SummaryRow>
                        <SummaryRow label="Steps">
                            {execution.steps.length}
                        </SummaryRow>
                    </div>

                    {execution.metadata && (
                        <div className="mt-5">
                            <div className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
                                Metadata
                            </div>
                            <pre className="bg-[color:var(--surface-soft)]/60 border border-[color:var(--stroke)] rounded-xl p-3 text-[11px] max-h-40 overflow-auto">
                                {JSON.stringify(execution.metadata, null, 2)}
                            </pre>
                        </div>
                    )}
                </div>

                <div className="panel px-5 py-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xs uppercase tracking-wider text-[color:var(--muted)]">Timeline</h3>
                        <ListChecks size={16} className="text-[color:var(--accent)]" />
                    </div>
                    <div className="space-y-0 relative border-l-2 border-[color:var(--stroke)] ml-2">
                        {execution.steps.map((step, idx) => (
                            <div key={idx} className="mb-6 relative pl-6">
                                <div
                                    className={clsx(
                                        'absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 bg-white',
                                        step.status === 'SUCCESS' ? 'border-emerald-500' : 'border-[color:var(--stroke)]'
                                    )}
                                />
                                <div className="text-sm font-semibold text-[color:var(--ink)]">{step.name}</div>
                                <div className="text-[11px] text-[color:var(--muted)] flex justify-between mt-1">
                                    <span>{step.status}</span>
                                    {step.endTime && <span>{formatDuration(step.endTime - step.startTime)}</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </aside>

            <section className="space-y-6">
                <div className="panel-strong px-6 py-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="eyebrow mb-2">Trace Summary</div>
                            <h1 className="text-3xl font-semibold text-[color:var(--ink)]">
                                Decision Trail
                            </h1>
                            <p className="text-sm text-[color:var(--muted)] mt-2 max-w-xl">
                                Every step shows inputs, outputs, candidate evaluations, and the reasoning that drove
                                the next decision.
                            </p>
                        </div>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 rounded-full border border-[color:var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide"
                        >
                            <ArrowLeft size={14} /> Back to list
                        </Link>
                    </div>
                </div>

                {execution.steps.length === 0 ? (
                    <div className="panel px-6 py-12 text-center text-sm text-[color:var(--muted)]">
                        No steps recorded yet.
                    </div>
                ) : (
                    execution.steps.map((step, idx) => (
                        <StepDetailCard key={`${step.name}-${idx}`} step={step} index={idx} />
                    ))
                )}
            </section>
        </div>
    );
}

function StepDetailCard({ step, index }: { step: XRayStep; index: number }) {
    const [expanded, setExpanded] = useState(true);
    const candidateStats = useMemo(() => {
        const total = step.candidates?.length ?? 0;
        const passed = step.candidates?.filter(c => c.status === 'PASSED').length ?? 0;
        const dropped = step.candidates?.filter(c => c.status === 'DROPPED').length ?? 0;
        return { total, passed, dropped };
    }, [step.candidates]);

    return (
        <div className="panel overflow-hidden">
            <button
                className="w-full px-6 py-5 bg-white/70 border-b border-white/60 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-left"
                onClick={() => setExpanded(!expanded)}
                type="button"
            >
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'p-2 rounded-xl',
                            step.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                        )}
                    >
                        {step.status === 'SUCCESS' ? <Check size={16} /> : <X size={16} />}
                    </div>
                    <div>
                        <div className="text-xs uppercase tracking-wider text-[color:var(--muted)]">
                            Step {index + 1}
                        </div>
                        <div className="text-xl font-semibold text-[color:var(--ink)]">{step.name}</div>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[color:var(--muted)]">
                    <StatusPill status={step.status} />
                    <span className="rounded-full border border-[color:var(--stroke)] px-3 py-1 flex items-center gap-1">
                        <Clock size={12} /> {step.endTime ? formatDuration(step.endTime - step.startTime) : 'Ongoing'}
                    </span>
                    {candidateStats.total > 0 && (
                        <span className="rounded-full border border-[color:var(--stroke)] px-3 py-1">
                            {candidateStats.passed}/{candidateStats.total} passed
                        </span>
                    )}
                    {step.filters?.length ? (
                        <span className="rounded-full border border-[color:var(--stroke)] px-3 py-1">
                            {step.filters.length} filters
                        </span>
                    ) : null}
                    {expanded ? (
                        <ChevronDown size={18} className="text-[color:var(--muted)]" />
                    ) : (
                        <ChevronRight size={18} className="text-[color:var(--muted)]" />
                    )}
                </div>
            </button>

            {expanded && (
                <div className="p-6 space-y-6">
                    {step.reasoning && (
                        <div className="bg-[color:var(--surface-soft)] border border-[color:var(--stroke)] rounded-2xl p-4">
                            <div className="flex items-start gap-3">
                                <Info className="text-[color:var(--accent)] mt-0.5" size={18} />
                                <div>
                                    <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-1">
                                        Reasoning
                                    </h4>
                                    <p className="text-sm text-[color:var(--ink)]">{step.reasoning}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {step.filters && step.filters.length > 0 && (
                        <div>
                            <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">
                                Filters Applied
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {step.filters.map((filter) => (
                                    <span key={filter.name} className="tag bg-[color:var(--accent)]/10 text-[color:var(--accent-strong)]">
                                        <Filter size={12} /> {filter.name}: {filter.description}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {step.candidates && step.candidates.length > 0 && (
                        <div>
                            <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-3">
                                Candidates Analysis
                            </h4>
                            <CandidateTable candidates={step.candidates} />
                        </div>
                    )}

                    <div className="grid gap-4 lg:grid-cols-2">
                        <div>
                            <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">Input</h4>
                            <pre className="bg-[color:var(--surface-soft)]/60 border border-[color:var(--stroke)] rounded-xl p-3 text-[11px] overflow-auto max-h-48">
                                {JSON.stringify(step.input, null, 2)}
                            </pre>
                        </div>
                        <div>
                            <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">Output</h4>
                            <pre className="bg-[color:var(--surface-soft)]/60 border border-[color:var(--stroke)] rounded-xl p-3 text-[11px] overflow-auto max-h-48">
                                {JSON.stringify(step.output, null, 2)}
                            </pre>
                        </div>
                    </div>

                    {step.trace && (
                        <div>
                            <h4 className="text-xs uppercase tracking-wider text-[color:var(--muted)] mb-2">Trace</h4>
                            <pre className="bg-[color:var(--surface-soft)]/60 border border-[color:var(--stroke)] rounded-xl p-3 text-[11px] overflow-auto max-h-48">
                                {JSON.stringify(step.trace, null, 2)}
                            </pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function CandidateTable({ candidates }: { candidates: CandidateEvaluation[] }) {
    const passed = candidates.filter(c => c.status === 'PASSED');
    const dropped = candidates.filter(c => c.status === 'DROPPED');

    return (
        <div className="border border-[color:var(--stroke)] rounded-2xl overflow-hidden bg-white/70">
            <table className="w-full text-sm text-left">
                <thead className="bg-white/70 text-[color:var(--muted)] border-b border-[color:var(--stroke)]">
                    <tr>
                        <th className="px-4 py-3 text-xs uppercase tracking-wider">Candidate</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wider">Reason</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--stroke)]">
                    {passed.map(c => <CandidateRow key={c.id} candidate={c} />)}
                    {dropped.map(c => <CandidateRow key={c.id} candidate={c} />)}
                </tbody>
            </table>
        </div>
    );
}

function CandidateRow({ candidate }: { candidate: CandidateEvaluation }) {
    const { title, subtitle, meta } = getCandidateSummary(candidate);

    return (
        <tr className={candidate.status === 'DROPPED' ? 'bg-rose-50/40' : ''}>
            <td className="px-4 py-3">
                <div className="font-semibold text-[color:var(--ink)]">{title}</div>
                {subtitle && <div className="text-[11px] text-[color:var(--muted)] font-mono mt-1">{subtitle}</div>}
                {meta.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[color:var(--muted)]">
                        {meta.map(({ key, value }) => (
                            <span
                                key={key}
                                className="rounded-full border border-[color:var(--stroke)] px-2 py-0.5 bg-white/70"
                            >
                                {key}: {value}
                            </span>
                        ))}
                    </div>
                )}
            </td>
            <td className="px-4 py-3">
                <span
                    className={clsx(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide',
                        candidate.status === 'PASSED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                    )}
                >
                    {candidate.status}
                </span>
            </td>
            <td className="px-4 py-3 text-[13px] text-[color:var(--muted)]">
                {candidate.reason}
                {candidate.filterResults && (
                    <div className="mt-2 space-y-1">
                        {Object.entries(candidate.filterResults).map(([filterName, res]) => (
                            <div key={filterName} className="flex items-center gap-2 text-[11px]">
                                {res.passed ? (
                                    <Check size={12} className="text-emerald-500" />
                                ) : (
                                    <X size={12} className="text-rose-500" />
                                )}
                                <span className={res.passed ? 'text-[color:var(--muted)]' : 'text-rose-600 font-semibold'}>
                                    {filterName}: {res.detail}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </td>
        </tr>
    );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between">
            <span className="uppercase tracking-wider text-[10px] text-[color:var(--muted)]">{label}</span>
            <span className="text-xs text-[color:var(--ink)]">{children}</span>
        </div>
    );
}

function StatusPill({ status }: { status: string }) {
    if (status === 'SUCCESS') return <span className="tag tag-success">Success</span>;
    if (status === 'FAILURE') return <span className="tag tag-failure">Failure</span>;
    return <span className="tag tag-pending">Pending</span>;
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

function getCandidateSummary(candidate: CandidateEvaluation) {
    const data = candidate.data ?? {};
    const title =
        data.title ||
        data.name ||
        data.label ||
        data.asin ||
        data.id ||
        candidate.id;
    const subtitle = data.asin && data.asin !== title ? data.asin : data.id && data.id !== title ? data.id : undefined;

    const skipKeys = new Set(['title', 'name', 'label', 'asin', 'id']);
    const meta = Object.entries(data)
        .filter(([key, value]) => !skipKeys.has(key) && isPrimitive(value))
        .slice(0, 4)
        .map(([key, value]) => ({ key, value: formatMetaValue(key, value) }));

    return { title, subtitle, meta };
}

function isPrimitive(value: unknown) {
    const type = typeof value;
    return type === 'string' || type === 'number' || type === 'boolean';
}

function formatMetaValue(key: string, value: string | number | boolean) {
    if (typeof value === 'number') {
        const lowered = key.toLowerCase();
        if (lowered.includes('price') || lowered.includes('cost')) {
            return `$${value.toFixed(2)}`;
        }
        if (lowered.includes('rating')) {
            return `${value.toFixed(1)} stars`;
        }
        return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
    }
    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }
    return value.length > 28 ? `${value.slice(0, 28)}...` : value;
}
