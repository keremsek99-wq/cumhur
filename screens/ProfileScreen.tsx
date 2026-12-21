import React from 'react';
import { Action, Cabinet, Figures, Note, Section, numberTR, percent } from '../components/Cabinet';
import { calcEscapeChance, calcInterpolRisk, calcPreparationLevel, getBestEscapeCountry } from '../engine/escapeEngine';
import { calcAssassinationRisk } from '../engine/hiddenEngine';
import { useGameStore } from '../store/gameStore';

const budgets = [
    ['low', 'Düşük', 'Ek maliyet yok · Her yıl güç −1'],
    ['medium', 'Orta', 'Yıllık maliyet 1 puan · Güç korunur'],
    ['high', 'Yüksek', 'Yıllık maliyet 3 puan · Her yıl güç +2'],
] as const;

export default function ProfileScreen() {
    const { gameState, prepareEscape, executeEscape, changeIntelligenceFunding } = useGameStore();
    if (!gameState) return null;
    const { meta, hidden, crisisLog, settings, offshore, escapePlan } = gameState;
    const destination = getBestEscapeCountry(gameState);
    const preparation = calcPreparationLevel(gameState);
    const chance = calcEscapeChance(gameState);
    const funding = settings.intelligenceFunding;
    const canFlee = destination.country !== 'none' && preparation >= 50;

    return (
        <Cabinet>
            <Section title={meta.playerName}>
                <Note>{meta.termNumber}. dönem · {meta.yearsInPower} yıl görevde · Seçim {meta.nextElectionYear}</Note>
                <Figures values={[
                    ['Suikast riski', numberTR(calcAssassinationRisk(gameState)) + '/100'],
                    ['Derin devlet baskısı', numberTR(hidden.deepStatePressure) + '/100'],
                    ['İstihbarat gücü', numberTR(hidden.intelligencePower)],
                    ['Bütçe dengesi', percent(gameState.economy.budgetBalance)],
                ]} />
            </Section>
            <Section title="İstihbarat bütçesi">
                {budgets.map(([id, label, detail]) => id === funding ? (
                    <Note key={id}>Mevcut düzey · {label}{"\n"}{detail}</Note>
                ) : (
                    <Action key={id} move="changeIntelligenceFunding" title={label + ' bütçeye geç'}
                        detail={detail} run={() => changeIntelligenceFunding(id)} />
                ))}
            </Section>
            <Section title="Kaçış planı">
                <Figures values={[
                    ['Hedef ülke', destination.label],
                    ['Başarı olasılığı', percent(chance)],
                    ['Hazırlık', percent(preparation)],
                    ['Interpol riski', numberTR(calcInterpolRisk(gameState)) + '/100'],
                ]} />
                <Note>Yurt dışında {numberTR(offshore.accounts.reduce((total, account) => total + account.balance, 0))} milyon $ var.</Note>
                {preparation < 100 && escapePlan.preparationLevel < 100 &&
                    <Action move="prepareEscape" title="Kaçış rotasını hazırla"
                        detail="Hazırlık +25 puan. Kaçmak için en az %50 hazırlık gerekir."
                        run={prepareEscape} />}
                {destination.country === 'none' && <Note>Henüz sığınabileceğin bir ülke yok. Dış ilişkilerini iyileştir.</Note>}
                {canFlee && <Action title="Ülkeyi terk et" detail="Başarılı olsan da olmasan da görevin sona erer."
                    confirm={'Hedef ' + destination.label + '. Başarı olasılığı ' + percent(chance) + '. Bu kararı geri alamazsın.'}
                    run={executeEscape} />}
            </Section>
            <Section title="Görev kaydı">
                <Figures values={[
                    ['Darbe girişimi', crisisLog.coupAttempts],
                    ['Suikast girişimi', crisisLog.assassinationAttempts],
                    ['Bastırılan protesto', crisisLog.protestsSuppressed],
                    ['Mafya anlaşması', hidden.totalMafiaDeals],
                ]} />
            </Section>
        </Cabinet>
    );
}
