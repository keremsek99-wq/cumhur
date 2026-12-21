import { campaignEvent, initializeCampaign, recordDecision, type CampaignId } from '../campaign';
import { runElection } from '../electionEngine';
import { executeDecision, executeTurnStart, finalizeTurnEnd } from '../gameLoop';
import { processHiddenEffectQueue } from '../hiddenEngine';
import { createInitialState } from '../initialState';
import { applyPrivateAnswer, privateMoment } from '../privateLife';
import type { GameState } from '../types';

afterEach(() => { jest.restoreAllMocks(); });

// Enumerate paths, not human win probabilities. No extra cabinet moves or
// random crises. Include skipping either invitation as its own choice.
test('the opening-day photograph changes which poster contract works at the first election', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999);
    const results = new Map<string, {count:number; won:number; both:number; kept:number}>();
    const visit = (input:GameState) => {
        const {state} = executeTurnStart(input, []);
        const event = campaignEvent(state)!;
        for (const choice of event.choices) {
            const decision = executeDecision(state,event,choice.id);
            const called = processHiddenEffectQueue(recordDecision(decision,event,choice));
            if (called.meta.currentYear === called.meta.nextElectionYear) {
                const answers = called.privateAnswers;
                const key = (answers?.[2] ?? 'skip') + '/' + (answers?.[4] ?? 'skip');
                const totals = results.get(key) ?? {count:0,won:0,both:0,kept:0};
                const win = runElection(called,false).result.won;
                const kept = called.campaign?.outcome === 'kept';
                totals.count++;
                totals.won += Number(win);
                totals.kept += Number(kept);
                totals.both += Number(kept && win);
                results.set(key,totals);
                continue;
            }
            const completed = finalizeTurnEnd(called).state;
            const message = privateMoment(completed);
            visit(completed);
            if (message) for (const reply of message.choices) {
                visit(applyPrivateAnswer(completed,message.id,reply.id));
            }
        }
    };
    const campaigns: CampaignId[] = ['mandate','blackout','press'];
    for (const id of campaigns) visit(initializeCampaign(createInitialState(),id));

    // These snapshots are intentionally updated when rebalancing the game.
    expect(results.size).toBe(9);
    const expected: [string,number,number][] = [
        ['skip/skip',157,86], ['skip/shop',166,87], ['skip/bids',158,86],
        ['photo/skip',178,89], ['photo/shop',133,81], ['photo/bids',178,89],
        ['quiet/skip',144,83], ['quiet/shop',177,88], ['quiet/bids',146,83],
    ];
    for (const [key,won,both] of expected) {
        expect({key, ...results.get(key)}).toEqual({key, won, both, count:216, kept:91});
    }
}, 30000);
