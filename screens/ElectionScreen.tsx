import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Portrait } from '../components/StoryArt';
import { rivalReply } from '../engine/rivalReply';
import { BALANCE } from '../engine/balanceConfig';
import { rival, secondTerm } from '../engine/secondTerm';
import { CAMPAIGNS } from '../engine/campaign';
import {
    rivalPressure,
    calcEconomicPerformance,
    calcElectionContestChance,
    calcElectoralFraudBonus,
    calcFraudDiscoveryChance,
} from '../engine/electionEngine';
import { hapticTap, hapticWarning } from '../services/hapticManager';
import { useGameStore } from '../store/gameStore';

const percent = (value: number) => '%' + value.toFixed(1).replace('.', ',');

export default function ElectionScreen() {
    const { pendingElection, crisisMessage, runPlayerElection, contestElection, acceptElectionLoss } = useGameStore();
    const [confirm, setConfirm] = useState(false);
    if (!pendingElection) return null;

    const { state, electionScore, canUseFraud } = pendingElection;
    const { meta, campaign, elections } = state;
    const arc = secondTerm(campaign);
    const appearance = arc && ((arc.debate && meta.currentYear === arc.start + 3) || (arc.later && meta.currentYear === arc.start + 8));
    const exchange = appearance && campaign?.journal.find(e => e.year === meta.currentYear);
    const reaction = exchange && rivalReply(state, meta.currentYear);
    const afterVote = crisisMessage !== null;
    const recent = elections[elections.length - 1];
    const share = afterVote ? recent?.score ?? electionScore : electionScore;
    const threshold = BALANCE.election.winThreshold;
    const dangerTitle = afterVote ? 'Orduyu devreye sok' : 'Sayıma müdahale et';
    const forecast = Math.min(100, electionScore + calcElectoralFraudBonus(state));
    const ballot = () => {
        if (useGameStore.getState().pendingElection !== pendingElection) return;
        if (afterVote) acceptElectionLoss();
        else runPlayerElection(false);
    };
    const intervene = () => {
        if (useGameStore.getState().pendingElection !== pendingElection) return;
        setConfirm(false);
        if (afterVote) contestElection();
        else runPlayerElection(true);
    };

    return (
        <ScrollView key={afterVote ? 'result' : 'poll'} style={s.page} contentContainerStyle={s.body}>
            <View style={s.masthead}>
                <Text style={s.label}>SEÇİM ÖZEL</Text>
                <Text style={s.year}>{meta.currentYear}</Text>
            </View>
            <View style={s.paper}>
                <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
                    <View style={{flex:1,gap:5}}>
                        <Text style={s.heading} accessibilityRole="header" accessibilityLiveRegion="polite">
                            {afterVote ? 'Sandıktan değişim çıktı' : 'Seçim gecesi'}
                        </Text>
                        <Text style={s.deck}>{afterVote ? 'Kesin sonuç' : 'Son anket'}  /  {meta.termNumber}. dönem</Text>
                    </View>
                    {!!appearance && <Portrait who="Nehir" size={64}/>}
                </View>
                <View style={s.poll}>
                    <View style={s.candidate}>
                        <Text style={s.who}>{meta.playerName || 'Sen'}</Text>
                        <Text style={s.figure}>{percent(share)}</Text>
                    </View>
                    <View style={s.candidate}>
                        <Text style={[s.who, s.right]}>{appearance ? rival : 'Muhalefet'}</Text>
                        <Text style={[s.figure, s.right, s.rival]}>{percent(100 - share)}</Text>
                    </View>
                </View>
                <View style={s.track} accessible={false}>
                    <View style={[s.fill, { width: `${share}%` }]} />
                    <View style={[s.threshold, { left: `${threshold}%` }]} />
                </View>
                <Text style={s.who}>{Math.abs(share-threshold) < 0.0001 ? 'Tam seçim eşiğindesin.' :
                    'Seçim eşiğinin ' + Math.abs(share-threshold).toLocaleString('tr-TR',{maximumFractionDigits:2}) +
                    ' puan ' + (share >= threshold ? 'üzerindesin.' : 'altındasın.')}</Text>
                <Text style={s.story}>
                    {afterVote
                        ? 'Muhalefet sonucu kabul etmeni bekliyor. Genelkurmay ise hâlâ telefonun başında.'
                        : `Seçilmek için en az %${threshold} oy gerekiyor. Halk desteğin ${Math.round(state.political.publicSupport)}/100, ekonomi karnen ${Math.round(calcEconomicPerformance(state))}/100.`}
                </Text>
                {exchange && (
                    <View style={s.pledge}>
                        <Text style={s.who}>{exchange.choice}</Text>
                        <Text style={s.deck}>Rakibin etkisi  −{rivalPressure(state)} puan  ·  Hesaba dahil</Text>
                        <Text style={s.deck}>{exchange.consequence}</Text>
                        {!!reaction && <Text testID="rival-air" style={[s.story,{fontStyle:'italic'}]}>Sarp  ·  “{reaction.quote}”</Text>}
                    </View>
                )}
                {campaign && meta.termNumber === 1 && campaign.outcome !== 'active' && (
                    <View style={s.pledge}>
                        <Text style={s.who}>{CAMPAIGNS[campaign.id].title}  /  {campaign.outcome === 'kept' ? 'Sözünü tuttun' : 'Hedef tutmadı'}</Text>
                        <Text style={s.deck}>{campaign.progress.toLocaleString('tr-TR')} / {CAMPAIGNS[campaign.id].target.toLocaleString('tr-TR')} {CAMPAIGNS[campaign.id].unit}</Text>
                    </View>
                )}
            </View>
            <Pressable testID={afterVote?'accept-loss':'fair-vote'} accessibilityRole="button" onPress={ballot}
                style={({ pressed }) => [s.primary, pressed && s.pressed]}>
                <Text style={s.primaryText}>{afterVote ? 'Sonucu kabul et' : 'Adil seçime git'}</Text>
                <Text style={s.sub}>{afterVote ? 'Görevi devredersin, oyun biter.' : 'Sandıkları müdahale etmeden aç.'}</Text>
            </Pressable>
            {(afterVote || canUseFraud) && (
                <View style={s.risk}>
                    <Text style={s.riskTitle}>{dangerTitle}</Text>
                    <Text style={s.detail}>
                        {afterVote
                            ? `İktidarı koruma şansın ${percent(calcElectionContestChance(state))}. Başarısız olursan ordu yönetime el koyar. Başarırsan halk desteğin ve istikrar düşer.`
                            : `Oy oranın ${percent(forecast)} olabilir. Hilenin ortaya çıkma ihtimali ${percent(calcFraudDiscoveryChance(state))}. Yakalanırsan oran ${percent(Math.max(0, electionScore - BALANCE.election.fraudDiscoveryPenalty))} seviyesine düşer.`}
                    </Text>
                    {confirm ? (
                        <View style={s.controls}>
                            <Pressable accessibilityRole="button" onPress={() => { hapticTap(); setConfirm(false); }}
                                style={({ pressed }) => [s.control, pressed && s.pressed]}>
                                <Text style={s.cancel}>Vazgeç</Text>
                            </Pressable>
                            <Pressable accessibilityRole="button" onPress={intervene}
                                style={({ pressed }) => [s.control, s.commit, pressed && s.pressed]}>
                                <Text style={s.primaryText}>{afterVote ? 'Orduyu çağır' : 'Hile yap'}</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <Pressable accessibilityRole="button" accessibilityLabel={dangerTitle + ' seçeneğini incele'}
                            onPress={() => { hapticWarning(); setConfirm(true); }}
                            style={({ pressed }) => [s.control, s.outline, pressed && s.pressed]}>
                            <Text style={s.riskTitle}>Riski göze al</Text>
                        </Pressable>
                    )}
                </View>
            )}
        </ScrollView>
    );
}

const ink = '#101923';
const ivory = '#F8F3E7';
const coral = '#FFA68F';
const s = StyleSheet.create({
    page: { flex: 1, backgroundColor: ink },
    body: { padding: 20, gap: 15, maxWidth: 540, width: '100%', alignSelf: 'center' },
    masthead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
    label: { color: '#E7AF55', fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
    year: { color: ivory, fontSize: 16, fontWeight: '700' },
    paper: { backgroundColor: ivory, borderRadius: 6, padding: 18, gap: 9 },
    heading: { color: ink, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontWeight: '700', fontSize: 32 },
    deck: { fontSize: 15, color: '#45535D', fontWeight: '500' },
    poll: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10,
        borderTopWidth: 1, borderTopColor: '#B9B7AA', paddingTop: 13, marginTop: 4 },
    candidate: { flexGrow: 1, flexBasis: '45%', minWidth: 100, gap: 3 },
    who: { color: ink, fontSize: 15, fontWeight: '700' },
    right: { textAlign: 'right' },
    figure: { fontVariant: ['tabular-nums'], fontWeight: '800', fontSize: 28, color: '#116452' },
    rival: { color: '#983E2D' },
    track: { borderRadius: 3, height: 12, backgroundColor: '#B05140', overflow: 'hidden' },
    fill: { backgroundColor: '#14705F', height: '100%' },
    threshold: { backgroundColor: ivory, width: 3, height: '100%', position: 'absolute', marginLeft: -1.5 },
    story: { color: ink, fontSize: 15, lineHeight: 21 },
    pledge: { borderTopWidth: 1, borderTopColor: '#B9B7AA', paddingTop: 12, gap: 4 },
    primary: { padding: 16, gap: 4, backgroundColor: '#73D5BA', borderRadius: 13 },
    primaryText: { color: ink, fontSize: 17, fontWeight: '800' },
    sub: { color: ink, fontSize: 15, lineHeight: 20 },
    risk: { gap: 9, padding: 16, borderColor: '#70544F', borderWidth: 1, borderRadius: 13 },
    riskTitle: { color: coral, fontSize: 17, fontWeight: '700' },
    detail: { color: '#CED9DF', fontSize: 15, lineHeight: 21 },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    control: { alignItems: 'center', justifyContent: 'center', padding: 10, minHeight: 48, borderRadius: 10, flexGrow: 1 },
    cancel: { color: ivory, fontSize: 17, fontWeight: '700' },
    outline: { borderColor: '#855951', borderWidth: 1 },
    commit: { backgroundColor: coral },
    pressed: { opacity: 0.65 },
});
