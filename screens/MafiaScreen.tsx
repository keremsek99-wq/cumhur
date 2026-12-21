import React, { useState } from 'react';
import { Action, Cabinet, Figures, Folder, Note, Section, numberTR, signed } from '../components/Cabinet';
import { calcAssassinationRisk } from '../engine/hiddenEngine';
import { useGameStore } from '../store/gameStore';

export default function MafiaScreen() {
    const { gameState, makeMafiaDeal, rejectMafiaBoss, exposeMafiaBoss } = useGameStore();
    const [expanded, setExpanded] = useState<string | null>(null);
    if (!gameState) return null;
    const { mafia, political } = gameState;

    return (
        <Cabinet>
            <Figures values={[
                ['Örgüt gücü', numberTR(mafia.globalMafiaPower) + '/100'],
                ['İfşa riski', numberTR(mafia.exposureRisk) + '/100'],
                ['Yolsuzluk', numberTR(political.corruption)],
                ['Suikast riski', numberTR(calcAssassinationRisk(gameState)) + '/100'],
            ]} />
            <Section title="Gizli görüşmeler">
                <Note>Hiçbir teklifi kabul etmek zorunda değilsin. Anlaşmalar kısa vadede kasayı rahatlatır, uzun vadede örgütleri güçlendirir.</Note>
                {mafia.bosses.map(boss => {
                    const status = !boss.alive ? 'Öldü' : boss.imprisoned ? 'Cezaevinde' : 'İlişki ' + signed(boss.relationship);
                    const open = expanded === boss.id;
                    return (
                        <Folder key={boss.id} title={boss.name} meta={boss.title + ' · ' + status}
                            open={open} toggle={() => setExpanded(open ? null : boss.id)}>
                            <Note>{boss.domain} · Güç {numberTR(boss.power)} · {boss.dealsCount} anlaşma</Note>
                            {boss.alive && !boss.imprisoned && <>
                                <Action move="makeMafiaDeal" title="Anlaşmayı kabul et"
                                    detail="Ekonomi +3 · İstikrar +3 · Yolsuzluk +4"
                                    confirm="Bağlantıların açığa çıkma riski artar."
                                    run={() => makeMafiaDeal(boss.id)} />
                                <Action move="rejectMafiaBoss" title="Teklifi açıkça reddet"
                                    detail="Yolsuzluk −3 · İfşa riski −5 · İlişki −20 · İstikrar −1 · Tehdit +5"
                                    run={() => rejectMafiaBoss(boss.id)} />
                                <Action move="exposeMafiaBoss" title="Delilleri savcılığa ver"
                                    detail="Destek +10 · Yolsuzluk −5 · Tehdit +12"
                                    confirm="Bu kişi cezaevine girecek. Görüşme olanağı ortadan kalkacak."
                                    run={() => exposeMafiaBoss(boss.id)} />
                            </>}
                        </Folder>
                    );
                })}
            </Section>
        </Cabinet>
    );
}
