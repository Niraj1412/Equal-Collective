import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { XRayExecution, XRayStep, StepStatus, CandidateEvaluation, FilterDefinition } from './types';

export * from './types';

export class XRayClient {
    private serviceUrl: string;

    constructor(options: { serviceUrl: string }) {
        this.serviceUrl = options.serviceUrl;
    }

    startExecution(name: string, metadata?: Record<string, any>): ActiveExecution {
        return new ActiveExecution(name, this.serviceUrl, metadata);
    }
}

export class ActiveExecution {
    private execution: XRayExecution;
    private serviceUrl: string;

    constructor(name: string, serviceUrl: string, metadata?: Record<string, any>) {
        this.serviceUrl = serviceUrl;
        this.execution = {
            id: uuidv4(),
            name,
            startTime: Date.now(),
            status: 'PENDING',
            steps: [],
            metadata
        };
        // Optimistic creation on server (optional, but good for tracking pending)
        this.sync();
    }

    get id() {
        return this.execution.id;
    }

    startStep(name: string): ActiveStep {
        const step: XRayStep = {
            name,
            startTime: Date.now(),
            status: 'PENDING',
            input: {}
        };
        this.execution.steps.push(step);
        return new ActiveStep(step, this);
    }

    async end(status: StepStatus = 'SUCCESS') {
        this.execution.endTime = Date.now();
        this.execution.status = status;
        await this.sync();
    }

    async sync() {
        try {
            await axios.post(`${this.serviceUrl}/executions`, this.execution);
        } catch (e) {
            console.warn('XRay SDK: Failed to sync execution', e);
        }
    }
}

export class ActiveStep {
    private step: XRayStep;
    private execution: ActiveExecution;

    constructor(step: XRayStep, execution: ActiveExecution) {
        this.step = step;
        this.execution = execution;
    }

    setInput(input: any) {
        this.step.input = input;
        return this;
    }

    setCandidates(candidates: CandidateEvaluation[]) {
        this.step.candidates = candidates;
        return this;
    }

    addFilter(filter: FilterDefinition) {
        if (!this.step.filters) this.step.filters = [];
        this.step.filters.push(filter);
        return this;
    }

    end(output: any, reasoning?: string, status: StepStatus = 'SUCCESS') {
        this.step.endTime = Date.now();
        this.step.output = output;
        this.step.reasoning = reasoning;
        this.step.status = status;
        // Trigger a sync on the execution to save this step state
        this.execution.sync();
    }
}
