import { type CampaignId, campaignEvent, initializeCampaign, recordDecision } from '../campaign';
import { createInitialState } from '../initialState';
import { applyDecision, selectEvent } from '../eventEngine';
import { canRetireAsReformer, retireAsReformer, executeTurnEnd, executeTurnStart, finalizeTurnEnd } from '../gameLoop';
import { BALANCE } from '../balanceConfig';
import { runElection, rivalPressure, consistencyCredit, calcElectionScore } from '../electionEngine';
import { continuationEvent, electionNightNote, secondTerm } from '../secondTerm';
import { EndingType, type GameEvent, type GameState } from '../types';
import { EVENT_POOL } from '../../events';

function decide(state: GameState, event: GameEvent, index: number) {
    const c = event.choices[index];
    return recordDecision(applyDecision(state, event, c.id), event, c);
}

function setup(id: CampaignId, kept: boolean) {
    const state = initializeCampaign(createInitialState(), id);
    state.campaign!.outcome = kept ? 'kept' : 'broken';
    state.campaign!.progress = kept ? 1200 : 0;
    state.meta.yearsInPower = 6;
    state.meta.termNumber = 2;
    state.meta.currentYear += 6;
    state.meta.nextElectionYear += 5;
    return state;
}

// Isolate the narrative graph from the separate risk and economy simulation.
function step(s: GameState, index = 0) {
    const card = selectEvent(s, EVENT_POOL)!;
    const after = decide(s, card, index);
    after.meta.yearsInPower++;
    if (after.meta.currentYear === after.meta.nextElectionYear) {
        after.meta.nextElectionYear += 5;
        after.meta.termNumber++;
    }
    after.meta.currentYear++;
    return after;
}

afterEach(() => { jest.restoreAllMocks(); });

describe.each(['mandate','blackout','press'] as CampaignId[])('%s • the second campaign', id => {
    test('all four return decisions and their original promise are remembered', () => {
        const memories = new Set<string>();
        for (const kept of [true, false]) {
            for (const route of [0, 1]) {
                const state = step(setup(id, kept), route);
                const card = selectEvent(state, EVENT_POOL)!;
                expect(card.id).toBe('voice_' + id + '_8');
                memories.add(card.description);
                expect(continuationEvent(JSON.parse(JSON.stringify(state)))).toEqual(card);
                const council = step(step(step(step(state), 0), 2), 0);
                const final = step(council);
                expect(secondTerm(final.campaign)?.legacy).toBe('Ortak imza');
                expect(final.campaign?.progress).toBe(state.campaign?.progress);
                expect(final.campaign?.outcome).toBe(state.campaign?.outcome);
                expect(continuationEvent(final)).toBeNull();
                const rematch = step(step(final));
                expect(continuationEvent(rematch)?.id).toBe('voice_' + id + '_15');
                expect(continuationEvent(step(rematch))).toBeNull();
            }
        }
        expect(memories.size).toBe(4);
    });

    test('the microphone can be earned after a broken promise and lost after a kept one', () => {
        const legacy = new Set<string>();
        for (const kept of [true, false]) for (const eight of [0,1]) for (const nine of [0,1]) {
            const night = step(step(step(setup(id, kept)), eight), nine);
            const threshold = Number(kept) + Number(eight === 0) + Number(nine === 0);
            const debate = continuationEvent(night)!;
            expect(debate.choices.some(c => c.id === 'mic')).toBe(threshold >= 2);
            for (const [i, c] of debate.choices.entries()) {
                expect(c.consequence).toBeTruthy();
                const voted = step(night, i);
                expect(secondTerm(voted.campaign)?.debate).toBe(c.id);
                for (const cabinet of [0,1]) for (const verdict of [0,1]) {
                    const end = step(step(voted, cabinet), verdict);
                    legacy.add(secondTerm(end.campaign)!.legacy!);
                }
            }
        }
        expect(legacy.size).toBe(4);
    });

    test('trust reduces the rival effect in the poll and in the actual vote', () => {
        const before = setup(id, true);
        expect(rivalPressure(before)).toBe(0);
        const eight = step(before);
        const ally = step(eight, 0);
        const distant = step(eight, 1);
        expect(rivalPressure(ally)).toBe(rivalPressure(distant) - 2);
        const ten = step(ally, 0);
        const decided = decide(ten, continuationEvent(ten)!, 2);
        expect(rivalPressure(decided)).toBeGreaterThan(0);
        expect(runElection(decided).result.score).toBe(calcElectionScore(decided));
        const after = step(ten, 2);
        expect(rivalPressure(after)).toBe(0);
        const full = step(step(after, 0), 0);
        const cut = step(step(after, 1), 1);
        expect(rivalPressure(cut)).toBeGreaterThan(rivalPressure(full));
    });

    test('the rematch credits only the policy chosen in year eleven, once', () => {
        const after = step(step(step(step(setup(id, true)))));
        for (const side of [0, 1]) {
            const twelve = step(after, side);
            expect(consistencyCredit(twelve, 'central')).toBe(0);
            const fifteen = step(step(step(twelve)));
            const debate = continuationEvent(fifteen)!;
            const keep = decide(fifteen, debate, side);
            const change = decide(fifteen, debate, 1 - side);
            expect(consistencyCredit(fifteen, debate.choices[side].id)).toBe(2);
            expect(consistencyCredit(fifteen, debate.choices[1-side].id)).toBe(0);
            expect(rivalPressure(keep)).toBe(rivalPressure(fifteen) - 2);
            expect(rivalPressure(change)).toBe(rivalPressure(fifteen));
            expect(runElection(keep, false).result.score).toBe(calcElectionScore(keep));
            expect(rivalPressure(JSON.parse(JSON.stringify(keep)))).toBe(rivalPressure(keep));
        }
    });

    test('a missing story year never manufactures a decision for an older save', () => {
        const old = step(setup(id, true));
        old.meta.currentYear++;
        old.meta.yearsInPower++;
        expect(continuationEvent(old)).toBeNull();
        expect(selectEvent(old, EVENT_POOL)?.id.startsWith('voice_')).toBe(false);
        old.meta.gameOver = true;
        expect(selectEvent(old, EVENT_POOL)).toBeNull();
    });

    test('retirement is voluntary until the rematch and never blocks a loss', () => {
        let state = step(step(step(setup(id, true))));
        for (let year = 10; year <= 15; year++) {
            // Years 13 and 14 draw from the national deck between the two debates.
            const candidate = decide(state, selectEvent(state, EVENT_POOL)!, 0);
            candidate.economy.score = 85;
            candidate.political.stability = 85;
            candidate.political.corruption = 5;
            if (year === 10 || year === 15) {
                expect(finalizeTurnEnd(candidate, EndingType.PeacefulTransfer).ending).toBe(EndingType.PeacefulTransfer);
                candidate.meta.termNumber++;
                candidate.meta.nextElectionYear += 5;
            }
            const result = finalizeTurnEnd(candidate);
            expect(result.ending).toBe(year === 15 ? EndingType.TheReformer : null);
            const canStop = year >= 12 && year <= 14;
            expect(canRetireAsReformer(result.state)).toBe(canStop);
            const retired = retireAsReformer(result.state);
            if (canStop) {
                expect(retired?.meta.endingType).toBe(EndingType.TheReformer);
                expect(retired?.meta.yearsInPower).toBe(year);
                expect(retired?.meta.currentYear).toBe(candidate.meta.currentYear);
                expect(retired?.history).toEqual(result.state.history);
                expect(retireAsReformer(retired!)).toBeNull();
                expect(result.state.meta.gameOver).toBe(false);
                expect(finalizeTurnEnd(candidate, EndingType.MilitaryCoup).ending).toBe(EndingType.MilitaryCoup);
                const ineligible = structuredClone(result.state);
                ineligible.history.corruptionHistory.push(70);
                expect(retireAsReformer(ineligible)).toBeNull();
            } else expect(retired).toBeNull();
            state = result.state;
        }
    });

    test('all four year-seven paths allow a fair second majority without cabinet actions', () => {
        jest.spyOn(Math, 'random').mockReturnValue(0.999);
        const paths = new Set<string>();
        const scores: number[] = [];
        const results = { firstWins: 0, attempts: 0, wins: 0, mic: 0, micWins: 0, liveWins: 0, spotWins: 0 };
        function branch(before: GameState): void {
            const n = before.meta.yearsInPower + 1;
            // One neutral year before the callbacks. No cabinet actions or random crises.
            const turn = executeTurnStart(before, n < 7 ? [] : EVENT_POOL);
            if (n === 6) return branch(finalizeTurnEnd(turn.state).state);
            const event = (n < 6 ? campaignEvent(turn.state) : turn.event)!;
            if (n > 7 && !event.id.startsWith('voice_')) throw Error(event.id);
            event.choices.forEach((choice, i) => {
                const after = decide(turn.state, event, i);
                if (n === 10) {
                    const vote = runElection(after, false);
                    scores.push(vote.result.score);
                    results.attempts++;
                    if (choice.id === 'mic') results.mic++;
                    if (vote.result.won) {
                        results.wins++;
                        if (choice.id === 'mic') results.micWins++;
                        if (choice.id === 'live') results.liveWins++;
                        if (choice.id === 'spot') results.spotWins++;
                        paths.add(after.campaign!.journal.find(e => e.eventId.startsWith('return_'))!.choiceId);
                    }
                    return;
                }
                const result = n === 5 ? executeTurnEnd(after) : finalizeTurnEnd(after);
                if (result.gameOver) return;
                if (n === 5) results.firstWins++;
                branch(result.state);
            });
        }
        branch(initializeCampaign(createInitialState(), id));
        scores.sort((a,b)=>a-b);
        console.log('SECOND_BALLOT', id, JSON.stringify(results), [...paths].join(','),
            [0, .1, .25, .5, .75, .9, 1].map(p => scores[Math.floor(p * (scores.length - 1))]).join('/'));
        expect(paths.size).toBe(4);
        expect(results.micWins).toBeGreaterThan(0);
        expect(results.wins).toBeLessThan(results.attempts);
    }, 30000);
});

// This sample includes actual national events and automatic risk rolls. It is
// intentionally distinct from the exhaustive neutral-year comparison above.
test.each(['mandate', 'blackout', 'press'] as CampaignId[])('%s • seeded full runs reach a third election without story gaps', id => {
    let seed = 20261221;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    jest.spyOn(Math, 'random').mockImplementation(random);
    const counts = { starts: 0, firstWon: 0, debated: 0, secondWon: 0, legacy: 0, retirementAvailable: 0, rematch: 0, thirdWon: 0, oldCampaignWins: 0, choiceChangesWinner: 0, crisis: 0 };
    const endings = new Set<string>();
    const news = new Set<string>();
    const openingSizes = [2,2,3,2,3];
    for (let run = 0; run < 144; run++) {
        let offered = false;
        let cursor = run % 72;
        let input = initializeCampaign(createInitialState(), id);
        counts.starts++;
        for (let n=1; n<=15; n++) {
            const { state, event } = executeTurnStart(input, EVENT_POOL);
            const card = campaignEvent(state) ?? event;
            if (!card || state.meta.yearsInPower !== n - 1) throw Error('Invalid card or calendar at ' + n);
            const expected = (n >= 8 && n <= 12) || n === 15;
            if (card.id.startsWith('voice_') !== expected) throw Error('Unexpected story step at ' + n);
            if (n === 6) news.add(card.id);
            if (n === 10) counts.debated++;
            if (n === 15) counts.rematch++;
            const size = openingSizes[n-1];
            const index = n <= 5 ? cursor % size : Math.floor(random()*card.choices.length);
            if (n <= 5) cursor = Math.floor(cursor/size);
            const decided = decide(state,card,index);
            if (n === 12) {
                counts.legacy++;
                const label = secondTerm(decided.campaign)?.legacy;
                if (!label) throw Error('Missing legacy');
                endings.add(label);
            }
            if (n === 15) {
                const score = calcElectionScore(decided);
                const old = score + BALANCE.election.rival.rematch[decided.meta.difficulty]
                    - consistencyCredit(decided, card.choices[index].id);
                if (old >= 50) counts.oldCampaignWins++;
                const other = calcElectionScore(decide(state, card, 1 - index));
                if ((score >= 50) !== (other >= 50)) counts.choiceChangesWinner++;
            }
            const outcome = executeTurnEnd(decided);
            if (!offered && canRetireAsReformer(outcome.state)) {
                counts.retirementAvailable++;
                offered = true;
            }
            if (outcome.coupAttempted || outcome.revolutionAttempted || outcome.assassinationAttempted) counts.crisis++;
            if (outcome.electionResult?.won) {
                if (n === 5) counts.firstWon++;
                if (n === 10) counts.secondWon++;
                if (n === 15) counts.thirdWon++;
            }
            if (outcome.gameOver) break;
            input = outcome.state;
        }
    }
    console.log('FULL_RUN',id,JSON.stringify(counts),'year6',news.size,'endings',endings.size);
    expect(news.size).toBeGreaterThan(1);
    expect(counts.secondWon).toBeGreaterThan(0);
    expect(counts.secondWon).toBeLessThan(counts.debated);
    expect(counts.rematch).toBeGreaterThan(counts.legacy / 2);
    expect(counts.thirdWon).toBeGreaterThan(0);
    expect(counts.thirdWon).toBeLessThan(counts.oldCampaignWins);
    expect(counts.retirementAvailable).toBeGreaterThan(0);
    expect(endings.size).toBe(4);
}, 30000);

test.each<CampaignId>(['mandate','blackout','press'])('%s vote remembers the opening and credits only a fulfilled promise',id=>{
    const s = initializeCampaign(createInitialState(),id);
    const event = campaignEvent(s)!;
    const messages = new Set<string>();
    for (const i of [0,1]) {
        const p = decide(s,event,i).campaign!;
        expect(electionNightNote(p)).toBeNull();
        for (const outcome of ['kept','broken'] as const) {
            const report = {...p, outcome};
            const note = electionNightNote(report)!;
            expect(note.trust).toBe(outcome === 'kept' ? 1 : 0);
            messages.add(note.message);
            expect(electionNightNote(JSON.parse(JSON.stringify(report)))).toEqual(note);
        }
    }
    expect(messages.size).toBe(4);
});
