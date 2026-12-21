import React, {useState} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Link, Page, c, s } from '../components/Print';
import { HallArt, Portrait } from '../components/StoryArt';
import { backstage, meetingDetail, offerCondition, type BackstagePerson, type BackstageRecord } from '../engine/backstage';
import { privateHistory } from '../engine/privateLife';
import { latestRivalReply, rivalReply } from '../engine/rivalReply';
import { rivalPressure } from '../engine/electionEngine';
import { secondTerm } from '../engine/secondTerm';
import type { GameState } from '../engine/types';
import { useGameStore } from '../store/gameStore';

const names = {Ece:'Ece',Orhan:'Orhan',Nehir:'Nehir Sarp'};
const roles = {Ece:'Kız kardeşin',Orhan:'Partideki yardımcın',Nehir:'Rakibin'};
const partner = {Ece:'Ece’yle',Orhan:'Orhan’la',Nehir:'Nehir’le'};

export function hasHall(state: GameState) {
  return !!state.campaign && state.meta.yearsInPower >= 5 && !state.meta.gameOver;
}

export function Invitation({state,open}:{state:GameState;open:()=>void}) {
  const round = backstage(state);
  if (!round || round.record) return null;
  const last = round.until === state.meta.currentYear + 1;
  const first = [5,10].includes(state.meta.yearsInPower);
  // One visible invitation on entry and a last chance before the vote.
  if (!last && !first) return null;
  return <Pressable testID="hall-invite" accessibilityRole="button" onPress={open}
    style={({pressed})=>[h.invite,pressed&&s.pressed]}>
    <View style={{flexDirection:'row'}}>
      {round.options.map((option,i)=><View key={option.person} style={i ? {marginLeft:-8}:undefined}>
        <Portrait who={option.person} size={32}/>
      </View>)}
    </View>
    <View style={{flex:1}}>
      <Text style={[s.link,{color:c.gold}]}>{last ? 'Yayından önce son fırsat' : 'Kulis  ·  Üç teklif'}</Text>
      <Text style={s.small}>{round.canMeet ? 'Seçim yayınına hazırlan  ·  1 hamle' : 'Görüşme için 1 hamle gerek'}</Text>
    </View>
    <Text style={{fontSize:20,color:c.gold}}>›</Text>
  </Pressable>;
}

export function SarpQuote({state,year}:{state:GameState;year?:number}) {
  const reply = year !== undefined ? rivalReply(state,year) : latestRivalReply(state);
  if (!reply) return null;
  return <View testID="rival-note" style={[s.panel,h.red]}>
    <View style={[s.row,{justifyContent:'flex-start'}]}>
      <Portrait who="Nehir" size={42}/>
      <View style={{flex:1,gap:2}}>
        <Text style={s.link}>Nehir Sarp</Text>
        <Text style={s.small}>{reply.year}  ·  {reply.choice}</Text>
      </View>
    </View>
    <Text style={[s.copy,{color:c.paper}]}>“{reply.quote}”</Text>
  </View>;
}

function MeetingSummary({state,item}:{state:GameState;item:BackstageRecord}) {
  const detail = meetingDetail(state,item);
  if (!detail) return null;
  const decision = state.campaign?.journal.find(j=>j.eventId==='voice_'+state.campaign?.id+'_'+item.term*5);
  const applied = decision?.choiceId === 'backstage_'+item.person;
  return <View style={s.panel} testID={'meeting-record-'+item.term}>
    <View style={[s.row,{justifyContent:'flex-start'}]}>
      <Portrait who={item.person} size={42}/>
      <View style={{flex:1,gap:3}}>
        <Text style={s.heading}>{names[item.person]}</Text>
        <Text style={s.small}>{item.year}  ·  {item.term}. dönem</Text>
      </View>
    </View>
    <Text style={s.link}>{detail.unlock}</Text>
    <Text style={[s.small,{color:applied?c.green:c.muted}]}>{applied ? 'Yayında kullandın. Oyun bitince portresi arşive eklenecek.' :
      decision ? 'Yayında başka bir yanıt verdin.' : 'Seçim yayınındaki ek yanıtın.'}</Text>
  </View>;
}

export function Hall({state,back}:{state:GameState;back:()=>void}) {
  const [focus,choose] = useState<BackstagePerson | null>(null);
  const meet = useGameStore(s=>s.meetBackstage);
  const round = backstage(state);
  const card = round?.options.find(o=>o.person===focus);
  const condition = card && offerCondition(state,card.person);
  const {currentYear, nextElectionYear, termNumber} = state.meta;
  const record = state.backstage?.find(r=>r.term===termNumber);
  const past = (state.backstage ?? []).filter(r=>r.term!==termNumber);
  const spent = state.actionPoints;
  const pressure = rivalPressure(state);
  const arc = secondTerm(state.campaign);
  const history = privateHistory(state);
  const last = card && [...history].reverse().find(x=>x.who===card.person);
  const onAir = nextElectionYear === currentYear;
  if (card && condition && round && !record) return <Page key={card.person} style={{paddingTop:5,gap:12}}>
    <View style={s.row}>
      <Link label="‹  Teklifler" testID="offers" onPress={()=>choose(null)}/>
      <Text style={s.label}>{spent.current}/{spent.max} PUAN</Text>
    </View>
    <View style={[s.sheet,{padding:14}]}>
      <HallArt scene={card.person}/>
      <View style={[s.row,{justifyContent:'flex-start'}]}>
        <Portrait who={card.person} size={44}/>
        <View style={{gap:3}}>
          <Text style={[s.heading,{color:c.ink}]}>{names[card.person]}</Text>
          <Text style={[s.small,{color:c.stamp}]}>{roles[card.person]}</Text>
        </View>
      </View>
      <Text style={[s.lead,{fontSize:16,lineHeight:22}]}>“{card.pitch}”</Text>
    </View>
    <View style={s.panel}>
      <Text style={s.label}>{round.until}  /  CANLI YAYIN</Text>
      <Text style={s.heading}>{card.unlock}</Text>
      <Text style={s.copy}>{card.trade}</Text>
      <View style={s.rule}/>
      <Text testID="offer-condition" style={[s.link,{color:c.green}]}>Ek destek için {condition.requirement.toLocaleLowerCase('tr-TR')}</Text>
      <Text style={s.small}>{condition.reason} Yayın günündeki değer geçerli. Şu an {condition.value}.</Text>
    </View>
    {round.canMeet ? <>
      <Text style={s.small}>Tek görüşme hakkın var. Yayında fikrini değiştirebilirsin.</Text>
      <Button testID="confirm-meeting" label={partner[card.person]+' görüş  ·  1 puan'} onPress={()=>{
        if (useGameStore.getState().gameState !== state) return;
        meet(card.person);
        choose(null);
      }}/>
    </> : <Text style={[s.copy,{color:c.red}]}>{round.until===currentYear+1
      ? 'Puanın kalmadı. Bu seçimde mevcut yanıtlarınla yayına çıkacaksın.'
      : 'Yeterli hamle puanın yok. Gelecek yıl tekrar gelebilirsin.'}</Text>}
    {last && <Text style={s.small}>{last.year} yılında {card.person}’{card.person === 'Ece' ? 'ye' : 'a'} yanıtın  ·  {last.choice}</Text>}
    <Button secondary testID="cancel-meeting" label="Diğer tekliflere bak" onPress={()=>choose(null)}/>
  </Page>;

  return <Page key={record ? 'agreed' : 'directory'} style={{paddingTop:7,gap:12}}>
    <View style={s.row}>
      <Text accessibilityRole="header" style={s.title}>Kulis</Text>
      <Link label="Gündeme dön  →" testID="hall-return" onPress={back}/>
    </View>
    {round && !record ? <>
      <View style={{gap:7}}>
        <Text style={s.label}>{nextElectionYear}  /  SEÇİM YAYINI</Text>
        <Text style={s.heading}>Kiminle masaya oturacaksın?</Text>
        <Text style={s.copy}>{round.until-1} sonuna kadar bir kişiyle görüşebilirsin. Teklifleri okumak ücretsiz.</Text>
      </View>
      {round.options.map(option=><Pressable key={option.person} testID={'meet-'+option.person} accessibilityRole="button"
        accessibilityHint="Teklifi incele. Bu adımda puan harcanmaz."
        onPress={()=>choose(option.person)} style={({pressed})=>[s.panel,h.offer,pressed&&s.pressed]}>
        <Portrait who={option.person} size={54}/>
        <View style={{flex:1,gap:5}}>
          <Text style={[s.link,{fontSize:17}]}>{names[option.person]}</Text>
          <Text style={s.small}>{roles[option.person]}</Text>
          <Text style={[s.copy,{color:c.gold}]}>{option.title}</Text>
        </View>
        <Text style={{fontSize:21,color:c.gold}}>›</Text>
      </Pressable>)}
      <Text style={[s.small,{color:round.canMeet?c.muted:c.red}]} testID="hall-points">Görüşme 1 puan  ·  Kalan {spent.current}/{spent.max} hamle puanı</Text>
    </> : record ? <View style={[s.sheet,{padding:14}]} testID={'booked-'+record.person}>
      <HallArt scene={record.person}/>
      <Text style={[s.label,{color:c.stamp}]}>{record.year}  /  GÖRÜŞME TAMAMLANDI</Text>
      <Text style={[s.headline,{fontSize:23}]}>{meetingDetail(state,record)?.unlock}</Text>
      <Text accessibilityLiveRegion="polite" style={[s.lead,{fontSize:16,lineHeight:22}]}>{partner[record.person]} görüştün. {onAir ? 'Yayında bu yanıtı şimdi kullanabilirsin.' :
        'Bu yanıtı '+nextElectionYear+' seçim yayınında kullanabilirsin.'}</Text>
      <Text style={[s.small,{color:c.charcoal}]}>Kalan {spent.current}/{spent.max} hamle puanı</Text>
    </View> : <Text style={s.copy}>{onAir ? 'Bugün seçim var. Görüşme süresi bitti.' : 'Önceki görüşmelerin ve son açıklamalar burada.'}</Text>}
    {(!!record || onAir) && <Button testID="hall-desk" label={onAir?'Yayına dön  →':'Gündeme dön  →'} onPress={back}/>}
    {!!pressure && <View style={[s.row,{flexWrap:'wrap'}]}>
      <Text style={s.small}>Sarp’ın ankete etkisi</Text>
      <Text style={[s.link,{color:c.red}]}>−{pressure} puan</Text>
    </View>}
    <SarpQuote state={state}/>
    {arc && <Text style={s.copy}>{arc.name}  ·  {arc.legacy || arc.title}  ·  Güven {arc.trust}/3</Text>}
    {past.map(r=><MeetingSummary key={r.term} state={state} item={r}/>)}
  </Page>;
}

const h=StyleSheet.create({
  invite:{minHeight:52,padding:9,flexDirection:'row',gap:10,alignItems:'center',backgroundColor:'#243442',borderRadius:10},
  red:{borderLeftWidth:3,borderColor:'#B65C45'},
  offer:{flexDirection:'row',alignItems:'center',gap:13,minHeight:84,borderWidth:1,borderColor:c.edge},
});
