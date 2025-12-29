import { XRayClient, CandidateEvaluation } from '../../sdk/src';

const xray = new XRayClient({ serviceUrl: 'http://localhost:3000' });

const PRODUCTS = [
    { asin: 'P1', title: 'HydroFlask 32oz', price: 44.99, rating: 4.5, reviews: 8000 },
    { asin: 'P2', title: 'Yeti Rambler', price: 34.99, rating: 4.4, reviews: 5000 },
    { asin: 'P3', title: 'Cheap Plastic Bottle', price: 5.99, rating: 2.5, reviews: 10 },
    { asin: 'P4', title: 'Golden Chalice', price: 999.00, rating: 5.0, reviews: 2 },
    { asin: 'P5', title: 'Average Joe Bottle', price: 15.00, rating: 3.9, reviews: 150 },
];

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function run() {
    console.log('Starting Demo Pipeline...');
    const execution = xray.startExecution('Competitor Selection v1', {
        scenario: 'Competitor discovery',
        region: 'US',
        source: 'demo',
    });

    try {
        // --- Step 1: Keyword Gen ---
        const step1 = execution.startStep('Keyword Generation');
        step1.setInput({ product: "Stainless Steel Water Bottle", context: "Amazon US" });
        await sleep(800); // Simulate Latency
        const keywords = ["stainless water bottle", "insulated flask", "gym bottle"];
        step1.end({ keywords, model: "gpt-4-turbo" }, "Generated 3 high-intent keywords based on title analysis.");

        // --- Step 2: Search ---
        const step2 = execution.startStep('Candidate Search');
        step2.setInput({ keywords });
        await sleep(1200);
        step2.setCandidates(
            PRODUCTS.map(product => ({
                id: product.asin,
                data: product,
                status: 'PASSED',
                reason: 'Retrieved from search index'
            }))
        );
        step2.end({ found: PRODUCTS.length, source: "ProductAPI" }, "Retrieved 5 candidates from search index.");

        // --- Step 3: Filtering ---
        const step3 = execution.startStep('Apply Business Filters');
        const minRating = 3.5;
        const minReviews = 50;
        const maxPrice = 100.00;

        step3
            .setInput({ minRating, minReviews, maxPrice })
            .addFilter({ name: 'minRating', description: `>= ${minRating}` })
            .addFilter({ name: 'minReviews', description: `>= ${minReviews}` })
            .addFilter({ name: 'maxPrice', description: `<= ${maxPrice}` });

        const evaluations: CandidateEvaluation[] = PRODUCTS.map(p => {
            const reasons: string[] = [];
            const filterResults: any = {};
            let isPassed = true;

            // Rating Filter
            if (p.rating < minRating) {
                isPassed = false;
                reasons.push(`Rating ${p.rating} < ${minRating}`);
                filterResults['minRating'] = { passed: false, detail: `${p.rating} < ${minRating}` };
            } else {
                filterResults['minRating'] = { passed: true, detail: `${p.rating} >= ${minRating}` };
            }

            // Reviews Filter
            if (p.reviews < minReviews) {
                isPassed = false;
                reasons.push(`Reviews ${p.reviews} < ${minReviews}`);
                filterResults['minReviews'] = { passed: false, detail: `${p.reviews} < ${minReviews}` };
            } else {
                filterResults['minReviews'] = { passed: true, detail: `${p.reviews} >= ${minReviews}` };
            }

            // Price Filter
            if (p.price > maxPrice) {
                isPassed = false;
                reasons.push(`Price ${p.price} > ${maxPrice}`);
                filterResults['maxPrice'] = { passed: false, detail: `${p.price} > ${maxPrice}` };
            } else {
                filterResults['maxPrice'] = { passed: true, detail: `${p.price} <= ${maxPrice}` };
            }

            return {
                id: p.asin,
                data: p,
                status: isPassed ? 'PASSED' : 'DROPPED',
                reason: isPassed ? 'Met all criteria' : reasons.join(', '),
                filterResults
            };
        });

        step3.setCandidates(evaluations);
        const passedCount = evaluations.filter(e => e.status === 'PASSED').length;
        step3.end({ passedCount, droppedCount: evaluations.length - passedCount },
            `Filtered ${evaluations.length} candidates down to ${passedCount}. Rejected low quality and overpriced items.`);

        // --- Step 4: Selection ---
        const step4 = execution.startStep('Final Selection');
        const passedCandidates = evaluations.filter(e => e.status === 'PASSED').map(e => e.data);

        if (passedCandidates.length > 0) {
            // Simple logic: pick highest rating then lowest price
            const winner = passedCandidates.sort((a, b) => b.rating - a.rating || a.price - b.price)[0];
            step4.end({ selected: winner.asin, title: winner.title }, `Selected ${winner.title} due to highest rating (${winner.rating}).`);
        } else {
            step4.end({ selected: null }, "No candidates remained after filtering.", 'FAILURE');
        }

        await execution.end();
        console.log(`Execution Complete. ID: ${execution.id}`);

    } catch (error) {
        console.error(error);
        await execution.end('FAILURE');
    }
}

run();
