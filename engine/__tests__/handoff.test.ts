import { followUps } from '../../events/followUps';
import { applyMeeting, type BackstagePerson } from '../backstage';
import { initializeCampaign, recordDecision, type CampaignId } from '../campaign';
import { selectEvent } from '../eventEngine';
import { createInitialState } from '../initialState';
import { continuationEvent } from '../secondTerm';

function chapter(id: CampaignId, debate: string, person?: BackstagePerson, contested = false) {
    let state = initializeCampaign(createInitialState(), id);
    state.campaign!.outcome = 'kept';
    state.meta.termNumber = 2;
    state.meta.currentYear += 6;
    state.meta.yearsInPower = 6;
    state.meta.nextElectionYear += 5;
    if (person) state = applyMeeting(state, person);
    for (let turn = 7; turn <= 10; turn++) {
        const event = selectEvent(state, followUps)!;
        const choice = turn === 10 ? event.choices.find(c => c.id === debate)! : event.choices[0];
        state = recordDecision(state, event, choice);
        state.meta.currentYear++;
        state.meta.yearsInPower++;
    }
    state.meta.nextElectionYear += 5;
    state.meta.termNumber++;
    if (contested) state.elections.push({
        year: state.meta.currentYear - 1, won: false, fraudUsed: false, score: 49, margin: -2, opponentStrength: 51,
    });
    return continuationEvent(state)!;
}

const memories = {
    mandate: { Ece: 'bilet', Orhan: 'ilçe başkanının ortağı', Nehir: 'iki bütçeyi' },
    blackout: { Ece: 'tamir fişini', Orhan: 'kardeşinin dosyasını', Nehir: 'kırk dakika' },
    press: { Ece: 'makbuzu', Orhan: 'sayman', Nehir: 'ihale tarihini' },
};

for (const id of ['mandate', 'blackout', 'press'] as const) {
    test(id + ' recalls only the aired proposal, preserving year 11 choices and election history', () => {
        const original = chapter(id, 'live');
        for (const person of ['Ece', 'Orhan', 'Nehir'] as const) {
            const vote = 'backstage_' + person;
            const next = chapter(id, vote, person);
            expect(next.description).toContain(memories[id][person]);
            expect(next.description).toContain(person);
            expect(next).toEqual({ ...original, description: next.description });
            expect(chapter(id, vote, person, true).description).toBe(
                'Sarp seçim tutanağını da dosyaya ekledi. ' + next.description);
            for (const regular of ['live', 'mic', 'spot']) {
                expect(chapter(id, regular, person)).toEqual(chapter(id, regular));
            }
        }
    });
}
