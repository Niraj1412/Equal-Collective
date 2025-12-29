# X-Ray System

A general-purpose debugging toolkit for non-deterministic, multi-step algorithmic pipelines. X-Ray captures inputs, outputs, candidates, filters, and human-readable reasoning so you can answer, "Why did the system make this decision?"

## What It Does

- **SDK instrumentation** records decision steps, candidate evaluations, and the "why" behind each output.
- **Backend** stores trace snapshots (in memory for this demo).
- **Dashboard** visualizes the full decision trail with a timeline, step details, and candidate analysis.

## How It Works (High Level)

1. **Start an execution** with `xray.startExecution(...)`.
2. **Create steps** with `execution.startStep(...)` and log:
   - inputs and outputs
   - candidate lists + pass/fail reasons
   - filters applied
   - reasoning text
3. **Sync to backend** via the SDK client.
4. **Inspect in dashboard** with a timeline + expandable step cards.

## Run Locally

From the repo root (`xray-system`):

### 1) Install dependencies

```bash
cd sdk
npm install
npm run build

cd ../backend
npm install

cd ../dashboard
npm install

cd ../demo
npm install
```

### 2) Start the backend

```bash
cd backend
npm run dev
```

### 3) Start the dashboard (new terminal)

```bash
cd dashboard
npm run dev
```

### 4) Run the demo pipeline (new terminal)

```bash
cd demo
npm run dev
```

### 5) View the dashboard

Open `http://localhost:5173` and click the latest execution to explore inputs, outputs, filters, and candidate decisions.

## How To Explain It (Talk Track)

1. **Problem:** Modern pipelines are multi-step and non-deterministic. Logs show *what* happened but not *why* a candidate was kept or rejected.
2. **Solution:** X-Ray adds decision-level tracing. Each step captures the context (inputs, candidates, filters, reasoning) that led to the next step.
3. **Architecture:** A lightweight SDK sends execution snapshots to a simple backend. The dashboard renders a timeline and deep step cards for fast debugging.
4. **Value:** You can pinpoint the exact step that made a bad decision instead of reverse-engineering the full pipeline.
5. **Tradeoffs:** The backend is in-memory and not optimized for scale. In production you would add a database, streaming updates, and authentication.

## SDK Usage Example

```typescript
import { XRayClient } from './sdk';

const xray = new XRayClient({ serviceUrl: 'http://localhost:3000' });

async function runPipeline() {
  const execution = xray.startExecution('My Pipeline');

  const step = execution.startStep('Filter Candidates');
  step.setInput({ count: 100 });

  step.addFilter({ name: 'minScore', description: '>= 0.8' });
  step.setCandidates([
    { id: '1', data: { val: 10 }, status: 'PASSED', reason: 'High value' },
    { id: '2', data: { val: 2 }, status: 'DROPPED', reason: 'Value too low' },
  ]);

  step.end({ result: 1 }, 'Filtered 1 candidate based on value threshold.');
  await execution.end();
}
```

## Known Limitations / Future Work

- In-memory storage only (no persistence or multi-user support).
- No auth, pagination, or retention policies.
- Schema flexibility is minimal; real systems would need versioned schemas and partial updates.
