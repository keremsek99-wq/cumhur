import React from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { usePremiumStore } from '../store/premiumStore';
import { useGameStore } from '../store/gameStore';
import { campaignEvent, CAMPAIGNS, campaignDelta } from '../engine/campaign';
import { type EventChoice, type GameState } from '../engine/types';
import { calcElectionScore, consistencyCredit, pollChange, rivalPressure } from '../engine/electionEngine';
import { electionNightNote, rival, secondTerm } from '../engine/secondTerm';
import { contactForAnswer, offerCondition } from '../engine/backstage';
import { previewDecision } from '../engine/eventEngine';
import { canRetireAsReformer, generateWarnings } from '../engine/gameLoop';
import { choiceGuide, mandateGuide } from '../engine/mandateGuide';
import { privateHistory, privateMoment } from '../engine/privateLife';
import { NewsPhoto, Portrait, witnesses, type Person } from '../components/StoryArt';
import { Invitation, SarpQuote } from './Hall';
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
    : unlocked ? 'Güven yeterli. Canlı yayında mikrofonu ona verebilirsin.' : 'Güven 2’ye ulaşırsa canlı yayına katılabilir.';
  return <View testID="relationship" style={{gap: 4}} accessible>
    <View style={[s.row, {flexWrap: 'wrap'}]}>
      <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
        {journal && state.campaign && <Portrait who={witnesses[state.campaign.id]} size={34}/>}
        <Text style={s.link}>{arc.name}  ·  {heading}</Text>
      </View>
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

function Outlook({choice, state, stakes}: {choice: EventChoice; state: GameState; stakes: boolean}) {
  // The old advisor pack adds an exact preview, never bonus votes.
  const advisors = usePremiumStore(store => store.allAdvisorsUnlocked);
  const delta = campaignDelta(choice);
  const branch = stakes ? choiceGuide(state, choice) : null;
  const credit = consistencyCredit(state, choice.id);
  const p = state.campaign;
  const event = useGameStore(g => g.currentEvent);
  const contact = contactForAnswer(choice.id);
  const condition = contact && offerCondition(state,contact);
  const capped = state.political.publicSupport >= 100;
  const visible = Object.entries(event ? previewDecision(state, event, choice.id) : choice.immediateEffects)
    .filter(([key,v]) => METRIC_TR[key] && Math.round(v))
    .sort((a,b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, advisors ? 7 : contact ? 4 : 3);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 3 }}>
    {condition && <Text testID="live-condition" style={[b.signal,{color:capped||!condition.active?c.muted:c.green}]}>
      {capped ? 'Destek zaten 100' : condition.active ? 'Ek destek  ·  '+condition.meter+' '+condition.value :
        'Ek destek için '+condition.requirement.toLocaleLowerCase('tr-TR')}
    </Text>}
    {credit > 0 && <Text style={[b.signal,{color:c.gold}]}>Tutarlılık +{credit} oy puanı</Text>}
    {event?.id.startsWith('voice_') && choice.id === 'voice' && <Text style={[b.signal,{color:c.gold}]}>Güven +1</Text>}
    {!!p && delta !== 0 && <Text style={[b.signal, {color: c.gold}]}>{signed(delta)} {CAMPAIGNS[p.id].unit}</Text>}
    {branch?.closes && <Text testID="pledge-risk" style={[b.signal, {color:c.red}]}>Hedef kaçacak</Text>}
    {branch?.secures && <Text testID="pledge-secure" style={[b.signal, {color:c.green}]}>Söz güvende</Text>}
    {visible.map(([key, v]) => <Text key={key} style={[b.signal,
      {color: (key === 'corruption' ? v < 0 : v > 0) ? c.green : c.red}]}>
      {METRIC_TR[key]} {advisors ? signed(v) : v > 0 ? '↑' : '↓'}
    </Text>)}
  </View>;
}

function face(state: GameState, id?: string): Person | undefined {
  const p = state.campaign;
  if (!p || !id) return;
  if (id.startsWith('voice_') && id.endsWith('_10')) return 'Nehir';
  if (id.startsWith('voice_') && id.endsWith('_15')) return p.id === 'mandate' ? 'Voter' : 'Nehir';
  if (id.startsWith('campaign_') || id.startsWith('voice_') || id.startsWith('return_')) {
    if (p.id === 'mandate' && (id.endsWith('_0') || id.endsWith('_4'))) return 'Duru';
    return witnesses[p.id];
  }
}

const percent = (v:number) => '%' + v.toLocaleString('tr-TR',{maximumFractionDigits:1});

export function Briefing({openCabinet,openHall}:{openCabinet:()=>void;openHall:()=>void}) {
  const {height,width} = useWindowDimensions();
  const { gameState: state, currentEvent: event, makeDecision, advanceTurn } = useGameStore();
  const tiny = height <= 610;
  const compact = height < 760 || width < 372 || (event?.choices.length ?? 0) >= 3;
  if (!state) return null;
  const warnings = generateWarnings(state);
  const guess = calcElectionScore(state);
  const who = face(state,event?.id);
  const first = state.campaign?.journal[0];
  const stakes = mandateGuide(state)?.status === 'possible';
  const { currentYear: year, nextElectionYear: vote, yearsInPower } = state.meta;
  const step = year === vote ? 'BUGÜN SEÇİM VAR' : 'SANDIĞA ' + (vote - year) + ' YIL';
  const story = event?.id.startsWith('voice_');
  const active = state.campaign?.outcome === 'active';
  // Let a new debate option appear above the fold. Retain the event indices
  // when dispatching so a restored choice cannot silently switch identity.
  const options = (event?.choices ?? []).map((choice,i)=>({choice,i}));
  if (story && vote === year) {
    const order = (id:string) => id.startsWith('backstage_') ? 0 : id === 'mic' ? 1 : 2;
    options.sort((a,b)=>order(a.choice.id)-order(b.choice.id));
  }
  const pastDecision = story && yearsInPower === 14
    ? state.campaign?.journal.find(row => row.year === year - 4 && row.eventId.endsWith('_11')) : null;
  return <Page style={tiny ? {gap:6,paddingTop:0,paddingHorizontal:10} : compact ? {gap: 8, paddingTop: 3, paddingHorizontal: 12} : {gap: 13, paddingTop: 7}}>
    <Pressable testID="poll-shortcut" accessibilityRole="button" accessibilityHint="Oy tahminini ve kabine hamlelerini açar."
      style={({pressed})=>[s.row,{minHeight:44,gap:6},pressed && s.pressed]} onPress={openCabinet}>
      <View style={{minWidth:76,gap:2}}>
        <Text style={[s.small, {fontSize:12}]}>Anket  ›</Text>
        <Text style={[s.tabular, {fontSize:18, color:guess>=50?c.green:c.red}]}>{percent(guess)}</Text>
      </View>
      {metrics(state).slice(0,3).map(([name,value])=>
        <View key={name} style={{flex:1,gap:2,borderLeftWidth:1,borderColor:c.edge,paddingLeft:6}}>
          <Text style={[s.small,{fontSize:12}]}>{name}</Text>
          <Text style={[s.tabular,{fontSize:17,color:value<35?c.red:c.paper}]}>{Math.round(value)}</Text>
        </View>)}
    </Pressable>
    <View style={[s.sheet,{padding:16,gap:8}, compact && {padding:12,gap:6},tiny && {padding:9,gap:4}]}>
      <View style={[s.row, {flexWrap: 'wrap'}]}>
        <Text style={[s.label, {color: c.stamp}]}>{year}  /  {step}</Text>
        <Text style={[s.small, {color: c.charcoal, fontWeight: '600'}]}>{active ? '0' + (yearsInPower + 1) + ' / 05' : 'Dönem ' + state.meta.termNumber}</Text>
      </View>
      <View style={[s.rule, {backgroundColor: c.line}]} />
      <View style={s.row}>
        <View style={{flex:1, gap:3}}>
          <Text accessibilityRole="header" style={[s.headline, compact && {fontSize:21},tiny && {fontSize:19}]}>{event?.title ?? 'Sakin bir yıl'}</Text>
          {first && yearsInPower === 1 && active && <Text style={[s.small,{color:c.stamp,fontWeight:'600'}]}>Geçen yıl  ·  {first.choice}</Text>}
        </View>
        {who && <Portrait who={who} size={compact ? 46 : 63}/>}
      </View>
      <Text style={[s.lead, compact && {fontSize:16, lineHeight:20},tiny && {fontSize:15,lineHeight:18}]}>{event?.description ?? 'Bu yıl acil karar bekleyen bir konu yok. Kabineye uğrayabilir veya yılı kapatabilirsin.'}</Text>
    </View>
    {!active && <Invitation state={state} open={openHall}/>}
    {active && <PromiseBar state={state} compact={tiny}/>}
    {story && yearsInPower <= 9 && <Relationship state={state} />}
    {pastDecision && <Text testID="previous-policy" style={[s.copy, {color:c.gold}]}>
      {pastDecision.year} kararın  ·  {pastDecision.choice}
    </Text>}
    {!!warnings.length && <Text style={[s.small, {color: c.red}]}>{warnings[0]}</Text>}
    {event ? <>
      {!tiny && <Text style={s.label}>{yearsInPower === 0 ? 'İLK KARARIN  /  BİRİNİ SEÇ' : story ? (year === vote ? 'CANLI YAYIN' : 'KARAR ANI') : (CATEGORY_TR[event.category] ?? 'GÜNDEM') + '  ·  KARAR VER'}</Text>}
      {options.map(({choice,i}) => <Pressable key={choice.id} testID={'choice-' + i}
        accessibilityRole="button" accessibilityHint="Bu kararı uygular ve yılı sonuçlandırır."
        onPress={() => { if (useGameStore.getState().currentEvent === event) makeDecision(i); }}
        style={({pressed}) => [s.panel, b.option, choice.id.startsWith('backstage_') && {borderColor:c.gold,backgroundColor:'#302B25'},choice.id === 'mic' && {borderColor:c.green}, compact && {padding:10,paddingVertical:8,gap:3}, tiny && {paddingVertical:6,gap:2}, pressed && s.pressed]}>
        {choice.id.startsWith('backstage_') && <Text testID="debate-extra" style={s.label}>KULİS  /  {choice.id.slice(10).toLocaleUpperCase('tr-TR')}</Text>}
        <View style={s.row}>
          <Text style={[s.heading, {flex: 1}]}>{choice.label}</Text>
          <Text style={{color: c.gold, fontSize: 20}}>→</Text>
        </View>
        {!!choice.description && <Text style={[s.copy,compact && {fontSize:14,lineHeight:18}]}>{choice.description}</Text>}
        <Outlook state={state} choice={choice} stakes={stakes} />
      </Pressable>)}
    </> : <Button label="Yılı kapat" onPress={advanceTurn} />}
    {yearsInPower === 0 && <Text style={s.small}>Her karar bir yılı bitirir. Sandıkta en az %50 oy al.</Text>}
  </Page>;
}


function PollShift({before,state}: {before:GameState;state:GameState}) {
  const [show,setShow] = React.useState(false);
  const poll = pollChange(before,state);
  const main = poll.factors[0];
  const tone = (v:number) => v<0 ? c.red : v>0 ? c.green : c.paper;
  return <Pressable testID="poll-shift" accessibilityRole="button"
    accessibilityState={{expanded:show}} onPress={()=>setShow(!show)}
    style={({pressed})=>[s.panel,{paddingVertical:12,gap:7},pressed&&s.pressed]}>
    <View style={s.row}>
      <Text style={s.label}>OY TAHMİNİ</Text>
      <Text style={s.small}>{show ? 'Kapat  −' : 'Neden?  +'}</Text>
    </View>
    <View style={[s.row,{flexWrap:'wrap'}]}>
      <Text style={[s.heading,s.tabular]}>{percent(poll.before)} → {percent(poll.after)}</Text>
      <Text style={[s.tabular,{color:tone(poll.delta)}]}>{signed(poll.delta)} puan</Text>
    </View>
    {show ? <View style={{gap:5}} testID="poll-factors">
      {poll.factors.map(f=><View style={s.row} key={f.label}>
        <Text style={s.copy}>{f.label}</Text>
        <Text style={[s.tabular,{color:tone(f.delta)}]}>{signed(f.delta)}</Text>
      </View>)}
      <Text style={s.small}>Karar öncesinden yıl sonuna kadar değişen oy puanları. Yuvarlama nedeniyle toplam farklı görünebilir.</Text>
    </View> : <Text style={s.small}>{main ? 'En büyük etki  ·  ' + main.label + '  ' + signed(main.delta) : 'Anketi etkileyen bir değişim olmadı.'}</Text>}
  </Pressable>;
}

const changeColor = (name:string, delta:number) =>
  (name === 'Yolsuzluk' ? delta < 0 : delta > 0) ? '#126449' : c.stamp;

function TermReview({state}:{state:GameState}) {
  const [opened,toggle] = React.useState(false);
  const p = state.campaign;
  if (!p) return null;
  const note = electionNightNote(p);
  if (!note) return null;
  const entries = p.journal.filter(row=>row.eventId.startsWith('campaign_'+p.id+'_'));
  return <View style={s.panel} testID="term-review">
    <View style={[s.row,{justifyContent:'flex-start'}]}>
      <Portrait who={witnesses[p.id]} size={50}/>
      <View style={{flex:1,gap:3}}>
        <Text style={s.heading}>{note.name}</Text>
        <Text style={[s.small,{color:note.trust ? c.green : c.gold}]}>Güven  {note.trust}/3</Text>
      </View>
    </View>
    <Text style={[s.copy,{color:c.paper}]}>“{note.message}”</Text>
    <View style={s.rule}/>
    <Text style={s.small}>{note.trust ? 'Sözünü tuttun ve 1 güven kazandın.' : 'Sözünü tutamadın. Hâlâ şansın var.'} {p.id === 'mandate' ? 'Sevim’i' : p.id === 'blackout' ? 'Cem’i' : 'Selin’i'} canlı yayına davet etmek için {2-note.trust} puan daha kazan.</Text>
    <Pressable testID="term-recap" accessibilityRole="button" accessibilityState={{expanded:opened}}
      onPress={()=>toggle(!opened)} style={({pressed})=>[s.row,s.touch,pressed && s.pressed]}>
      <Text style={[s.link,{color:c.gold}]}>{opened ? 'Kararları gizle' : 'İlk dönemin kararları'}</Text>
      <Text style={s.heading}>{opened ? '−' : '+'}</Text>
    </Pressable>
    {opened && <View style={{gap:8}} testID="term-ledger">
      {entries.map(row=><View key={row.year} style={s.row}>
        <Text style={s.small}>{row.year}</Text>
        <Text style={[s.copy,{flex:1,color:c.paper}]}>{row.choice}</Text>
        <Text style={[s.small,s.tabular,{color:c.gold}]}>{signed(row.delta)} {CAMPAIGNS[p.id].unit}</Text>
      </View>)}
    </View>}
  </View>;
}

export function Edition() {
  const { gameState: state, turnResult: result, continueTurn, retire, crisisMessage, answerPrivate } = useGameStore();
  const [confirmRetire, setConfirmRetire] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  if (!state || !result) return null;
  const call = privateMoment(state);
  const written = call?.reply && privateHistory(state).find(row=>row.year === state.meta.currentYear - 1);
  const tomorrow = campaignEvent(state);
  const mayRetire = canRetireAsReformer(state);
  const before = result.previousState;
  const p = state.campaign;
  const year = state.meta.currentYear - 1;
  const arc = secondTerm(p);
  const entry = p?.journal.find(item => item.year === year);
  const decision = state.eventHistory.find(item => item.year === year);
  const delayed = before?.hiddenEffectQueue.filter(effect => effect.activateAtYear <= year) ?? [];
  const oldMetrics = before && metrics(before);
  const changes = oldMetrics ? metrics(state).map(([name, value], i) => ({
    name, value, delta: Math.round(value) - Math.round(oldMetrics[i][1]),
  })).filter(m => m.delta).sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta)) : [];
  const win = state.elections.find(e => e.year === year);
  return <View style={s.page}>
    <Page style={{gap:14, paddingTop:12, paddingBottom:18}}>
      <View style={[s.sheet,{gap:9,padding:16}]}>
        <View style={[s.row,{borderBottomColor:c.ink,borderBottomWidth:2,paddingBottom:5}]}>
          <Text style={[s.headline,{fontSize:27,letterSpacing:-1.1}]}>Cumhur</Text>
          <Text style={[s.label,{color:c.stamp}]}>YIL SONU  /  {year}</Text>
        </View>
        {entry && <NewsPhoto event={entry.eventId} choice={entry.choiceId}/>}
        <Text style={{fontSize:14,fontWeight:'700',color:c.stamp}}>{entry?.choice || decision?.chosenLabel || 'Yılın bilançosu'}</Text>
        <Text style={[s.headline,{fontSize:23}]} accessibilityRole="header">{entry?.consequence || decision?.title || 'Bir yıl daha geride kaldı.'}</Text>
        {win && <View testID="ballot-receipt" style={[s.row,b.line,{flexWrap:'wrap'}]}>
          <Text style={[s.link,{color:win.won ? '#126449' : c.stamp}]}>{win.won ? 'Seçimi kazandın' : 'İtirazla görevdesin'}</Text>
          <Text style={[s.tabular,{color:c.ink,fontSize:17}]}>{percent(win.score)}  –  {percent(100-win.score)}</Text>
        </View>}
        {!!win?.fraudDiscovered && <Text style={[s.lead,{color:c.stamp}]}>Sayımdaki müdahale ortaya çıktı. Halk desteği ve dış ilişkiler geriledi.</Text>}
        {!!crisisMessage && !win?.won && <Text style={s.lead}>{crisisMessage}</Text>}
        {changes.length > 0 && <Pressable testID="effects-toggle" accessibilityRole="button"
          accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)}
          style={({pressed})=>[b.line,s.touch,{gap:6}, pressed && s.pressed]}>
          <View style={s.row}>
            <Text style={[s.label,{color:c.charcoal}]}>NET DEĞİŞİM</Text>
            <Text style={{fontWeight:'700',color:c.ink}}>{expanded ? 'Kapat  −' : 'Tüm etkiler  +'}</Text>
          </View>
          {!expanded && <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
            {changes.slice(0,3).map(({name,delta})=><Text key={name} style={[s.tabular,{color:changeColor(name,delta)}]}>{name} {signed(delta)}</Text>)}
          </View>}
        </Pressable>}
        {expanded && <View testID="effects-detail" style={{gap:6}}>
          {changes.map(({name, value, delta}) => <View key={name} style={[s.row,b.line]} accessible>
            <Text style={[s.copy,{color:c.charcoal,flex:1}]}>{name}</Text>
            <Text style={[s.tabular,{color:c.ink,fontSize:16}]}>{Math.round(value) - delta} → {Math.round(value)}</Text>
            <Text style={[s.tabular,{textAlign:'right',minWidth:38,color:changeColor(name,delta)}]}>{signed(delta)}</Text>
          </View>)}
          <Text style={[s.small,{color:c.charcoal}]}>Kararın, yıl içindeki gelişmelerin ve varsa özel yanıtının toplam etkisi.</Text>
        </View>}
      </View>
      {call && <View style={[s.panel,{gap:10}]} testID="private-message">
        <View style={[s.row,{justifyContent:'flex-start'}]}>
          <Portrait who={call.who} size={46}/>
          <View style={{flex:1,gap:2}}>
            <Text style={s.heading}>{call.who}</Text>
            <Text style={s.small}>{call.role}  ·  Özel mesaj</Text>
          </View>
        </View>
        <Text style={[s.copy,{color:c.paper}]}>{call.text}</Text>
        {call.reply ? <View style={{gap:9}} testID="private-reply">
          {!!written && <Text style={[s.link,{alignSelf:'flex-end',color:c.gold}]}>Sen  ·  {written.choice}</Text>}
          <Text style={[s.copy,{color:c.green}]} accessibilityLiveRegion="polite">{call.reply}</Text>
        </View> : call.choices.map((option,i)=>
          <Pressable key={option.id} testID={'private-choice-'+i} accessibilityRole="button"
            onPress={()=>answerPrivate(call.id,option.id)}
            style={({pressed})=>[b.answer,pressed && s.pressed]}>
            <Text style={s.link}>{option.label}</Text>
            <Text style={[s.small,{color:c.gold}]}>{option.hint}</Text>
          </Pressable>)}
      </View>}
      {p && state.meta.yearsInPower <= 5 && <PromiseBar state={state} />}
      {win && state.meta.yearsInPower === 5 && <TermReview state={state}/>}
      {before && !win && <PollShift before={before} state={state}/>}
      {!win && entry?.eventId.startsWith('voice_') && <SarpQuote state={state} year={year}/>}
      {entry?.eventId.startsWith('return_') && <Relationship state={state} />}
      {arc && entry?.eventId.startsWith('voice_') && !arc.debate && <Relationship state={state} />}
      {arc?.legacy && year === arc.start + 5 && <View style={s.panel} testID="story-legacy">
        <Text style={s.label}>{arc.name}  /  {arc.title}</Text>
        <Text style={[s.title, {fontSize:24}]}>{arc.legacy}</Text>
        <Text style={s.copy}>Sarp üçüncü dönemini hedef aldı. Yeni oy tahminini Kabine’de görebilirsin.</Text>
      </View>}
      {state.meta.yearsInPower === 1 && <Text style={s.copy}>İmzan deftere geçti. Gelecek karardan önce Kabine’de üç hamle puanı kullanabilirsin.</Text>}
      {delayed.length > 0 && <View style={s.panel}>
        <Text style={s.label}>GEÇMİŞTEN GELENLER</Text>
        {delayed.map((effect,i) => {
          const source = before?.eventHistory.find(row => row.eventId === effect.sourceEventId);
          return <Text key={i} style={s.copy}>{source && source.year + ' · ' + source.chosenLabel + ' — '}{effect.reason}</Text>;
        })}
      </View>}
      {!!win && p && [5,10].includes(state.meta.yearsInPower) && <Text style={[s.small,{color:c.gold}]}>Yeni dönem  ·  Kulis’te üç görüşme teklifi var.</Text>}
      {win && <Text style={s.copy}>Bir sonraki seçim {state.meta.nextElectionYear} yılında. {arc && year === arc.start + 3 ? arc.name + ' yayından sonra seni görmek istiyor.' : ''}</Text>}
      {result.warnings.map((warning, i) => <Text key={i} style={[s.copy, {color: c.red}]}>{warning}</Text>)}
    </Page>
    <View style={{width:'100%',alignSelf:'center',maxWidth:550,padding:16,paddingTop:9,gap:8,borderTopWidth:1,borderColor:c.edge}}>
      {mayRetire && confirmRetire ? <>
        <Text style={s.copy}>Bu oyun arşive girecek. Sarp’la bir daha seçime çıkmayacaksın.</Text>
        <Button testID="confirm-retire" label="Reformcu olarak bitir" onPress={retire}/>
        <Button secondary testID="cancel-retire" label="Vazgeç" onPress={() => setConfirmRetire(false)}/>
      </> : <>
        {mayRetire && <>
          <Text style={[s.small,{color:c.green}]}>Reformlar tuttu. Görevi şimdi devredebilirsin. Devam edersen bu fırsatı kaybedebilirsin.</Text>
          <Button secondary testID="offer-retire" label="Görevi devret" onPress={() => setConfirmRetire(true)}/>
        </>}
        {call && !call.reply ? <Text style={[s.small,{textAlign:'center'}]}>Devam edersen mesaj yanıtsız kalır.</Text> :
          tomorrow && <Text style={[s.small,{textAlign:'center'}]}>Sırada  ·  {tomorrow.title}</Text>}
        <Button testID="next-year" label={state.meta.currentYear + ' gündemine geç  →'} onPress={continueTurn}/>
      </>}
    </View>
  </View>;
}

export function Journal({state}: {state: GameState}) {
  const p = state.campaign;
  const messages = privateHistory(state);
  return <Page>
    <Text style={s.title}>Karar defteri</Text>
    {p && <PromiseBar state={state} />}
    <Relationship state={state} journal />
    {state.eventHistory.length === 0 && <Text style={s.copy}>İlk kararını verdiğinde sonucu buraya yazılacak.</Text>}
    {[...state.eventHistory].reverse().map((item,i) => {
      const note = p?.journal.find(row => row.year === item.year);
      const message = messages.find(row=>row.year === item.year);
      const visit = state.backstage?.find(row=>row.year===item.year);
      return <View key={item.year + '-' + i} style={s.panel}>
        <Text style={s.label}>{item.year}  /  {item.title}</Text>
        <Text style={s.heading}>{item.chosenLabel}</Text>
        {!!note && <Text style={s.copy}>{note.consequence}</Text>}
        {note && note.delta !== 0 && p && <Text style={{color: c.green}}>{signed(note.delta)} {CAMPAIGNS[p.id].unit}</Text>}
        {visit && <View style={[s.row,{justifyContent:'flex-start'}]} testID={'journal-visit-'+item.year}>
          <Portrait who={visit.person} size={32}/><Text style={[s.link,{flex:1,color:c.gold}]}>Kulis  ·  {visit.person === 'Nehir' ? 'Nehir Sarp' : visit.person}</Text>
        </View>}
        {message && <View testID={'journal-private-'+item.year} style={{gap:7,borderTopColor:c.edge,borderTopWidth:1,paddingTop:9}}>
          <View style={[s.row,{justifyContent:'flex-start'}]}>
            <Portrait who={message.who} size={34}/>
            <Text style={s.link}>{message.who}  ·  Özel mesaj</Text>
          </View>
          <Text style={[s.copy,{color:c.gold}]}>Sen  ·  {message.choice}</Text>
          <Text style={s.copy}>{message.reply}</Text>
        </View>}
      </View>;
    })}
  </Page>;
}

const b = StyleSheet.create({
  answer: { gap:3, borderWidth:1, borderColor:c.edge, backgroundColor:c.ink, borderRadius:10,
    paddingHorizontal:12, paddingVertical:9, minHeight:52 },
  track: { height: 3, borderRadius: 2, backgroundColor: c.edge },
  signal: { fontSize: 13, fontWeight: '700' },
  option: { borderWidth: 1, borderColor: c.edge, gap: 6, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 },
});
