import React, { useState } from 'react';
import { Action, Cabinet, Figures, Folder, Note, Section, numberTR, signed } from '../components/Cabinet';
import { useGameStore } from '../store/gameStore';

export default function DiplomacyScreen() {
    const { gameState, improveRelation, signTradeAgreement, imposeSanctions } = useGameStore();
    const [expanded, setExpanded] = useState<string | null>(null);
    if (!gameState) return null;
    const { diplomacy, political } = gameState;

    return (
        <Cabinet>
            <Figures values={[
                ['Dış ilişkiler', numberTR(political.foreignRelations) + '/100'],
                ['Yaptırım', diplomacy.countries.filter(c => c.hasSanctions).length],
                ['NATO itibarı', numberTR(diplomacy.natoStanding)],
                ['BM itibarı', numberTR(diplomacy.unReputation)],
            ]} />
            <Section title="Ülke dosyaları">
                <Note>İlişki puanı −100 ile +100 arasında değişir. Her yıl tek bir ülkeye ziyaret yapabilirsin.</Note>
                {diplomacy.countries.map(country => {
                    const { countryId, relation, hasSanctions, hasTradeAgreement, isAtWar } = country;
                    const tags = ['İlişki ' + signed(relation), isAtWar && 'Savaş', hasSanctions && 'Yaptırım',
                        country.hasAlliance && 'Müttefik', hasTradeAgreement && !hasSanctions && 'Anlaşma'];
                    const open = countryId === expanded;
                    return (
                        <Folder key={countryId} title={country.name} meta={tags.filter(Boolean).join(' · ')}
                            open={open} toggle={() => setExpanded(open ? null : countryId)}>
                            <Note>Ticaret hacmi {numberTR(country.tradeVolume)} milyar $</Note>
                            <Action move="improveRelation" title="Resmî ziyarette bulun"
                                unavailable={relation >= 100 ? 'İlişki en yüksek düzeyde' : undefined}
                                detail="İlişki +10 · Dış ilişkiler +2" run={() => improveRelation(countryId)} />
                            {!hasTradeAgreement && !hasSanctions && !isAtWar &&
                                <Action move="signTradeAgreement" title="Ticaret anlaşması imzala"
                                    detail="İlişki +10 · Ticaret hacmi %30 artar."
                                    run={() => signTradeAgreement(countryId)} />}
                            <Action move="imposeSanctions"
                                title={hasSanctions ? 'Yaptırımı kaldır' : 'Yaptırım uygula'}
                                detail={hasSanctions ? 'Destek −4 · İlişki +10 · Ticaret hacmi iki katına çıkar.'
                                    : 'Destek +4 · İlişki −20 · Ticaret hacmi yarıya iner.'}
                                confirm={hasSanctions ? 'İçeride destek kaybetmeyi göze alıyor musun?'
                                    : 'Yaptırım sürdükçe her yıl ekonomi ve dış ilişkiler zarar görür.'}
                                run={() => imposeSanctions(countryId)} />
                        </Folder>
                    );
                })}
            </Section>
        </Cabinet>
    );
}
