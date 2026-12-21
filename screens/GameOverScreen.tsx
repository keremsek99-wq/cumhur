import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { c, serif } from '../components/Print';
import { Portrait } from '../components/StoryArt';
import { backstage } from '../engine/backstage';
import { BALANCE } from '../engine/balanceConfig';
import { secondTerm } from '../engine/secondTerm';
import { privateSummary } from '../engine/privateLife';
import { calcCorruptionScandalImpact, calcEconomicPerformance, calcElectionScore, calcInstabilityPenalty, rivalPressure } from '../engine/electionEngine';
import { awards } from '../engine/legacy';
import { CAMPAIGNS, openingChoices } from '../engine/campaign';
import { calcFinalScore } from '../engine/gameLoop';
import { EndingType, type ElectionResult, type GameState } from '../engine/types';
import { hapticTap } from '../services/hapticManager';
import { useGameStore } from '../store/gameStore';
import { usePremiumStore } from '../store/premiumStore';

type Article = [headline: string, copy: string];

const frontPage: Record<EndingType, Article> = {
    [EndingType.PeacefulTransfer]: ['İktidar el değiştirdi', 'Anahtarı yeni başkana bıraktın. Bu gece eve korumasız dönüyorsun.'],
    [EndingType.TheReformer]: ['Reformlar kalıcı oldu', 'Sabah senin imzan olmadan da işler yürüdü.'],
    [EndingType.EternalPresident]: ['Bir kuşak, tek başkan', 'İlk gününde doğanlar artık sandığa gidiyor. Pusulada hâlâ senin adın var.'],
    [EndingType.MilitaryCoup]: ['Yönetim orduda', 'Televizyonda son konuşmanı bir bildiri kesti. Stüdyoya bu kez generaller girdi.'],
    [EndingType.PeoplesRevolution]: ['Meydan kazandı', 'Son talimatını kimse uygulamadı. Kalabalık, sarayın kapılarını açtı.'],
    [EndingType.EconomicCollapse]: ['Hazine boşaldı', 'Kepenkler bir daha açılmadı. Son kabine toplantısında masaya tek bir dosya geldi. İstifa.'],
    [EndingType.MafiaState]: ['Devleti çeteler yönetiyor', 'İhaleyi alan da soruşturmayı kapatan da aynı masada. Sana oturacak yer bırakmadılar.'],
    [EndingType.DeepStatePuppet]: ['İmza senin, karar başkasının', 'Sabah dosyaları artık kapalı zarfla geliyor. İçinde tek bir seçenek var.'],
    [EndingType.Exile]: ['Sürgün başladı', 'Yeni başkanın ilk konuşmasını başka bir ülkeden izliyorsun.'],
    [EndingType.Prison]: ['Saraydan cezaevine', 'Duruşma bitti. Bir zamanlar imzaladığın evraklar bugün aleyhine delil oldu.'],
    [EndingType.Assassinated]: ['Yayın kesildi', 'Saldırıdan sağ çıkamadın. Bütün kanallar sabaha kadar aynı arşiv görüntülerini yayınladı.'],
    [EndingType.Escaped]: ['Son uçak kalktı', 'Pencereden başkentin ışıklarına baktın. İlk kez dönüş bileti almadın.'],
    [EndingType.WarDefeat]: ['Cephe düştü', 'Ateşkes metnini masaya bıraktılar. İmzayı atacak kişi artık sen değilsin.'],
};

const decimal = (n: number) => n.toFixed(1).replace('.', ',');
const integer = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 0 });
const lastValue = (values: number[], fallback: number) => values[values.length - 1] ?? fallback;

function retryLabel(year: number) {
    // Five-year terms in this calendar start in 2029, 2034, 2039, etc.
    if (year % 10 === 9) return year + '’dan tekrar dene';
    if (year % 10 === 4) return year + '’ten tekrar dene';
    return year + ' yılına dön';
}

function voteLine(vote: ElectionResult) {
    // result.margin measures the gap to the threshold, not the other candidate.
    const lead = Math.abs(2 * vote.score - 100);
    if (!lead) return 'Oylar eşit. %50 ile kazandın.';
    return decimal(lead) + ' puan farkla ' + (vote.won ? 'kazandın.' : 'kaybettin.');
}

function ballotReason(state: GameState, vote: ElectionResult) {
    const rules = BALANCE.election;
    if (vote.fraudDiscovered) return 'Hile ortaya çıktı. Seçim cezan ' + rules.fraudDiscoveryPenalty + ' puandı.';
    if (vote.fraudUsed) return vote.won ? 'Müdahale oy oranını yükseltti.' : 'Sayıma müdahale bile çoğunluk getirmedi.';
    const pressure = rivalPressure({ ...state, meta: { ...state.meta, nextElectionYear: vote.year } });
    if (pressure > 0) {
        const arc = secondTerm(state.campaign);
        const credit = arc && vote.year === arc.start + 3 ? arc.trust * rules.rival.perTrust : 0;
        return 'Nehir Sarp sana ' + decimal(pressure) + ' puan kaybettirdi.' +
            (credit ? ' Güven kazanmasaydın ' + credit + ' puan daha kaybederdin.' : '');
    }
    // finishGame has appended this year. The election engine adds it itself.
    const beforeCount = {
        ...state, history: { ...state.history, economyHistory: state.history.economyHistory.slice(0, -1) },
    };
    const economy = calcEconomicPerformance(beforeCount);
    const scandal = calcCorruptionScandalImpact(state) * rules.corruptionScandalWeight;
    const instability = calcInstabilityPenalty(state) * rules.instabilityPenaltyWeight;
    const drag = Math.max(scandal, instability);
    if (!vote.won && drag >= 0.1 && vote.score + drag >= rules.winThreshold) {
        return (scandal >= instability ? 'Yolsuzluk' : 'İstikrarsızlık') + ' sana ' + decimal(drag) +
            ' puan kaybettirdi. Kazanmak için ' + decimal(rules.winThreshold - vote.score) + ' puan eksikti.';
    }
    if (vote.won) return 'Ekonominin sandıktaki katkısı ' + decimal(economy * rules.economicPerformanceWeight) + ' puandı.';
    const support = state.political.publicSupport;
    const needed = Math.round((rules.winThreshold - vote.score) / rules.supportWeight);
    // Test against the actual election formula, including rounding at the threshold.
    for (const gain of [Math.max(1, needed), needed + 1]) {
        if (support + gain > 100) continue;
        const score = calcElectionScore({ ...beforeCount, political: { ...state.political, publicSupport: support + gain } });
        if (score >= rules.winThreshold) {
            return 'Halk desteğin ' + integer(support) + '/100. Diğer koşullar aynı kalsaydı ' + gain + ' puan daha destek yeterdi.';
        }
    }
    return 'Ekonomi karnen ' + integer(economy) + '/100. Yolsuzluk ve istikrarsızlık ' + decimal(scandal + instability) + ' puan götürdü.';
}

function diagnosis(state: GameState, ending: EndingType | undefined, vote?: ElectionResult) {
    const { political, hidden, history, meta } = state;
    switch (ending) {
        case EndingType.TheReformer:
            return 'Ekonomi ' + integer(lastValue(history.economyHistory, state.economy.score)) +
                ', istikrar ' + integer(lastValue(history.stabilityHistory, political.stability)) +
                ', yolsuzluk ' + integer(lastValue(history.corruptionHistory, political.corruption)) +
                '. Üç reform koşulunu da sağladın.';
        case EndingType.EternalPresident:
            return meta.yearsInPower >= BALANCE.constants.maxYears ? 'Oyundaki son yılı da görevde tamamladın.'
                : 'İstikrarı ' + integer(political.stability) + ' puanda tutarak ' + meta.yearsInPower + ' yılı doldurdun.';
        case EndingType.EconomicCollapse:
            return 'Ekonomi ' + state.crisisLog.economicCrises + ' yıl üst üste ' + BALANCE.constants.economicCollapseThreshold + ' puanın altında kaldı.';
        case EndingType.MafiaState: return 'Yeraltı örgütlerinin gücü ' + integer(hidden.mafiaPower) + '/100 düzeyine çıktı.';
        case EndingType.DeepStatePuppet: return 'Derin devlet baskısı ' + integer(hidden.deepStatePressure) + '/100 düzeyine çıktı.';
        case EndingType.Prison: return 'Yolsuzluk ' + integer(political.corruption) + '/100. Seçimden sonra yargılandın.';
        case EndingType.MilitaryCoup: return vote && !vote.won ? 'Sonucu değiştirmek için çağırdığın ordu yönetime el koydu.'
            : 'Ordu sadakati ' + integer(political.militaryLoyalty) + '/100. Darbeyi durduramadın.';
        case EndingType.PeoplesRevolution: return 'Halk desteğin ' + integer(political.publicSupport) + '/100. Meydanı yatıştıramadın.';
        case EndingType.PeacefulTransfer: if (!vote) return 'Meydandaki kalabalığa istifanı açıkladın.'; break;
    }
    return vote ? ballotReason(state, vote) : null;
}

function Report({ state }: { state: GameState }) {
    const { history, political, eventHistory, campaign, elections } = state;
    const metrics = [
        { title: 'Halk desteği', from: history.supportHistory[0], to: lastValue(history.supportHistory, political.publicSupport) },
        { title: 'Ekonomi', from: history.economyHistory[0], to: lastValue(history.economyHistory, state.economy.score) },
        { title: 'İstikrar', from: history.stabilityHistory[0], to: lastValue(history.stabilityHistory, political.stability) },
        { title: 'Yolsuzluk', from: history.corruptionHistory[0], to: lastValue(history.corruptionHistory, political.corruption), inverse: true },
    ];
    const badges = awards(state).map(a => a.title);

    return (
        <View style={s.report}>
            <Text style={s.label}>İLK GÜNDEN BUGÜNE</Text>
            {metrics.map(({ title, from, to, inverse }) => {
                const start = Math.round(from ?? to);
                const finish = Math.round(to);
                const change = (finish - start) * (inverse ? -1 : 1);
                return (
                    <View key={title} style={s.row}>
                        <Text style={s.body}>{title}</Text>
                        <Text style={[s.value, change !== 0 && { color: change > 0 ? green : '#FFA68F' }]}>
                            {start} → {finish}
                        </Text>
                    </View>
                );
            })}
            {elections.length > 0 && <Text style={s.label}>SANDIK GEÇMİŞİ</Text>}
            {elections.map(vote => (
                <View key={vote.year} style={s.row}>
                    <Text style={s.body}>{vote.year}  ·  %{decimal(vote.score)}</Text>
                    <Text style={[s.value, {color: vote.won ? c.green : c.red}]}>{voteLine(vote)}</Text>
                </View>
            ))}
            {badges.length > 0 && (
                <>
                    <Text style={s.label}>BAŞARILAR</Text>
                    <Text style={s.body}>{badges.join('  ·  ')}</Text>
                </>
            )}
            {eventHistory.length > 0 && <Text style={s.label}>KARAR DEFTERİ</Text>}
            {eventHistory.slice().reverse().map((event, index) => {
                const entry = campaign?.journal.find(item => item.year === event.year && item.eventId === event.eventId);
                const source = entry && state.backstage?.find(visit =>
                    entry.eventId === 'voice_' + campaign?.id + '_' + visit.term * 5 &&
                    entry.choiceId === 'backstage_' + visit.person);
                return (
                    <View key={event.year + '-' + index} style={s.event}>
                        <Text style={s.date}>{event.year}  /  {event.title}</Text>
                        <Text style={s.choice}>{event.chosenLabel}</Text>
                        {source && <Text style={[s.date, {color: green}]}>
                            {source.year}  ·  {source.person} ile görüştün, önerisini yayında kullandın.
                        </Text>}
                        {entry?.consequence && <Text style={s.body}>{entry.consequence}</Text>}
                    </View>
                );
            })}
        </View>
    );
}

export default function GameOverScreen({onScenarios}: {onScenarios: () => void}) {
    const { gameState, turnResult, finalScore, startNewGame, resetGame, termStart, replayTerm, saveError } = useGameStore();
    const archive = usePremiumStore(store => store.hasArchive);
    const compact = useWindowDimensions().width < 360;
    const [expanded, setExpanded] = useState(false);
    const [sharing, setSharing] = useState(false);
    if (!gameState) return null;
    const { meta, campaign, elections } = gameState;
    const ending = meta.endingType ?? turnResult?.ending ?? undefined;
    const [headline, copy] = ending ? frontPage[ending] : ['Dönem kapandı', 'Son dosya da arşive kaldırıldı.'];
    const vote = elections.find(e => e.year === meta.currentYear);
    const analysis = diagnosis(gameState, ending, vote);
    const personal = privateSummary(gameState);
    const score = finalScore ?? (ending ? calcFinalScore(gameState, ending) : 0);
    const wins = elections.filter(e => e.won).length;
    const spec = campaign && CAMPAIGNS[campaign.id];
    const arc = secondTerm(campaign);
    const pledge = campaign?.outcome === 'kept' ? 'Sözünü tuttun'
        : campaign?.outcome === 'broken' ? 'Sözünü tutamadın' : 'Sözün yarım kaldı';
    const replayId = campaign && (campaign.id === 'mandate' || archive) ? campaign.id : 'mandate';
    const checkpoint = saveError ? null : termStart?.state;
    const meeting = checkpoint && backstage(checkpoint);
    const chooseAgain = meeting && gameState.backstage?.some(visit => visit.term === meeting.term);
    const first = campaign?.journal[0];
    const alternative = first?.eventId === 'campaign_' + replayId + '_0' && campaign?.id === replayId
        ? openingChoices(replayId).find(option => option.id !== first.choiceId) : null;
    const person = campaign?.id === 'press' ? 'Selin' : campaign?.id === 'blackout' ? 'Cem' : arc ? 'Sevim' : 'Duru';
    const tenure = meta.yearsInPower === 0 ? 'İlk yıl' : meta.yearsInPower + ' yıl görevde';
    const result = `${score}/100 puan · ${tenure} · ${wins} seçim zaferi`;

    const share = async () => {
        hapticTap();
        setSharing(true);
        try {
            // The score is shareable without disclosing the name typed during onboarding.
            await Share.share({ message: [
                'Cumhur  /  ' + meta.currentYear,
                headline,
                spec && campaign ? `${spec.title} · ${campaign.progress}/${spec.target} ${spec.unit}` : '',
                arc?.legacy ? arc.title + " · " + arc.legacy : "",
                result,
            ].filter(Boolean).join('\n') });
        } catch {
            Alert.alert('Paylaşım açılamadı', 'Tekrar deneyebilirsin.');
        } finally {
            setSharing(false);
        }
    };
    const replay = (alternativeId?: string) => {
        const previous = useGameStore.getState();
        if (previous.phase !== 'gameOver' || previous.gameState !== gameState) return;
        hapticTap();
        startNewGame(meta.difficulty, meta.playerName, meta.partyId, meta.advisorIds, replayId);
        if (!alternativeId) return;
        const next = useGameStore.getState();
        const event = next.currentEvent;
        if (next.phase !== 'event' || !event || event.id !== first?.eventId) return;
        const index = event.choices.findIndex(choice => choice.id === alternativeId);
        if (index >= 0) next.makeDecision(index);
    };
    const retry = () => {
        const live = useGameStore.getState();
        if (live.phase !== 'gameOver' || live.gameState !== gameState || live.saveError || live.termStart !== termStart) return;
        hapticTap();
        void replayTerm();
    };

    return (
        <ScrollView style={s.page} contentContainerStyle={[s.layout, compact && s.compact]}>
            <View style={s.row}>
                <Text style={s.label}>DÖNEM SONU</Text>
                <Text style={s.date}>{meta.yearsInPower > 1 && (meta.currentYear - meta.yearsInPower + 1) + ' – '}{meta.currentYear}</Text>
            </View>
            <View style={[s.paper, compact && s.compact]}>
                <View style={s.nameplate}>
                    <Text style={s.name}>{meta.playerName}</Text>
                    <Text style={s.score}>{score}/100</Text>
                </View>
                <Text style={[s.headline, compact && s.smallHeadline]} accessibilityRole="header">{headline}</Text>
                <Text style={s.copy}>{copy}</Text>
                {vote && (
                    <View style={s.poll}>
                        <View style={s.row}>
                            <Text style={[s.percent, { color: vote.won ? '#126455' : c.stamp }]}>%{decimal(vote.score)}</Text>
                            <Text style={s.margin}>{voteLine(vote)}</Text>
                        </View>
                        <View style={s.track} accessible={false}>
                            <View style={[s.fill, { width: `${vote.score}%` }]} />
                            <View style={s.midpoint} />
                        </View>
                    </View>
                )}
                {analysis && <Text style={s.reason}>{analysis}</Text>}
                <Text style={s.summary}>{tenure}  ·  {wins} seçim zaferi</Text>
            </View>
            {campaign && spec && (
                <View style={s.pledge}>
                    <Portrait who={person} size={compact ? 46 : 56} />
                    <View style={s.pledgeCopy}>
                        <Text style={s.date}>{person}  ·  {integer(campaign.progress)} / {integer(spec.target)} {spec.unit}</Text>
                        <Text style={[s.choice, { color: campaign.outcome === 'kept' ? c.green : c.gold }]}>{pledge}</Text>
                        {arc?.legacy && <Text style={s.date}>{arc.legacy}</Text>}
                    </View>
                </View>
            )}
            {personal && <Text style={s.personal}>{personal}</Text>}
            {checkpoint && (
                <Pressable accessibilityRole="button" testID="retry-term" onPress={retry}
                    style={({ pressed }) => [s.play, pressed && s.pressed]}>
                    <Text style={s.playText}>{retryLabel(checkpoint.meta.currentYear)}</Text>
                    <Text style={s.hook}>Bu sonuç arşivde kalır.{meeting?.canMeet
                        ? chooseAgain ? ' Kuliste başka biriyle görüşebilirsin.' : ' Kuliste bir görüşme yapabilirsin.'
                        : ''}</Text>
                </Pressable>
            )}
            {alternative && (
                <Pressable accessibilityRole="button" testID="alternate-opening" onPress={() => replay(alternative.id)}
                    accessibilityHint="Yeni oyunda bu ilk kararı uygular ve sonucunu gösterir."
                    style={({ pressed }) => [s.play, checkpoint && s.secondary, pressed && s.pressed]}>
                    <Text style={[s.hook, checkpoint && s.secondaryCopy]}>Bu kararla yeniden başla</Text>
                    <Text style={[s.playText, checkpoint && s.secondaryTitle]}>{alternative.label}   →</Text>
                </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={() => replay()}
                style={({ pressed }) => [alternative || checkpoint ? s.control : s.play, pressed && s.pressed]}>
                <Text style={alternative || checkpoint ? s.choice : s.playText}>{campaign?.id === replayId ? 'Aynı dosyayı yeniden oyna' : 'İlk İmza’yı oyna'}</Text>
            </Pressable>
            <Pressable testID="other-files" accessibilityRole="button" onPress={onScenarios}
                style={({pressed}) => [s.control, pressed && s.pressed]}>
                <Text style={s.choice}>Diğer senaryolara bak  →</Text>
            </Pressable>
            <View style={s.controls}>
                <Pressable accessibilityRole="button" disabled={sharing} onPress={share}
                    style={({ pressed }) => [s.control, (pressed || sharing) && s.pressed]}>
                    <Text style={s.choice}>Sonucu paylaş</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => { hapticTap(); resetGame(); }}
                    style={({ pressed }) => [s.control, pressed && s.pressed]}>
                    <Text style={s.choice}>Ana menü</Text>
                </Pressable>
            </View>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
                onPress={() => { hapticTap(); setExpanded(!expanded); }}
                style={({ pressed }) => [s.details, pressed && s.pressed]}>
                <Text style={s.date}>{expanded ? 'Karneyi ve kararları gizle' : 'Karne ve kararları göster'}</Text>
            </Pressable>
            {expanded && <Report state={gameState} />}
        </ScrollView>
    );
}

const { ink, paper: ivory, green, gold } = c;
const s = StyleSheet.create({
    page: { flex: 1, backgroundColor: ink },
    layout: { padding: 18, gap: 12, maxWidth: 540, width: '100%', alignSelf: 'center' },
    compact: { padding: 12, gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
    label: { color: gold, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
    date: { color: '#C9D7E1', fontSize: 14, fontWeight: '600', flexShrink: 1 },
    paper: { backgroundColor: ivory, padding: 18, gap: 9, borderRadius: 7 },
    nameplate: { borderBottomColor: ink, borderBottomWidth: 2, flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center', gap: 10, paddingBottom: 10, flexWrap: 'wrap' },
    name: { color: ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
    score: { color: '#126455', fontWeight: '800', fontSize: 21, fontVariant: ['tabular-nums'] },
    headline: { color: ink, fontSize: 30, fontFamily: serif, fontWeight: '700', letterSpacing: -0.5 },
    smallHeadline: { fontSize: 25 },
    copy: { color: ink, fontFamily: serif, fontSize: 16, lineHeight: 22 },
    poll: { gap: 6, borderTopWidth: 1, borderColor: c.line, paddingTop: 6 },
    percent: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
    margin: { flex: 1, minWidth: 120, color: ink, fontSize: 15, fontWeight: '700', textAlign: 'right' },
    track: { height: 6, borderRadius: 3, backgroundColor: '#CCBFA9', overflow: 'hidden' },
    fill: { height: 6, backgroundColor: '#126455' },
    midpoint: { height: 6, position: 'absolute', width: 2, left: '50%', backgroundColor: ink },
    reason: { color: ink, fontSize: 15, lineHeight: 20 },
    summary: { color: '#47525D', fontSize: 13, fontWeight: '600' },
    pledge: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    pledgeCopy: { flex: 1, gap: 4 },
    personal: { color: ivory, fontFamily: serif, fontSize: 15, lineHeight: 20,
        borderLeftWidth: 2, borderLeftColor: gold, paddingLeft: 12 },
    body: { color: '#D5E1E8', fontSize: 16, lineHeight: 22 },
    play: { minHeight: 54, backgroundColor: gold, borderRadius: 12, padding: 12, gap: 2, alignItems: 'center', justifyContent: 'center' },
    playText: { color: ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
    hook: { color: ink, fontSize: 14, textAlign: 'center' },
    secondary: { backgroundColor: c.panel },
    secondaryTitle: { color: ivory },
    secondaryCopy: { color: c.muted },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    control: { minHeight: 48, flexGrow: 1, flexShrink: 1, justifyContent: 'center', alignItems: 'center', padding: 10,
        borderWidth: 1, borderColor: '#526677', borderRadius: 12 },
    choice: { color: ivory, fontSize: 16, fontWeight: '700', flexShrink: 1 },
    details: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
    report: { gap: 13 },
    value: { color: ivory, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'], flexShrink: 1 },
    event: { gap: 5, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#3C4A5A' },
    pressed: { opacity: 0.65 },
});
