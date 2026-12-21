import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Link, Top, Page, c, s, serif } from './components/Print';
import { useGameStore } from './store/gameStore';
import { usePremiumStore } from './store/premiumStore';
import { initIAP, disconnectIAP } from './services/iapService';
import { requestAfterTerm } from './services/review';
import { calcElectionScore, rivalPressure } from './engine/electionEngine';
import { generateWarnings } from './engine/gameLoop';
import { CAMPAIGNS } from './engine/campaign';
import MainMenuScreen from './screens/MainMenuScreen';
import { Briefing, Edition, Journal } from './screens/Briefing';
import SettingsScreen, { readPreferences } from './screens/SettingsScreen';
import Slots from './components/SaveSlotModal';
import GameOverScreen from './screens/GameOverScreen';
import ElectionScreen from './screens/ElectionScreen';
import CrisisScreen from './screens/CrisisScreen';
import EconomyScreen from './screens/EconomyScreen';
import MilitaryScreen from './screens/MilitaryScreen';
import DiplomacyScreen from './screens/DiplomacyScreen';
import MafiaScreen from './screens/MafiaScreen';
import PublicScreen from './screens/PublicScreen';
import LettersScreen from './screens/LettersScreen';
import ProfileScreen from './screens/ProfileScreen';

const departments = {
  letters: ['Gelen kutusu', LettersScreen],
  economy: ['Ekonomi', EconomyScreen],
  public: ['Halk ve basın', PublicScreen],
  military: ['Ordu', MilitaryScreen],
  diplomacy: ['Diplomasi', DiplomacyScreen],
  mafia: ['Yeraltı', MafiaScreen],
  profile: ['Başkanlık', ProfileScreen],
} as const;
type Office = keyof typeof departments;
const tabs = {desk: 'Gündem', cabinet: 'Kabine', journal: 'Defter'};
type Tab = keyof typeof tabs;
type Route = Tab | Office | 'settings' | 'slots';

function Desk() {
  const {gameState: state, resetGame, saveError} = useGameStore();
  const {extraSaveSlotsUnlocked, goldThemeUnlocked} = usePremiumStore();
  const [route, go] = useState<Route>('desk');
  if (!state) return null;
  const back = () => go('cabinet');
  if (route === 'settings') return <><Top title="Ayarlar" back={back}/><SettingsScreen /></>;
  if (route === 'slots') return <Slots onClose={back} />;
  if (route in departments) {
    const [title, Detail] = departments[route as Office];
    return <><Top title={title} back={back} label="Kabine" /><Detail /></>;
  }
  const {political, economy, letters, actionPoints: ap, campaign} = state;
  const pressure = rivalPressure(state);
  const details: Record<Office,string> = {
    letters: letters.unreadCount ? letters.unreadCount + ' okunmamış' : 'Yazışmalar',
    economy: 'Enflasyon %' + Math.round(economy.inflation),
    public: 'Destek %' + Math.round(political.publicSupport),
    military: 'Sadakat ' + Math.round(political.militaryLoyalty),
    diplomacy: 'İlişkiler ' + Math.round(political.foreignRelations),
    mafia: 'Yolsuzluk ' + Math.round(political.corruption),
    profile: 'İstihbarat ve kaçış',
  };
  return <>
    <View style={[s.nav, goldThemeUnlocked && {backgroundColor: '#3A2A14',borderBottomColor:c.gold}]}>
      <Text style={{fontFamily:serif, color:c.paper, fontSize: 21,fontWeight:'700'}}>Cumhur</Text>
      <Text numberOfLines={1} style={[s.label, {flexShrink:1}]}>
        {campaign && campaign.outcome === 'active' ? CAMPAIGNS[campaign.id].title : state.meta.termNumber + '. dönem'}
      </Text>
      <Link label="Menü" testID="menu" onPress={() => { if (!saveError) resetGame(); else useGameStore.getState().retrySave(); }}/>
    </View>
    {route === 'desk' && <Briefing />}
    {route === 'journal' && <Journal state={state} />}
    {route === 'cabinet' && <Page>
      <View style={s.row}>
        <Text style={s.title}>Kabine</Text>
        <Text style={s.label}>{ap.current}/{ap.max} PUAN</Text>
      </View>
      <Text style={s.copy}>Karar vermeden önce hamle yapabilirsin. Puanların her yıl yenilenir. Mektuplar ücretsiz.</Text>
      <View style={s.panel}>
        <Text style={s.label}>{state.meta.nextElectionYear} SEÇİMİ</Text>
        <Text style={s.heading}>Bugün sandık kurulsa  ·  %{calcElectionScore(state).toLocaleString('tr-TR')}</Text>
        {pressure > 0 && <Text style={[s.copy,{color:c.gold}]}>Nehir Sarp’ın kampanyası tahmine dahil  ·  −{pressure} puan</Text>}
        <Text style={s.small}>Oy tahminini halk desteği, ekonomi, basın, istikrar ve skandallar belirler.</Text>
      </View>
      {generateWarnings(state).map((note,i) => <Text style={[s.copy,{color: c.red}]} key={i}>{note}</Text>)}
      <View>
        {(Object.keys(departments) as Office[]).map(id =>
          <Pressable key={id} testID={'office-' + id} accessibilityRole="button" onPress={() => go(id)}
            style={({pressed}) => [s.row, styles.office, pressed && s.pressed]}>
            <Text style={[s.heading,{flex:1}]}>{departments[id][0]}</Text>
            <Text style={[s.small,{textAlign:'right', flexShrink:1}]}>{details[id]}   ›</Text>
          </Pressable>
        )}
      </View>
      {extraSaveSlotsUnlocked && <Link label="Ayrı bir kayıt oluştur" onPress={() => go('slots')} />}
      <Link label="Ayarlar ve oyun kuralları" onPress={() => go('settings')} />
    </Page>}
    <View style={styles.nav}>
      {(Object.keys(tabs) as Tab[]).map(id => <Pressable key={id} testID={'tab-' + id}
        accessibilityRole="tab" accessibilityState={{selected: route === id}}
        style={({pressed}) => [styles.tab, route === id && styles.on, pressed && s.pressed]} onPress={() => go(id)}>
        <Text style={[s.link, {color: route === id ? c.gold : c.muted}]}>{tabs[id]}</Text>
      </Pressable>)}
    </View>
  </>;
}

function Flow() {
  const [choose, setChoose] = useState(false);
  const {phase, gameState, turnResult} = useGameStore();
  const previous = useRef(phase);
  useEffect(() => { if (phase !== 'menu') setChoose(false); }, [phase]);
  useEffect(() => {
    const justVoted = previous.current === 'election' && phase === 'result';
    previous.current = phase;
    if (!justVoted || !turnResult?.electionThisYear || !gameState || gameState.meta.yearsInPower < 5) return;
    const timer = setTimeout(() => void requestAfterTerm(() => {
      const live = useGameStore.getState();
      return live.phase === 'result' && live.turnResult === turnResult && !live.saveError;
    }), 3000);
    return () => clearTimeout(timer);
  },[phase, gameState, turnResult]);

  switch (phase) {
    case 'menu': return <MainMenuScreen choose={choose} />;
    case 'gameOver': return <GameOverScreen onScenarios={() => {
      setChoose(true);
      useGameStore.getState().resetGame();
    }} />;
    case 'election': return <ElectionScreen />;
    case 'crisis': return <CrisisScreen />;
    case 'result': return <Edition />;
    default: return <Desk key={gameState?.meta.saveId} />;
  }
}

export default function App() {
  const error = useGameStore(st => st.saveError);
  useEffect(() => {
    void readPreferences();
    void initIAP().catch(() => undefined);
    return () => { void disconnectIAP(); };
  }, []);
  return <SafeAreaProvider>
    <SafeAreaView style={s.page}>
      <StatusBar style="light" />
      {error && <Pressable accessibilityRole="button" onPress={() => useGameStore.getState().retrySave()} style={styles.retry}>
        <Text accessibilityRole="alert" style={s.link}>{error}   ↻</Text>
      </Pressable>}
      <Flow/>
    </SafeAreaView>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  retry: {minHeight:48, justifyContent:'center', padding:10, backgroundColor:c.stamp},
  office: {minHeight:56,paddingVertical:12,borderBottomWidth:1,borderColor:c.edge},
  nav: {flexDirection:'row', borderTopColor:c.edge, borderTopWidth:1, backgroundColor:c.ink},
  tab: {flex:1,minHeight:52,alignItems:'center',justifyContent:'center', borderTopWidth:3, borderColor:'transparent'},
  on: {borderColor:c.gold,backgroundColor:c.panel},
});
