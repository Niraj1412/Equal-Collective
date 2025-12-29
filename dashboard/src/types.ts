export type ExecutionId = string;
export type StepStatus = 'PENDING' | 'SUCCESS' | 'FAILURE';

export interface XRayExecutionSummary {
    id: ExecutionId;
    name: string;
    startTime: number;
    endTime?: number;
    status: StepStatus;
    stepCount?: number;
}

export interface XRayExecution extends XRayExecutionSummary {
    steps: XRayStep[];
    metadata?: Record<string, any>;
}

export interface XRayStep {
    name: string;
    startTime: number;
    endTime?: number;
    input: any;
    output?: any;
    status: StepStatus;
    reasoning?: string;
    candidates?: CandidateEvaluation[];
    filters?: FilterDefinition[];
    trace?: Record<string, any>;
}

export interface CandidateEvaluation {
    id: string;
    data: any;
    status: 'PASSED' | 'DROPPED';
    reason?: string;
    filterResults?: Record<string, { passed: boolean; detail?: string }>;
}

export interface FilterDefinition {
    name: string;
    description: string;
}
