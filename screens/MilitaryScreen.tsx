import React from 'react';
import { Action, Cabinet, Figures, Note, Section, numberTR, percent } from '../components/Cabinet';
import { calcCoupRisk } from '../engine/riskEngine';
import { useGameStore } from '../store/gameStore';

export default function MilitaryScreen() {
    const { gameState, changeMilitarySpending, launchOperation } = useGameStore();
    if (!gameState) return null;
    const { military, political, economy } = gameState;
    const spending = economy.militarySpending;
    const increase = Math.min(3, 30 - spending);
    const decrease = Math.min(3, spending);

    return (
        <Cabinet>
            <Figures values={[
                ['Ordu bağlılığı', numberTR(political.militaryLoyalty) + '/100'],
                ['Darbe riski', numberTR(calcCoupRisk(gameState)) + '/100'],
                ['Ordu gücü', numberTR(military.armyStrength) + '/100'],
                ['Bütçe dengesi', percent(economy.budgetBalance)],
            ]} />
            <Section title={'Savunma payı · ' + percent(spending)}>
                {increase > 0 && <Action move="changeMilitarySpending" title={'Payı ' + numberTR(increase) + ' puan artır'}
                    detail={'Ordu gücü +' + numberTR(increase * 2) + ' · Bütçe −' + numberTR(increase * 0.5)}
                    run={() => changeMilitarySpending(increase)} />}
                {decrease > 0 && <Action move="changeMilitarySpending" title={'Payı ' + numberTR(decrease) + ' puan azalt'}
                    detail={'Ordu gücü −' + numberTR(decrease * 2) + ' · Bütçe +' + numberTR(decrease * 0.5)}
                    run={() => changeMilitarySpending(-decrease)} />}
            </Section>
            <Section title="Operasyon emri">
                <Action move="launchOperation" title="Sınır operasyonu" detail="Destek +5 · Bağlılık +5 · Dış ilişkiler −5"
                    confirm="Asker kaybı yaşanabilir. Emir geri alınamaz." run={() => launchOperation('border')} />
                <Action move="launchOperation" title="İç güvenlik operasyonu" detail="İstikrar +5 · Destek −3"
                    confirm="Asker kaybı yaşanabilir. Emir geri alınamaz." run={() => launchOperation('internal')} />
                <Note>{military.completedOperations} operasyon · {military.totalCasualties} asker kaybı</Note>
            </Section>
            {military.activeWars.map(war => (
                <Section key={war.id} title={war.opponentName + ' · ' + war.startYear}>
                    <Figures values={[
                        ['Askerî üstünlük', numberTR(war.militaryAdvantage)],
                        ['Kayıp', war.turkishCasualties],
                        ['Halkın desteği', percent(war.publicOpinion)],
                        ['Dış baskı', numberTR(war.internationalPressure)],
                    ]} />
                </Section>
            ))}
        </Cabinet>
    );
}
