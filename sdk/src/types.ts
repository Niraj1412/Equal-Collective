export type ExecutionId = string;
export type StepStatus = 'PENDING' | 'SUCCESS' | 'FAILURE';

export interface XRayExecution {
  id: ExecutionId;
  name: string;
  startTime: number;
  endTime?: number;
  status: StepStatus;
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
    id: string; // Identity of the candidate (e.g., Product ID)
    data: any; // The candidate object itself
    status: 'PASSED' | 'DROPPED';
    reason?: string; // Why it passed or failed filters
    filterResults?: Record<string, { passed: boolean; detail?: string }>;
}

export interface FilterDefinition {
    name: string;
    description: string; // e.g. "Price < 50", "Relevance > 0.8"
}
