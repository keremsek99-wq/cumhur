import React from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { usePremiumStore } from '../store/premiumStore';
import { useGameStore } from '../store/gameStore';
import { CAMPAIGNS, campaignDelta } from '../engine/campaign';
import { type EventChoice, type GameState } from '../engine/types';
import { consistencyCredit, rivalPressure } from '../engine/electionEngine';
import { rival, secondTerm } from '../engine/secondTerm';
import { previewDecision } from '../engine/eventEngine';
import { canRetireAsReformer, generateWarnings } from '../engine/gameLoop';
import { CATEGORY_TR, METRIC_TR } from '../components/theme';
import { Button, Page, c, s, metrics, signed, PromiseBar } from '../components/Print';

function Relationship({state, journal = false}: {state: GameState; journal?: boolean}) {
  const arc = secondTerm(state.campaign);
  if (!arc) return null;
  const unlocked = arc.trust >= 2;
  const finished = !!arc.debate;
  const pressure = rivalPressure(state);
  const heading = arc.legacy || arc.title;
  const hint = finished
    ? (arc.legacy ? 'İkinci dönemde başlayan dosyanın sonucu'
      : arc.debate === 'mic' ? 'Canlı yayında iki adaya da soru sordu.' : 'Canlı yayının ardından')
    : arc.second ? (unlocked ? 'Canlı yayında sözü ona bırakabilirsin.' : 'Bu kez canlı yayına çıkmayı reddetti.')
    : 'Güven 2’ye ulaşırsa canlı yayına katılabilir.';
  return <View testID="relationship" style={{gap: 5}} accessible>
    <View style={[s.row, {flexWrap: 'wrap'}]}>
      <Text style={[s.link,{color:c.paper}]}>{arc.name}  ·  {heading}</Text>
      {(!finished || journal) && <Text style={[s.small, s.tabular, {color:unlocked ? c.green : c.gold}]}>Güven  {arc.trust}/3</Text>}
    </View>
    {!finished && <View style={{flexDirection:'row',gap:4}} accessible={false}>
      {[1,2,3].map(n=><View key={n} style={[b.track,{flex:1,backgroundColor:n <= arc.trust ? c.green : c.edge}]} />)}
    </View>}
    <Text style={s.small}>{hint}</Text>
    {!!pressure && !finished && <Text style={[s.small,{color:c.gold}]}>Nehir Sarp  −{pressure} puan{!arc.second ? '  ·  Her güven +2 oy puanı' : ''}</Text>}
    {journal && <Text style={s.copy}>{arc.memory} {arc.debate
      ? (arc.debate === 'mic' ? '' : 'Yayında soruları ' + rival + ' yöneltti.')
      : 'Güven, ilk sözün ve sonraki iki kararınla şekillenir.'}</Text>}
  </View>;
}

function Outlook({choice, state}: {choice: EventChoice; state: GameState}) {
  // The old advisor pack adds an exact preview, never bonus votes.
  const advisors = usePremiumStore(store => store.allAdvisorsUnlocked);
  const delta = campaignDelta(choice);
  const credit = consistencyCredit(state, choice.id);
  const p = state.campaign;
  const event = useGameStore(g => g.currentEvent);
  const visible = Object.entries(event ? previewDecision(state, event, choice.id) : choice.immediateEffects)
    .filter(([key,v]) => METRIC_TR[key] && Math.round(v))
    .sort((a,b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, advisors ? 7 : 3);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
    {credit > 0 && <Text style={[b.signal,{color:c.gold}]}>Tutarlılık +{credit} oy puanı</Text>}
    {event?.id.startsWith('voice_') && choice.id === 'voice' && <Text style={[b.signal,{color:c.gold}]}>Güven +1</Text>}
    {!!p && delta !== 0 && <Text style={[b.signal, {color: c.gold}]}>{signed(delta)} {CAMPAIGNS[p.id].unit}</Text>}
    {visible.map(([key, v]) => <Text key={key} style={[b.signal,
      {color: (key === 'corruption' ? v < 0 : v > 0) ? c.green : c.red}]}>
      {METRIC_TR[key]} {advisors ? signed(v) : v > 0 ? '↑' : '↓'}
    </Text>)}
  </View>;
}

export function Briefing() {
  const {height} = useWindowDimensions();
  const { gameState: state, currentEvent: event, makeDecision, advanceTurn } = useGameStore();
  const compact = height < 740 || (height < 880 && event?.choices.length === 3);
  if (!state) return null;
  const warnings = generateWarnings(state);
  const { currentYear: year, nextElectionYear: vote, yearsInPower } = state.meta;
  const step = year === vote ? 'BUGÜN SEÇİM VAR' : 'SANDIĞA ' + (vote - year) + ' YIL';
  const story = event?.id.startsWith('voice_');
  const active = state.campaign?.outcome === 'active';
  const pastDecision = story && yearsInPower === 14
    ? state.campaign?.journal.find(row => row.year === year - 4 && row.eventId.endsWith('_11')) : null;
  return <Page style={compact ? {gap: 8, paddingTop: 8, paddingHorizontal: 12} : {gap: 13, paddingTop: 12}}>
    <View style={s.row}>
      {metrics(state).slice(0, 3).map(([name, value]) => (
        <View key={name} style={[{flex: 1, gap: 3},compact && {flexDirection:'row', alignItems:'center', flexWrap:'wrap'}]} accessible>
          <Text style={s.small}>{name}</Text>
          <Text style={[s.tabular, {fontSize: compact ? 15 : 21, color: value < 35 ? c.red : c.paper}]}>{Math.round(value)}</Text>
          {!compact && <View style={b.track}><View style={[b.track, {backgroundColor: value < 35 ? c.red : c.gold, width: `${value}%`}]} /></View>}
        </View>
      ))}
    </View>
    <View style={[s.sheet,compact && {padding:12,gap:5}]}>
      <View style={[s.row, {flexWrap: 'wrap'}]}>
        <Text style={[s.label, {color: c.stamp}]}>{year}  /  {step}</Text>
        <Text style={[s.small, {color: c.charcoal, fontWeight: '600'}]}>{active ? '0' + (yearsInPower + 1) + ' / 05' : 'Dönem ' + state.meta.termNumber}</Text>
      </View>
      <View style={[s.rule, {backgroundColor: c.line}]} />
      <Text accessibilityRole="header" style={[s.headline, compact && {fontSize:22}]}>{event?.title ?? 'Sakin bir yıl'}</Text>
      <Text style={[s.lead, compact && {fontSize:16, lineHeight:20}]}>{event?.description ?? 'Bu yıl acil karar bekleyen bir konu yok. Kabineye uğrayabilir veya yılı kapatabilirsin.'}</Text>
    </View>
    {active && <PromiseBar state={state} />}
    {story && yearsInPower <= 9 && <Relationship state={state} />}
    {pastDecision && <Text testID="previous-policy" style={[s.copy, {color:c.gold}]}>
      {pastDecision.year} kararın  ·  {pastDecision.choice}
    </Text>}
    {!!warnings.length && <Text style={[s.small, {color: c.red}]}>{warnings[0]}</Text>}
    {event ? <>
      <Text style={s.label}>{yearsInPower === 0 ? 'İLK KARARIN  ·  BİRİNİ SEÇ' : story ? (year === vote ? 'CANLI YAYIN' : 'KARAR ANI') : (CATEGORY_TR[event.category] ?? 'GÜNDEM') + '  ·  KARAR VER'}</Text>
      {event.choices.map((choice, i) => <Pressable key={choice.id} testID={'choice-' + i}
        accessibilityRole="button" accessibilityHint="Bu kararı uygular ve yılı sonuçlandırır."
        onPress={() => { if (useGameStore.getState().currentEvent === event) makeDecision(i); }}
        style={({pressed}) => [s.panel, b.option, choice.id === 'mic' && {borderColor:c.green}, compact && {padding:10,paddingVertical:8,gap:3}, pressed && s.pressed]}>
        <View style={s.row}>
          <Text style={[s.heading, {flex: 1}]}>{choice.label}</Text>
          <Text style={{color: c.gold, fontSize: 20}}>→</Text>
        </View>
        {!!choice.description && <Text style={[s.copy,compact && {fontSize:14,lineHeight:18}]}>{choice.description}</Text>}
        <Outlook state={state} choice={choice} />
      </Pressable>)}
    </> : <Button label="Yılı kapat" onPress={advanceTurn} />}
    {yearsInPower < 2 && <Text style={s.small}>Her karar bir yılı tamamlar. Önce kabineden ek hamle yapabilirsin.</Text>}
  </Page>;
}

export function Edition() {
  const { gameState: state, turnResult: result, continueTurn, retire, crisisMessage } = useGameStore();
  const [confirmRetire, setConfirmRetire] = React.useState(false);
  if (!state || !result) return null;
  const mayRetire = canRetireAsReformer(state);
  const before = result.previousState;
  const p = state.campaign;
  const year = state.meta.currentYear - 1;
  const arc = secondTerm(p);
  const entry = p?.journal.find(item => item.year === year);
  const decision = state.eventHistory.find(item => item.year === year);
  const delayed = before?.hiddenEffectQueue.filter(effect => effect.activateAtYear <= year) ?? [];
  const changes = before ? metrics(state).map(([name, value], i) => ({
    name, value, delta: Math.round(value) - Math.round(metrics(before)[i][1]),
  })).filter(m => m.delta).sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta)) : [];
  const win = state.elections.find(e => e.year === year);
  return <View style={s.page}>
    <Page>
      <View style={[s.row,{paddingTop: 8}]}>
        <Text style={s.label}>CUMHUR  /  YIL SONU</Text>
        <Text style={[s.label, {color: c.paper}]}>{year}</Text>
      </View>
      <View style={[s.sheet,{gap: 14}]}>
        <Text style={[s.label, {color: c.stamp}]}>{entry?.choice || decision?.chosenLabel || 'YILIN BİLANÇOSU'}</Text>
        <Text style={s.headline} accessibilityRole="header">{entry?.consequence || decision?.title || 'Bir yıl daha geride kaldı.'}</Text>
        {win && <Text style={s.lead}>Sandık sonucu  ·  %{win.score.toLocaleString('tr-TR')}  ·  {win.won ? 'Yeni dönem' : 'İtiraz sonrası'}</Text>}
        {!!crisisMessage && <Text style={s.lead}>{crisisMessage}</Text>}
        {changes.map(({name, value, delta}) => <View key={name} style={[s.row,b.line]} accessible>
          <Text style={[s.copy, {color: c.charcoal, flex: 1}]}>{name}</Text>
          <Text style={[s.tabular, {color: c.ink, fontSize: 16}]}>{Math.round(value) - delta} → {Math.round(value)}</Text>
          <Text style={[s.tabular, {textAlign: 'right', minWidth: 38,
            color: (name === 'Yolsuzluk' ? delta < 0 : delta > 0) ? '#126449' : c.stamp}]}>{signed(delta)}</Text>
        </View>)}
      </View>
      {p && year <= 2028 && <PromiseBar state={state} />}
      {entry?.eventId.startsWith('return_') && <Relationship state={state} />}
      {arc && entry?.eventId.startsWith('voice_') && !arc.debate && <Relationship state={state} />}
      {arc?.legacy && year === arc.start + 5 && <View style={s.panel} testID="story-legacy">
        <Text style={s.label}>{arc.name}  /  {arc.title}</Text>
        <Text style={[s.title, {fontSize:24}]}>{arc.legacy}</Text>
        <Text style={s.copy}>Sarp üçüncü dönemini hedef aldı. Yeni oy tahminini Kabine’de görebilirsin.</Text>
      </View>}
      {state.meta.yearsInPower === 1 && <Text style={s.copy}>İlk imzan defterde. Kabinedeki üç hamle puanın her yıl yenilenir.</Text>}
      {delayed.length > 0 && <View style={s.panel}>
        <Text style={s.label}>GEÇMİŞTEN GELENLER</Text>
        {delayed.map((effect,i) => {
          const source = before?.eventHistory.find(row => row.eventId === effect.sourceEventId);
          return <Text key={i} style={s.copy}>{source && source.year + ' · ' + source.chosenLabel + ' — '}{effect.reason}</Text>;
        })}
      </View>}
      {win && <Text style={s.copy}>Bir sonraki seçim {state.meta.nextElectionYear} yılında. {p && state.meta.yearsInPower === 5
        ? ({mandate: 'Duru’nun ailesinden bir mektup yolda.', blackout:'Cem’in telsizinden yine haber gelecek.', press:'Selin’in masasındaki dosya hâlâ açık.'})[p.id]
        : arc && year === arc.start + 3 ? arc.name + ' yayından sonra seni görmek istiyor.' : ''}</Text>}
      {result.warnings.map((warning, i) => <Text key={i} style={[s.copy, {color: c.red}]}>{warning}</Text>)}
    </Page>
    <View style={{padding: 16, gap: 8}}>
      {mayRetire && confirmRetire ? <>
        <Text style={s.copy}>Bu oyun arşive girecek. Sarp’la bir daha seçime çıkmayacaksın.</Text>
        <Button testID="confirm-retire" label="Reformcu olarak bitir" onPress={retire}/>
        <Button secondary testID="cancel-retire" label="Vazgeç" onPress={() => setConfirmRetire(false)}/>
      </> : <>
        {mayRetire && <>
          <Text style={[s.small,{color:c.green}]}>Reformlar tuttu. Görevi şimdi devredebilirsin. Devam edersen bu fırsatı kaybedebilirsin.</Text>
          <Button secondary testID="offer-retire" label="Görevi devret" onPress={() => setConfirmRetire(true)}/>
        </>}
        <Button testID="next-year" label={state.meta.currentYear + ' gündemine geç  →'} onPress={continueTurn}/>
      </>}
    </View>
  </View>;
}

export function Journal({state}: {state: GameState}) {
  const p = state.campaign;
  return <Page>
    <Text style={s.title}>Karar defteri</Text>
    {p && <PromiseBar state={state} />}
    <Relationship state={state} journal />
    {state.eventHistory.length === 0 && <Text style={s.copy}>İlk kararını verdiğinde sonucu buraya yazılacak.</Text>}
    {[...state.eventHistory].reverse().map((item,i) => {
      const note = p?.journal.find(row => row.year === item.year);
      return <View key={item.year + '-' + i} style={s.panel}>
        <Text style={s.label}>{item.year}  /  {item.title}</Text>
        <Text style={s.heading}>{item.chosenLabel}</Text>
        {!!note && <Text style={s.copy}>{note.consequence}</Text>}
        {note && note.delta !== 0 && p && <Text style={{color: c.green}}>{signed(note.delta)} {CAMPAIGNS[p.id].unit}</Text>}
      </View>;
    })}
  </Page>;
}

const b = StyleSheet.create({
  track: { height: 3, borderRadius: 2, backgroundColor: c.edge },
  signal: { fontSize: 13, fontWeight: '700' },
  option: { borderWidth: 1, borderColor: c.edge, gap: 6, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 },
});
