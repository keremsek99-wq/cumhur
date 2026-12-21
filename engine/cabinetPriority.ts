import { AP_COSTS, type GameState } from './types';
import { BALANCE } from './balanceConfig';
import { calcElectionScore } from './electionEngine';
import { calcAssassinationRisk } from './hiddenEngine';
import { isStaleOffer } from './letterEngine';
import { calcCoupRisk } from './riskEngine';

export type Office = 'letters' | 'economy' | 'public' | 'military' | 'diplomacy' | 'mafia' | 'profile';
type Priority = { office: Office; title: string; detail: string; cost: number };

// Only point at a move that is possible this year. Reading an old or expired
// offer must not keep the inbox ahead of actionable policy decisions.
export function cabinetPriority(state: GameState): Priority | null {
    const { actionPoints: ap, political, economy, centralBank, history } = state;
    const can = (id: string) => ap.current >= AP_COSTS[id] && !(ap.cooldowns[id] > 0);
    const replies = state.letters.inbox.filter(l => !l.isReplied && l.options.length && !isStaleOffer(state, l));
    const mail: Priority | null = replies.length ? {
        office: 'letters', title: replies.length + ' mektup yanıt bekliyor', cost: 0,
        detail: 'Yanıtların ülkelerle ilişkilerini değiştirebilir.',
    } : null;
    if (ap.current === 0) return mail;

    if (state.public.activeProtests.some(p => p.isActive) && can('negotiateProtest')) {
        return { office: 'public', title: 'Meydan doldu', cost: AP_COSTS.negotiateProtest,
            detail: 'Temsilcilerle görüşmek desteği artırır, bütçeyi zorlar.' };
    }
    if (calcCoupRisk(state) > BALANCE.coup.attemptThreshold && economy.militarySpending < 30 &&
        political.militaryLoyalty < 100 && can('changeMilitarySpending')) {
        return { office: 'military', title: 'Darbe riski var', cost: AP_COSTS.changeMilitarySpending,
            detail: 'Savunmaya daha fazla pay ayırmak ordunun bağlılığını artırır.' };
    }
    if (calcAssassinationRisk(state) >= 4 && state.settings.intelligenceFunding !== 'high' &&
        can('changeIntelligenceFunding')) {
        return { office: 'profile', title: 'Koruma ekibinden uyarı', cost: AP_COSTS.changeIntelligenceFunding,
            detail: 'İstihbarat bütçesini artırırsan ekibin zamanla güçlenir.' };
    }
    const social = economy.socialSpending < 25 && can('changeSocialSpending') && political.publicSupport < 100;
    const closeVote = state.meta.nextElectionYear - state.meta.currentYear <= 1 &&
        calcElectionScore(state) < BALANCE.election.winThreshold;
    if (social && (political.publicSupport < 45 || closeVote)) {
        return { office: 'public', title: closeVote ? 'Sandıkta geridesin' : 'Halk desteğin düşük',
            cost: AP_COSTS.changeSocialSpending,
            detail: 'Sosyal harcamaları artırmak destek getirir, bütçeden pay götürür.' };
    }
    const previous = history.economyHistory[history.economyHistory.length - 1];
    const decline = Math.round(previous - economy.score);
    if (can('changeInterestRate') && decline >= 4 && state.meta.yearsInPower > 0 && centralBank.interestRate > 1) {
        return { office: 'economy', title: 'Ekonomi ' + decline + ' puan geriledi', cost: AP_COSTS.changeInterestRate,
            detail: 'Faiz indirimi büyümeyi destekler ama enflasyonu körükleyebilir.' };
    }
    if (state.diplomacy.countries.some(c => c.hasSanctions) && can('imposeSanctions')) {
        return { office: 'diplomacy', title: 'Yaptırımlar ticareti daraltıyor', cost: AP_COSTS.imposeSanctions,
            detail: 'Yaptırımı kaldırmak ticareti canlandırır, içeride destek kaybettirir.' };
    }
    if (mail && replies.some(l => !l.isRead)) return mail;
    if (economy.inflation > BALANCE.election.inflationPenaltyThreshold && centralBank.interestRate < 50 &&
        can('changeInterestRate')) {
        return { office: 'economy', title: 'Enflasyon oy kaybettiriyor', cost: AP_COSTS.changeInterestRate,
            detail: 'Faiz artışı fiyatları frenleyebilir. Etkisini gelecek yıl görürsün.' };
    }
    return mail;
}
