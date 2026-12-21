import { EVENT_POOL } from '../../events';
import { applyMeeting, type BackstageRecord } from '../backstage';
import { initializeCampaign, campaignEvent, recordDecision, type CampaignId } from '../campaign';
import { calcElectionScore, runElection } from '../electionEngine';
import { applyDecision } from '../eventEngine';
import { executeTurnEnd, executeTurnStart, finalizeTurnEnd } from '../gameLoop';
import { createInitialState } from '../initialState';
import { continuationEvent } from '../secondTerm';
import type { EventChoice, GameEvent, GameState } from '../types';

const people = ['Ece', 'Orhan', 'Nehir'] as const;
const paths: CampaignId[] = ['mandate', 'blackout', 'press'];

function decide(state: GameState, event: GameEvent, choice: EventChoice) {
    return recordDecision(applyDecision(state, event, choice.id), event, choice);
}

function empty() {
    return { offered: 0, won: 0, best: 0, tied: 0, rescued: 0, lost: 0, flat: 0 };
}

// Normal difficulty and the default party. No private replies, election fraud or extra cabinet spending.
function sweep(id: CampaignId, stats: Record<string, ReturnType<typeof empty>>) {
    const totals = {
        states: 0, ordinary: 0, wins: 0, supportCap: 0, economyCap: 0,
        ordinaryWins: 0, meetingWins: 0, rescued: 0, lost: 0, ties: 0,
    };

    function compare(state: GameState, event: GameEvent, records: BackstageRecord[][]) {
        const vote = (s: GameState, card: GameEvent, choice: EventChoice) => {
            const { score, won } = runElection(decide(s, card, choice), false).result;
            return { id: choice.id, score, won };
        };
        const standard = event.choices.map(c => vote(state, event, c));
        // Only the meeting record survives the AP reset. Compare each earned choice
        // separately against an identical year-ten state, never stacking meetings.
        const special = people.map((person, i) => {
            const variant = { ...state, backstage: records[i] };
            const card = continuationEvent(variant)!;
            const option = card.choices.find(c => c.id === 'backstage_' + person)!;
            return vote(variant, card, option);
        });
        const all = [...standard, ...special];
        const top = Math.max(...all.map(v => v.score));
        const tie = all.filter(v => v.score === top).length > 1;
        const ordinaryWin = standard.some(v => v.won);
        const meetingWin = special.some(v => v.won);
        const baseline = calcElectionScore(state);
        totals.states++;
        totals.ordinary += standard.length;
        totals.wins += standard.filter(v => v.won).length;
        totals.supportCap += Number(state.political.publicSupport === 100);
        totals.economyCap += Number(state.economy.score === 100);
        totals.ordinaryWins += Number(ordinaryWin);
        totals.meetingWins += Number(meetingWin);
        totals.ties += Number(tie);
        totals.rescued += Number(!ordinaryWin && meetingWin);
        totals.lost += Number(ordinaryWin && !meetingWin);
        for (const v of all) {
            const counts = stats[v.id] ?? (stats[v.id] = empty());
            counts.offered++;
            counts.won += Number(v.won);
            counts.best += Number(v.score === top && !tie);
            counts.tied += Number(v.score === top && tie);
            counts.flat += Number(v.score === baseline);
            // Compare with the best available choice in the other group.
            const alternative = standard.includes(v) ? meetingWin : ordinaryWin;
            counts.rescued += Number(v.won && !alternative);
            counts.lost += Number(!v.won && alternative);
        }
    }

    function visit(input: GameState): void {
        const turn = input.meta.yearsInPower + 1;
        const { state, event } = executeTurnStart(input, turn < 7 ? [] : EVENT_POOL);
        if (turn === 6) return visit(finalizeTurnEnd(state).state);
        const card = (turn < 6 ? campaignEvent(state) : event)!;
        const records = turn === 9 ? people.map(p => applyMeeting(state, p).backstage!) : [];
        for (const choice of card.choices) {
            const decided = decide(state, card, choice);
            const end = turn === 5 ? executeTurnEnd(decided) : finalizeTurnEnd(decided);
            if (end.gameOver) continue;
            if (turn < 9) visit(end.state);
            else {
                const debate = executeTurnStart(end.state, EVENT_POOL);
                compare(debate.state, debate.event!, records);
            }
        }
    }
    visit(initializeCampaign(createInitialState(), id));
    return totals;
}

afterEach(() => { jest.restoreAllMocks(); });

test('second ballot compares every meeting to the same ordinary paths', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999);
    const stats: Record<string, ReturnType<typeof empty>> = {};
    const cases = paths.map(id => ({ id, ...sweep(id, stats) }));
    console.log('MEETING_BALANCE', JSON.stringify({ cases, stats }));

    // Reproduce the published neutral year-six study before comparing meetings.
    expect(cases.map(r => [r.id, r.states, r.ordinary, r.wins])).toEqual([
        ['mandate', 392, 1018, 855],
        ['blackout', 440, 1110, 479],
        ['press', 424, 1042, 737],
    ]);
    // Keep both directions visible when changing the broadcast conditions.
    // Each comparison counts a year-nine history once, even if multiple offers win.
    expect(cases.map(r => [r.id, r.rescued, r.lost])).toEqual([
        ['mandate', 28, 0], ['blackout', 54, 11], ['press', 23, 3],
    ]);
    const options = ['live', 'spot', 'mic', ...people.map(person => 'backstage_' + person)];
    expect(options.map(id => {
        const { offered, best, tied, won } = stats[id];
        return [id, offered, best, tied, won];
    })).toEqual([
        ['live', 1256, 55, 2, 755],
        ['spot', 1256, 0, 0, 768],
        ['mic', 658, 364, 7, 548],
        ['backstage_Ece', 1256, 248, 127, 867],
        ['backstage_Orhan', 1256, 264, 120, 898],
        ['backstage_Nehir', 1256, 196, 2, 859],
    ]);
}, 30000);
