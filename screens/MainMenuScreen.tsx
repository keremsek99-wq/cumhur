import React, { useEffect, useState } from 'react';
import {
  Alert, Image, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { Portrait, witnesses } from '../components/StoryArt';
import { CAMPAIGNS, type CampaignId } from '../engine/campaign';
import { Difficulty } from '../engine/types';
import { distinctions } from '../engine/legacy';
import { Button, Link, Page, Top, c, s, serif } from '../components/Print';
import { usePremiumStore } from '../store/premiumStore';
import { useGameStore } from '../store/gameStore';
import {
  getGameHistory, getHonors, getSaveMeta, loadFromSlot, type GameHistoryEntry, type SaveMeta,
} from '../services/saveManager';
import StoreScreen from './StoreScreen';
import SettingsScreen from './SettingsScreen';
import Slots from '../components/SaveSlotModal';

const parties = [
  ['pragmatist', 'İstikrar Bloku', 'Ekonomi ve istikrar +5'],
  ['reform', 'Reform İttifakı', 'Dış ilişkiler +10'],
  ['populist', 'Halkın Sesi', 'Destek +10'],
  ['nationalist', 'Savunma Birliği', 'Ordu sadakati +10'],
];
const choices: [Difficulty, string][] = [
  [Difficulty.Easy, 'Rahat'], [Difficulty.Normal, 'Normal'],
  [Difficulty.Hard, 'Zor'], [Difficulty.Realist, 'Gerçekçi'],
];
type Section = 'home' | 'settings' | 'files' | 'archive' | 'previous' | 'slots';
export default function MainMenuScreen({choose = false}: {choose?: boolean}) {
  const [section, open] = useState<Section>(choose ? 'files' : 'home');
  const [saved, setSaved] = useState<SaveMeta | null | undefined>();
  const [past, setPast] = useState<GameHistoryEntry[]>([]);
  const [honors, setHonors] = useState<string[]>([]);
  const [scenario, select] = useState<CampaignId>('mandate');
  const [sample, chooseSample] = useState<'blackout'|'press'>('blackout');
  const [difficulty, setDifficulty] = useState(Difficulty.Normal);
  const [name, setName] = useState('');
  const [party, setParty] = useState('pragmatist');
  const {hasArchive, extraSaveSlotsUnlocked} = usePremiumStore();
  const {startNewGame, loadSavedGame} = useGameStore();
  const {height, width} = useWindowDimensions();
  const compact = height < 730;
  const home = () => open('home');

  useEffect(() => {
    let mounted = true;
    Promise.all([getSaveMeta(), getGameHistory(), getHonors()]).then(([meta, games, medals]) => {
      if (mounted) {setPast(games); setSaved(meta); setHonors(medals);}
    });
    return () => { mounted = false; };
  }, [section]);

  const start = (id: CampaignId) => {
    const play = () => {
      if (id !== 'mandate' && !usePremiumStore.getState().hasArchive) {
        chooseSample(id);
        return open('archive');
      }
      startNewGame(difficulty, name.trim() || 'Cumhurbaşkanı', party, [], id);
    };
    if (saved === undefined) return;
    if (saved) {
      const warning = saved.year + ' yılına ait otomatik kaydın değişecek.';
      if (Platform.OS === 'web') {
        if (window.confirm('Yeni dönem başlatılsın mı? ' + warning)) play();
        return;
      }
      Alert.alert('Yeni dönem başlatılsın mı?', warning, [
        {text: 'Vazgeç', style: 'cancel'}, {text: 'Yeni oyuna başla', style: 'destructive', onPress: play},
      ]);
    } else play();
  };

  const resume = async (id: number) => {
    const game = await loadFromSlot(id);
    if (!game) {Alert.alert('Kayıt açılamadı', 'Dosya korundu. Tekrar deneyebilirsin.'); return;}
    loadSavedGame(game);
  };

  if (section === 'archive') return <StoreScreen initialFile={sample}
    onClose={() => open('files')} onPlay={id=>{select(id);open('files');}} />;
  if (section === 'settings') return <><Top title="Ayarlar" back={home}/><SettingsScreen /></>;
  if (section === 'slots') return <Slots onClose={home} onLoad={resume}/>;
  if (section === 'previous') return <>
    <Top title="Geçmiş dönemler" back={home} />
    <Page>
      <Text style={s.title}>Siyasi hayatın</Text>
      <Text style={s.copy}>Son {past.length} oyun   /   En yüksek puan {Math.max(0, ...past.map(p => p.finalScore ?? 0))}</Text>
      <View style={s.panel}>
        <Text style={s.label}>BAŞARILAR  /  {honors.length} · {distinctions.length}</Text>
        {distinctions.map(a => <View key={a.id} style={{gap:2}}>
          <Text style={[s.link,{color:honors.includes(a.id) ? c.green : c.muted}]}>
            {honors.includes(a.id) ? '✓  ' : '○  '}{a.title}
          </Text>
          {!honors.includes(a.id) && <Text style={s.small}>{a.goal}</Text>}
        </View>)}
      </View>
      {past.map(item => <View key={item.id} style={s.sheet}>
        <Text style={[s.label, {color: c.stamp}]}>{item.year}  ·  {item.campaignId ? CAMPAIGNS[item.campaignId]?.title : 'Serbest oyun'}</Text>
        <Text style={s.headline}>{item.playerName} · {item.finalScore ?? 0} puan</Text>
        <Text style={s.lead}>{item.endingReason || 'Dönem bitti.'}</Text>
        {!!item.privateLegacy && <Text style={[s.small,{color:c.charcoal}]}>{item.privateLegacy}</Text>}
        {!!item.storyLegacy && <Text style={[s.link,{color:c.stamp}]}>{item.storyLegacy}</Text>}
        {item.promiseKept !== undefined && <Text style={[s.small, {color: c.stamp}]}>
          {item.promiseKept ? 'Söz tutuldu' : 'Söz tutulamadı'}  ·  {item.electionWins} seçim zaferi
        </Text>}
        <Text style={[s.small,{color: c.charcoal}]}>{item.yearsInPower} yıl  ·  %{Math.round(item.publicSupport)} destek</Text>
      </View>)}
    </Page>
  </>;

  if (section === 'files' && saved !== undefined) return <>
    <Top title="Yeni oyun" back={home}/>
    <Page>
      <Text style={s.title}>Hangi sözü vereceksin?</Text>
      {(Object.keys(CAMPAIGNS) as CampaignId[]).map(id => {
        const spec = CAMPAIGNS[id];
        const locked = id !== 'mandate' && !hasArchive;
        const selected = scenario === id && !locked;
        return <Pressable key={id} testID={'file-' + id} accessibilityRole="button"
          accessibilityState={{selected}} onPress={() => {
            if (locked) {chooseSample(id);open('archive');}
            else select(id);
          }} style={({pressed}) => [s.panel, selected && m.focus, pressed && s.pressed]}>
          <View style={[s.row, {flexWrap:'wrap'}]}>
            <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
              <Portrait who={witnesses[id]} size={36}/><Text style={s.heading}>{spec.title}</Text>
            </View>
            <Text style={[s.label, {color: selected ? c.green : c.gold}]}>{locked ? 'ÖNİZLE  ›' : selected ? 'SEÇİLDİ' : 'SEÇ'}</Text>
          </View>
          <Text style={s.copy}>{spec.goal}</Text>
        </Pressable>;
      })}
      <Text style={s.label}>ZORLUK</Text>
      <View style={m.grid}>
        {choices.map(([id, label]) => <Pressable key={id} accessibilityRole="radio"
          accessibilityState={{checked: difficulty === id}}
          onPress={() => setDifficulty(id)} style={[m.chip,difficulty === id && m.focus]}>
          <Text style={s.link}>{label}</Text>
        </Pressable>)}
      </View>
      <Text style={s.label}>İTTİFAK</Text>
      {parties.map(([id,title,benefit]) => <Pressable key={id} accessibilityRole="radio"
        accessibilityState={{checked: party === id}} onPress={() => setParty(id)}
        style={[s.row,m.pill,party === id && m.focus]}>
        <Text style={[s.link,{flex:1}]}>{title}</Text>
        <Text style={[s.small,{flex:1,textAlign:'right'}]}>{benefit}</Text>
      </Pressable>)}
      <TextInput value={name} onChangeText={setName} placeholder="Adın (isteğe bağlı)"
        accessibilityLabel="Oyundaki adın" autoCorrect={false} maxLength={24}
        placeholderTextColor={c.muted} style={[m.pill, s.heading]}/>
      <Button label={CAMPAIGNS[scenario].title + '  ·  Başla'} testID="start-custom" onPress={() => start(scenario)}/>
    </Page>
  </>;

  if (saved === undefined) return <View style={[s.page, {justifyContent: 'center', alignItems:'center'}]}>
    <Text style={s.title}>Cumhur</Text>
  </View>;
  const spec = CAMPAIGNS[saved?.campaignId ?? 'mandate'];
  const newTerm = !saved;
  const box = Math.min(512,width - 32);
  return <Page style={{justifyContent:'center',padding:16,paddingVertical:compact ? 6 : 14,gap:compact ? 9 : 16}}>
    <View style={[s.row,{borderBottomWidth:1,borderColor:c.edge}]}>
      <Text style={s.label}>ANKARA  /  {saved?.year ?? 2024}</Text>
      <Link label="Ayarlar" testID="settings" onPress={() => open('settings')} />
    </View>
    <View style={{alignItems:'center',gap:3, paddingBottom:compact ? 3 : 7}}>
      <Text accessibilityRole="header" style={[m.masthead,{fontSize:compact ? 51 : 64}]}>Cumhur</Text>
      <Text style={[s.label,{letterSpacing:3.3}]}>İKTİDARIN BEDELİ</Text>
    </View>
    <View style={{borderRadius:10,overflow:'hidden',backgroundColor:c.paper}}>
      <Image source={require('../assets/ankara.jpg')} accessible={false} fadeDuration={0}
        style={{width:'100%',height:Math.min(box*9/16,height*(compact ? .25 : .3))}}/>
      <View style={{padding:compact ? 12 : 18,gap:8}}>
        <Text style={[s.label, {color:c.stamp}]}>{saved ? (saved.recovered ? 'YEDEKTEN KURTARILDI' :
          (saved.campaignId ? spec.title.toLocaleUpperCase('tr-TR') : 'SERBEST OYUN') + '  /  ' + saved.year)
          : 'İLK GÜNÜN  /  CUMHURBAŞKANI'}</Text>
        <Text style={[s.headline,{fontSize:compact ? 21 : 26}]}>{saved ? saved.resumeTitle || saved.playerName
          : 'Yarın bir aile evini kaybedecek.'}</Text>
        <Text style={[s.lead, {fontSize:compact ? 15 : 17, lineHeight:compact ? 20 : 23}]}>{saved ?
          saved.resumeDetail || saved.playerName + '  ·  %' + Math.round(saved.support) + ' destek'
          : 'Bin aileye kira güvencesi sözü verdin. Önünde beş karar var. Sandıkta en az %50 oy almalısın.'}</Text>
      </View>
    </View>
    <Button testID={newTerm ? 'quick-start' : 'resume'} onPress={() => saved ? void resume(0) : start('mandate')}
      label={saved ? 'Devam et  ·  ' + saved.year + '  →' : 'İlk kararını ver  →'} />
    <View style={[s.row,{flexWrap:'wrap'}]}>
      <Link label={saved ? 'Yeni oyun' : 'Senaryolar'} testID="scenarios" onPress={() => open('files')} />
      {!!past.length && <Link label="Geçmiş" onPress={() => open('previous')} />}
      {extraSaveSlotsUnlocked && <Link label="Kayıtlar" onPress={() => open('slots')} />}
      {!saved && !past.length && <Text style={s.small}>İlk İmza ücretsiz</Text>}
    </View>
  </Page>;
}

const m = StyleSheet.create({
  masthead: { color:c.paper, fontFamily:serif, fontWeight:'700', fontSize: Platform.OS === 'ios' ? 55 : 52, letterSpacing:-2 },
  grid: {flexDirection:'row',flexWrap:'wrap',gap:8},
  chip: {minWidth:'42%',flexGrow:1,minHeight:46,borderRadius:10,paddingHorizontal:10,
    backgroundColor:c.panel,justifyContent:'center',alignItems:'center'},
  focus: {borderWidth:1.5,borderColor:c.green, backgroundColor:'#183334'},
  pill: {backgroundColor:c.panel,borderRadius:10,padding:14,minHeight:52},
});
