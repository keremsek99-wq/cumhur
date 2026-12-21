import { cabinetPriority } from '../cabinetPriority';
import { createInitialState } from '../initialState';
import { LetterType, ProtestSeverity } from '../types';

describe('cabinet priorities', () => {
    it('offers a free reply with no AP and never promotes a stale treaty', () => {
        const state = createInitialState();
        state.actionPoints.current = 0;
        expect(cabinetPriority(state)?.office).toBe('letters');
        expect(cabinetPriority(state)?.cost).toBe(0);
        const letter = state.letters.inbox[0];
        state.letters.inbox = [{
            ...letter, type: LetterType.TradeOffer,
            options: [{ ...letter.options[0], id: 'opt_0' }],
        }];
        state.diplomacy.countries.find(c => c.countryId === letter.fromCountryId)!.hasTradeAgreement = true;
        expect(cabinetPriority(state)).toBeNull();
    });

    it('prioritizes a demonstration over mail without spending AP or altering the save', () => {
        const state = createInitialState();
        state.public.activeProtests.push({
            id: 'square', title: 'Meydan', reason: 'Kira', severity: ProtestSeverity.Minor,
            participants: 985, startYear: state.meta.currentYear, isActive: true, suppressedViolently: false,
        });
        const before = JSON.stringify(state);
        expect(cabinetPriority(state)?.office).toBe('public');
        expect(JSON.stringify(state)).toBe(before);
        state.actionPoints.cooldowns.negotiateProtest = 1;
        expect(cabinetPriority(state)?.office).toBe('letters');
    });

    it('recognizes a drop against the last completed year and respects rate cooldown', () => {
        const state = createInitialState();
        state.meta.yearsInPower = 1;
        state.meta.currentYear += 1;
        state.economy.score -= 7;
        expect(cabinetPriority(state)?.office).toBe('economy');
        state.actionPoints.cooldowns.changeInterestRate = 1;
        expect(cabinetPriority(state)?.office).toBe('letters');
    });

    it('does not suggest spending above the cap or charging a two-point move with one AP', () => {
        const state = createInitialState();
        state.political.publicSupport = 42;
        expect(cabinetPriority(state)?.office).toBe('public');
        state.economy.socialSpending = 25;
        state.diplomacy.countries[0].hasSanctions = true;
        expect(cabinetPriority(state)?.office).toBe('diplomacy');
        state.actionPoints.current = 1;
        expect(cabinetPriority(state)?.office).toBe('letters');
    });
});
