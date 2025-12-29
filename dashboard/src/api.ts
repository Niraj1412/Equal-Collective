import { XRayExecution, XRayExecutionSummary } from './types';

const API_BASE = 'http://localhost:3000';

export async function fetchExecutions(): Promise<XRayExecutionSummary[]> {
    const res = await fetch(`${API_BASE}/executions`);
    if (!res.ok) throw new Error('Failed to fetch executions');
    return res.json();
}

export async function fetchExecution(id: string): Promise<XRayExecution> {
    const res = await fetch(`${API_BASE}/executions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch execution');
    return res.json();
}
