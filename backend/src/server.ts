import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { XRayExecution } from './types';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // Allow large traces

// In-memory storage
const executions = new Map<string, XRayExecution>();

// Create or Update Execution
app.post('/executions', (req, res) => {
    const execution = req.body as XRayExecution;
    if (!execution.id) {
        res.status(400).send('Missing execution ID');
        return;
    }

    // In a real DB we would upsert. Here we just overwrite/merge
    // Since the SDK sends the full object + new steps, we can just overwrite.
    // OPTIMIZATION: In a real app, we would append steps rather than replace the whole object.
    // For this hackathon scope, overwriting is fine and simpler to implement.
    executions.set(execution.id, execution);

    console.log(`Received update for execution: ${execution.id} - ${execution.name}`);
    res.status(200).send({ success: true });
});

// List Executions
app.get('/executions', (req, res) => {
    const list = Array.from(executions.values()).sort((a, b) => b.startTime - a.startTime);
    // Return summary only to save bandwidth? For now, full objects are fine for <100 items.
    const summary = list.map(e => ({
        id: e.id,
        name: e.name,
        startTime: e.startTime,
        endTime: e.endTime,
        status: e.status,
        stepCount: e.steps.length
    }));
    res.json(summary);
});

// Get Single Execution
app.get('/executions/:id', (req, res) => {
    const id = req.params.id;
    const execution = executions.get(id);
    if (!execution) {
        res.status(404).send('Not found');
        return;
    }
    res.json(execution);
});

app.listen(PORT, () => {
    console.log(`X-Ray Backend running on http://localhost:${PORT}`);
});
