import React from 'react';
import { Action, Cabinet, Figures, Note, Section, numberTR, percent } from '../components/Cabinet';
import { calcRevolutionRisk } from '../engine/riskEngine';
import { useGameStore } from '../store/gameStore';

export default function PublicScreen() {
    const { gameState, negotiateProtest, suppressProtest, changeSocialSpending, togglePressFreedom } = useGameStore();
    if (!gameState) return null;
    const { political, economy } = gameState;
    const protests = gameState.public.activeProtests.filter(p => p.isActive);
    const free = gameState.public.pressFreedom > 50;
    const spending = economy.socialSpending;
    const increase = Math.min(2, 25 - spending);
    const decrease = Math.min(2, spending);

    return (
        <Cabinet>
            <Figures values={[
                ['Halk desteği', percent(political.publicSupport)],
                ['Ayaklanma riski', numberTR(calcRevolutionRisk(gameState)) + '/100'],
                ['İstikrar', numberTR(political.stability)],
                ['Bütçe dengesi', percent(economy.budgetBalance)],
            ]} />
            {protests.map(p => (
                <Section key={p.id} title={p.title}>
                    <Note>{p.participants.toLocaleString('tr-TR')} kişi · {p.reason}</Note>
                    <Note>Gösteri sonraki yıla taşar ve destek %35’in altında kalırsa ayaklanma riski artar.</Note>
                    <Action move="negotiateProtest" title="Temsilcilerle görüş" detail="Destek +3 · İstikrar +2 · Bütçe −2"
                        run={() => negotiateProtest(p.id)} />
                    <Action move="suppressProtest" title="Gösteriyi dağıt" detail="İstikrar +5 · Destek −5 · Dış ilişkiler −3"
                        confirm="Müdahale halkın tepkisini artırabilir." run={() => suppressProtest(p.id)} />
                </Section>
            ))}
            <Section title={'Sosyal harcama · ' + percent(spending)}>
                {increase > 0 && <Action move="changeSocialSpending" title={'Payı ' + numberTR(increase) + ' puan artır'}
                    detail={'Destek +' + numberTR(increase * 1.5) + ' · Bütçe −' + numberTR(increase * 0.4)}
                    run={() => changeSocialSpending(increase)} />}
                {decrease > 0 && <Action move="changeSocialSpending" title={'Payı ' + numberTR(decrease) + ' puan azalt'}
                    detail={'Destek −' + numberTR(decrease * 1.5) + ' · Bütçe +' + numberTR(decrease * 0.4)}
                    run={() => changeSocialSpending(-decrease)} />}
            </Section>
            <Section title={'Basın özgürlüğü · ' + numberTR(gameState.public.pressFreedom) + '/100'}>
                <Action move="togglePressFreedom"
                    title={free ? 'Yayın kısıtlaması getir' : 'Kısıtlamaları kaldır'}
                    detail={free ? 'Medya kontrolü +15 · Destek −5 · Dış ilişkiler −8'
                        : 'Medya kontrolü −15 · Destek +5 · Dış ilişkiler +8'}
                    run={togglePressFreedom} />
            </Section>
        </Cabinet>
    );
}
