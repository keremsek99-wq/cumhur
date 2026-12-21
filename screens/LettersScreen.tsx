import React, { useState } from 'react';
import { Action, Cabinet, Folder, Note, Section, signed } from '../components/Cabinet';
import { METRIC_TR } from '../components/theme';
import { isStaleOffer } from '../engine/letterEngine';
import { useGameStore } from '../store/gameStore';

export default function LettersScreen() {
    const [expanded, setExpanded] = useState<string | null>(null);
    const { gameState, markLetterRead, replyToLetter } = useGameStore();
    if (!gameState) return null;
    const letters = [...gameState.letters.inbox, ...gameState.letters.archived]
        .sort((a, b) => b.year - a.year);
    const available = letters.filter(l => !l.isReplied && !isStaleOffer(gameState, l) &&
        gameState.letters.inbox.includes(l));
    const closed = letters.filter(l => !available.includes(l));

    return (
        <Cabinet letters>
            <Note>{available.length ? 'Yanıtlar aksiyon puanı harcamaz. Her mektuba bir kez yanıt verebilirsin.'
                : 'Yanıt bekleyen mektup yok.'}</Note>
            {[available, closed].map((group, i) => group.length > 0 && (
                <Section key={i} title={(i === 0 ? 'Gelenler' : 'Arşiv') + ' · ' + group.length}>
                    {group.map(letter => {
                        const open = expanded === letter.id;
                        const unread = !letter.isRead && gameState.letters.inbox.includes(letter);
                        const status = letter.isReplied ? 'Yanıtlandı' : i === 1 ? 'Kapandı' : unread ? 'Yeni' : 'Okundu';
                        return (
                            <Folder key={letter.id} title={letter.title} unread={unread}
                                meta={[letter.fromCountryName, letter.year, status].join(' · ')}
                                open={open} toggle={() => {
                                    setExpanded(open ? null : letter.id);
                                    if (unread && !open) markLetterRead(letter.id);
                                }}>
                                <Note>{letter.content}</Note>
                                {i === 0 && letter.options.map(option => {
                                    const impact = Object.entries(option.effects)
                                        .map(([key, value]) => (METRIC_TR[key] || key) + ' ' + signed(value)).join(' · ');
                                    return (
                                        <Action key={option.id} title={option.label}
                                            detail={impact || option.description || 'Gösterge değişmez.'}
                                            run={() => {
                                                setExpanded(null);
                                                replyToLetter(letter.id, option.id);
                                            }} />
                                    );
                                })}
                                {i === 1 && !letter.isReplied && <Note>Bu teklif artık geçerli değil.</Note>}
                            </Folder>
                        );
                    })}
                </Section>
            ))}
        </Cabinet>
    );
}
