import * as story from './campaign';
import type { CampaignId } from './campaign';
import type { EventChoice, GameState } from './types';

export interface MandateGuide {
    /** Units still needed, never negative. */
    remaining: number;
    /** Best possible final total, including progress already made. */
    maxReachable: number;
    status: 'kept' | 'possible' | 'lost';
    /** Decisions left, including the one currently on screen. */
    left: number;
    advice: string;
}

export interface ChoiceGuide {
    total: number;
    closes: boolean;
    secures: boolean;
}

interface Bounds {
    min: number;
    max: number;
    left: number;
}

// Walk the story alone. The campaign journal selects the next chapter, so
// simulating the economy, a random crisis or the ballot would give false odds.
function bounds(state: GameState, chosen?: EventChoice): Bounds | null {
    const event = story.campaignEvent(state);
    if (!event?.choices.length) return null;
    if (chosen && !event.choices.some(c => c.id === chosen.id)) return null;
    // The decision on screen can come from a saved card. Honour its delta.
    const card = chosen ? { ...event, choices: [chosen] } : event;
    let min = Infinity;
    let max = -Infinity;
    let left = 0;
    for (const choice of card.choices) {
        const next = story.recordDecision(state, card, choice);
        if (next === state || !next.campaign) return null;
        const { progress, outcome } = next.campaign;
        const { meta } = next;
        const rest = outcome === 'active'
            ? bounds({
                ...next,
                meta: { ...meta, currentYear: meta.currentYear + 1, yearsInPower: meta.yearsInPower + 1 },
            })
            : { min: progress, max: progress, left: 0 };
        if (!rest) return null;
        min = Math.min(min, rest.min);
        max = Math.max(max, rest.max);
        left = Math.max(left, rest.left + 1);
    }
    return { min, max, left };
}

function advice(id: CampaignId, status: MandateGuide['status'], remaining: number, left: number): string {
    if (status === 'lost') return 'Bu hedefe süre yetmiyor. Seçmen desteğini koru.';
    if (status === 'kept') return 'Sözün güvende. Şimdi ekonomiyi ve desteği koru.';
    if (remaining === 0) return 'Hedefe ulaştın. Sonraki kararlarda geriye düşme.';
    const more = remaining === story.CAMPAIGNS[id].target ? '' : ' daha';
    const actions: Record<CampaignId, string> = {
        mandate: `aileye${more} kira güvencesi ver`,
        blackout: `mahalleye${more} yedek hat kur`,
        press: `belge${more} doğrulatıp yayımla`,
    };
    const when = left === 1 ? 'Son kararda' : `Kalan ${left} kararda`;
    return `${when} ${remaining.toLocaleString('tr-TR')} ${actions[id]}.`;
}

export function mandateGuide(state: GameState): MandateGuide | null {
    const p = state.campaign;
    if (!p || p.outcome !== 'active') return null;
    const range = bounds(state);
    if (!range) return null;
    const target = story.CAMPAIGNS[p.id].target;
    const remaining = Math.max(0, target - p.progress);
    const status = range.max < target ? 'lost' : range.min >= target ? 'kept' : 'possible';
    return {
        remaining, left: range.left, maxReachable: range.max, status,
        advice: advice(p.id, status, remaining, range.left),
    };
}

export function choiceGuide(state: GameState, choice: EventChoice): ChoiceGuide | null {
    const p = state.campaign;
    if (!p || p.outcome !== 'active') return null;
    const range = bounds(state, choice);
    if (!range) return null;
    const target = story.CAMPAIGNS[p.id].target;
    return {
        total: p.progress + story.campaignDelta(choice),
        closes: range.max < target,
        secures: range.min >= target,
    };
}
