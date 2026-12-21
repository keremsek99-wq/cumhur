import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { secondTerm } from '../engine/secondTerm';
import { awards } from '../engine/legacy';
import { CAMPAIGNS, openingChoices } from '../engine/campaign';
import { calcFinalScore } from '../engine/gameLoop';
import { EndingType, GameState } from '../engine/types';
import { hapticTap } from '../services/hapticManager';
import { useGameStore } from '../store/gameStore';
import { usePremiumStore } from '../store/premiumStore';

type Article = [headline: string, copy: string];

const frontPage: Record<EndingType, Article> = {
    [EndingType.PeacefulTransfer]: ['İktidar el değiştirdi', 'Anahtarı yeni başkana bıraktın. Bu gece eve ilk kez korumasız dönüyorsun.'],
    [EndingType.TheReformer]: ['Reformlar kalıcı oldu', 'Ekonomi güçlendi, istikrar sağlandı, yolsuzluk geriledi. Artık bu düzen sensiz de işleyebilir.'],
    [EndingType.EternalPresident]: ['Bir kuşak, tek başkan', 'İlk gününde doğanlar artık sandığa gidiyor. Pusulada hâlâ senin adın var.'],
    [EndingType.MilitaryCoup]: ['Yönetim orduda', 'Televizyonda son konuşmanı bir bildiri kesti. Stüdyoya bu kez generaller girdi.'],
    [EndingType.PeoplesRevolution]: ['Meydan kazandı', 'Son talimatını kimse uygulamadı. Kalabalık, sarayın kapılarını açtı.'],
    [EndingType.EconomicCollapse]: ['Hazine boşaldı', 'Kepenkler bir daha açılmadı. Son kabine toplantısında masaya tek bir dosya geldi. İstifa.'],
    [EndingType.MafiaState]: ['Devleti çeteler yönetiyor', 'İhaleyi alan da soruşturmayı kapatan da aynı masada. Sana oturacak yer bırakmadılar.'],
    [EndingType.DeepStatePuppet]: ['İmza senin, karar başkasının', 'Sabah dosyaları artık kapalı zarfla geliyor. İçinde tek bir seçenek var.'],
    [EndingType.Exile]: ['Görevini devrettin', 'Makam aracının anahtarını bıraktın. Kapının önünde seni ilk kez kimse beklemiyor.'],
    [EndingType.Prison]: ['Saraydan cezaevine', 'Duruşma bitti. Bir zamanlar imzaladığın evraklar bugün aleyhine delil oldu.'],
    [EndingType.Assassinated]: ['Yayın kesildi', 'Saldırıdan sağ çıkamadın. Bütün kanallar sabaha kadar aynı arşiv görüntülerini yayınladı.'],
    [EndingType.Escaped]: ['Son uçak kalktı', 'Pencereden başkentin ışıklarına baktın. İlk kez dönüş bileti almadın.'],
    [EndingType.WarDefeat]: ['Cephe düştü', 'Ateşkes metnini masaya bıraktılar. İmzayı atacak kişi artık sen değilsin.'],
};

function edition(state: GameState, ending?: EndingType): Article {
    const last = state.elections[state.elections.length - 1];
    const election = last?.year === state.meta.currentYear ? last : null;
    const [headline, copy] = ending ? frontPage[ending] : ['Dönem kapandı', 'Son dosya da arşive kaldırıldı.'];
    if (!election) return [headline, copy];
    const result = '%' + election.score.toFixed(1).replace('.', ',') + ' oyla seçimi ' + (election.won ? 'kazandın.' : 'kaybettin.');
    if (ending === EndingType.Exile && !election.won) {
        return ['İktidar el değiştirdi', result + ' Yeni başkanın ilk konuşmasını bu kez evden izliyorsun.'];
    }
    return [headline, result + ' ' + copy];
}

function Report({ state }: { state: GameState }) {
    const { history, political, eventHistory, campaign } = state;
    const metrics = [
        { title: 'Halk desteği', from: history.supportHistory[0], to: political.publicSupport },
        { title: 'Ekonomi', from: history.economyHistory[0], to: state.economy.score },
        { title: 'İstikrar', from: history.stabilityHistory[0], to: political.stability },
        { title: 'Yolsuzluk', from: history.corruptionHistory[0], to: political.corruption, inverse: true },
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
            {badges.length > 0 && (
                <>
                    <Text style={s.label}>BAŞARILAR</Text>
                    <Text style={s.body}>{badges.join('  ·  ')}</Text>
                </>
            )}
            {eventHistory.length > 0 && <Text style={s.label}>KARAR DEFTERİ</Text>}
            {eventHistory.slice().reverse().map((event, index) => {
                const entry = campaign?.journal.find(item => item.year === event.year && item.eventId === event.eventId);
                return (
                    <View key={event.year + '-' + index} style={s.event}>
                        <Text style={s.date}>{event.year}  /  {event.title}</Text>
                        <Text style={s.choice}>{event.chosenLabel}</Text>
                        {entry?.consequence && <Text style={s.body}>{entry.consequence}</Text>}
                    </View>
                );
            })}
        </View>
    );
}

export default function GameOverScreen({onScenarios}: {onScenarios: () => void}) {
    const { gameState, turnResult, finalScore, startNewGame, resetGame } = useGameStore();
    const archive = usePremiumStore(store => store.hasArchive);
    const [expanded, setExpanded] = useState(false);
    const [sharing, setSharing] = useState(false);
    if (!gameState) return null;
    const { meta, campaign, elections } = gameState;
    const ending = meta.endingType ?? turnResult?.ending ?? undefined;
    const [headline, copy] = edition(gameState, ending);
    const score = finalScore ?? (ending ? calcFinalScore(gameState, ending) : 0);
    const wins = elections.filter(e => e.won).length;
    const spec = campaign && CAMPAIGNS[campaign.id];
    const arc = secondTerm(campaign);
    const pledge = campaign?.outcome === 'kept' ? 'Sözünü tuttun'
        : campaign?.outcome === 'broken' ? 'Sözünü tutamadın' : 'Sözün yarım kaldı';
    const replayId = campaign && (campaign.id === 'mandate' || archive) ? campaign.id : 'mandate';
    const first = campaign?.journal[0];
    const alternative = first && campaign?.id === replayId
        ? openingChoices(replayId).find(option => option.id !== first.choiceId) : null;
    const last = campaign?.journal[campaign.journal.length - 1];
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
    const replay = () => {
        if (useGameStore.getState().phase !== 'gameOver') return;
        hapticTap();
        startNewGame(meta.difficulty, meta.playerName, meta.partyId, meta.advisorIds, replayId);
    };

    return (
        <ScrollView style={s.page} contentContainerStyle={s.layout}>
            <View style={s.row}>
                <Text style={s.label}>DÖNEM SONU</Text>
                <Text style={s.date}>{meta.currentYear}</Text>
            </View>
            <View style={s.paper}>
                <View style={s.nameplate}>
                    <Text style={s.name}>{meta.playerName}</Text>
                    <Text style={s.score}>{score}/100</Text>
                </View>
                <Text style={s.headline} accessibilityRole="header">{headline}</Text>
                <Text style={s.copy}>{copy}</Text>
                <Text style={s.summary}>{tenure}  ·  {wins} seçim zaferi</Text>
                {campaign && spec && (
                    <View style={s.pledge}>
                        <Text style={s.name}>{spec.title}  /  {pledge}</Text>
                        <Text style={s.summary}>{campaign.progress} / {spec.target} {spec.unit}</Text>
                    </View>
                )}
            </View>
            {arc?.legacy && <View style={s.quote}>
                <Text style={s.label}>{arc.name}  /  {arc.title}</Text>
                <Text style={s.body}>{arc.legacy}</Text>
            </View>}
            {last?.consequence && (
                <View style={s.quote}>
                    <Text style={s.date}>{last.year}  /  {last.choice}</Text>
                    <Text style={s.body}>{last.consequence}</Text>
                </View>
            )}
            <Pressable accessibilityRole="button" onPress={replay} style={({ pressed }) => [s.play, pressed && s.pressed]}>
                <Text style={s.playText}>{campaign?.id === replayId ? 'Aynı dosyayı yeniden oyna' : 'İlk İmza’yı oyna'}</Text>
                {alternative && <Text style={s.hook}>İlk gün “{alternative.label}” deseydin?</Text>}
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

const ink = '#101923';
const ivory = '#F8F3E7';
const green = '#73D5BA';
const gold = '#E7AF55';
const s = StyleSheet.create({
    page: { flex: 1, backgroundColor: ink },
    layout: { padding: 20, gap: 13, maxWidth: 540, width: '100%', alignSelf: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
    label: { color: gold, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
    date: { color: '#C9D7E1', fontSize: 15, fontWeight: '600' },
    paper: { backgroundColor: ivory, padding: 18, gap: 10, borderRadius: 6 },
    nameplate: { borderBottomColor: ink, borderBottomWidth: 2, flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center', gap: 10, paddingBottom: 10, flexWrap: 'wrap' },
    name: { color: ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
    score: { color: '#126455', fontWeight: '800', fontSize: 21, fontVariant: ['tabular-nums'] },
    headline: { color: ink, fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontWeight: '700' },
    copy: { color: ink, fontSize: 16, lineHeight: 23 },
    summary: { color: '#47525D', fontSize: 15, fontWeight: '600' },
    pledge: { paddingTop: 12, gap: 4, borderTopWidth: 1, borderTopColor: '#B9B7AA' },
    quote: { borderLeftWidth: 2, borderLeftColor: gold, paddingLeft: 13, gap: 5, marginVertical: 4 },
    body: { color: '#D5E1E8', fontSize: 16, lineHeight: 22 },
    play: { minHeight: 54, backgroundColor: gold, borderRadius: 12, padding: 14, alignItems: 'center', justifyContent: 'center' },
    playText: { color: ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
    hook: { color: ink, fontSize: 15, textAlign: 'center', marginTop: 4 },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    control: { minHeight: 48, flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 12,
        borderWidth: 1, borderColor: '#526677', borderRadius: 12 },
    choice: { color: ivory, fontSize: 16, fontWeight: '700' },
    details: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
    report: { gap: 13 },
    value: { color: ivory, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
    event: { gap: 5, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#3C4A5A' },
    pressed: { opacity: 0.65 },
});
