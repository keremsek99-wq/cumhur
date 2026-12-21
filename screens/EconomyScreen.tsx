import React from 'react';
import { Action, Cabinet, Figures, Note, Section, numberTR, percent } from '../components/Cabinet';
import { CentralBankType } from '../engine/types';
import { useGameStore } from '../store/gameStore';

export default function EconomyScreen() {
    const { gameState, changeInterestRate, printMoney, appointGovernor, transferOffshore } = useGameStore();
    if (!gameState) return null;
    const { economy, centralBank, offshore } = gameState;
    const rate = centralBank.interestRate;
    const up = Math.min(5, 50 - rate);
    const down = Math.min(5, rate - 1);
    const independent = centralBank.governorType === CentralBankType.Independent;

    return (
        <Cabinet>
            <Figures values={[
                ['Enflasyon', percent(economy.inflation)],
                ['Bütçe dengesi', percent(economy.budgetBalance)],
                ['Büyüme', percent(economy.gdpGrowthRate)],
                ['İşsizlik', percent(economy.unemployment)],
            ]} />
            <Section title={'Politika faizi · ' + percent(rate)}>
                {up > 0 && <Action move="changeInterestRate" title={'Faizi ' + numberTR(up) + ' puan artır'}
                    detail={'Yeni oran ' + percent(rate + up) + '. Enflasyonu frenler, büyümeyi yavaşlatır.'}
                    run={() => changeInterestRate(up)} />}
                {down > 0 && <Action move="changeInterestRate" title={'Faizi ' + numberTR(down) + ' puan indir'}
                    detail={'Yeni oran ' + percent(rate - down) + '. Büyümeyi destekler, fiyat baskısını artırır.'}
                    run={() => changeInterestRate(-down)} />}
                <Action move="printMoney" title="Para bas" detail="Bütçe dengesi +2,5 puan. Enflasyon baskısı artar."
                    confirm="Rezervler azalabilir. İki yıl yeniden para basamazsın." run={() => printMoney(5)} />
            </Section>
            <Section title="Merkez Bankası">
                <Note>{centralBank.governorName} · {independent ? 'Bağımsız' : 'Hükümete bağlı'}</Note>
                <Action move="appointGovernor"
                    title={independent ? 'Hükümete bağlı başkan ata' : 'Bağımsız başkan ata'}
                    detail={independent ? 'Destek +5 · Dış ilişkiler −5 · İstikrar −3' : 'Dış ilişkiler +3 · İstikrar +2'}
                    confirm="Atama üç yıl boyunca değiştirilemez."
                    run={() => appointGovernor(independent ? CentralBankType.Puppet : CentralBankType.Independent)} />
                <Figures values={[
                    ['Döviz rezervi', numberTR(centralBank.reservesUSD) + ' milyar $'],
                    ['Milli gelir', numberTR(economy.gdp / 1e9) + ' milyar $'],
                    ['Borç / GSYİH', percent(economy.debtToGdpRatio)],
                    ['Dış ticaret dengesi', percent(economy.tradeBalance)],
                ]} />
            </Section>
            <Section title="Gizli hesaplar">
                <Note>{offshore.isUnderInvestigation
                    ? 'Soruşturma sürüyor. Yeni transferler yakalanma riskini artırır.'
                    : 'Yurt dışındaki para kaçış hazırlığını kolaylaştırır. Her transfer soruşturma riski taşır.'}</Note>
                {offshore.accounts.map(account => (
                    <Action key={account.id} move="transferOffshore" title={account.label}
                        detail={numberTR(account.balance) + ' milyon $ · Mevcut risk ' + percent(account.discoveryRisk)}
                        confirm={'10 milyon $ aktarılacak. Yeni risk ' + percent(Math.min(100, account.discoveryRisk + 5)) + '.'}
                        run={() => transferOffshore(account.id, 10)} />
                ))}
            </Section>
        </Cabinet>
    );
}
