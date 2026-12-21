import { frontPage } from '../engine/frontPage';
import React, {useEffect, useRef, useState} from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Page, Top, c, s } from '../components/Print';
import { Portrait } from '../components/StoryArt';
import { CAMPAIGNS } from '../engine/campaign';
import { contacts, distinctions } from '../engine/legacy';
import { getReplayStart, type GameHistoryEntry } from '../services/saveManager';
import { useGameStore } from '../store/gameStore';

type Props = {past: GameHistoryEntry[]; honors: string[]; canRetry: boolean; back: () => void};

function Report({item, first}: {item:GameHistoryEntry; first:boolean}) {
  const article = Object.prototype.hasOwnProperty.call(frontPage,item.endingType)
    ? frontPage[item.endingType as keyof typeof frontPage] : undefined;
  const title = item.campaignId && CAMPAIGNS[item.campaignId]?.title;
  return <View style={s.sheet}>
    <Text style={[s.label, {color:c.stamp}]}>{first ? 'SON OYUN  /  ' : ''}{item.year}  ·  {title || 'Serbest oyun'}</Text>
    <Text style={[s.headline,{fontSize:23}]}>{article?.[0] ?? item.playerName}</Text>
    <Text style={[s.lead,{fontSize:16,lineHeight:21}]}>{article ? item.playerName+'  ·  '+(item.finalScore??0)+' puan' : item.endingReason || 'Dönem bitti.'}</Text>
    {!!item.privateLegacy && <Text style={[s.small,{color:c.charcoal}]}>{item.privateLegacy}</Text>}
    {!!item.storyLegacy && <Text style={[s.link,{color:c.stamp}]}>{item.storyLegacy}</Text>}
    <View style={[s.rule,{backgroundColor:c.line}]}/>
    <Text style={[s.small,{color:c.charcoal}]}>{item.yearsInPower} yıl  ·  %{Math.round(item.publicSupport)} destek{item.electionWins !== undefined ? '  ·  '+item.electionWins+' seçim zaferi' : ''}</Text>
    {item.promiseKept !== undefined && <Text style={[s.link,{color:item.promiseKept?'#166955':c.stamp}]}>
      {item.promiseKept ? 'Söz tutuldu' : 'Söz tutulamadı'}
    </Text>}
  </View>;
}

export default function History({past,honors,canRetry,back}:Props) {
  const [more, show] = useState(false);
  const [year, setYear] = useState<number|null>(null);
  const [failed, error] = useState(false);
  const [busy, pending] = useState(false);
  const inFlight = useRef(false);
  const last = past[0];
  const id = last?.id;
  useEffect(()=>{
    let stopped = false;
    setYear(null);
    if (id && canRetry) void getReplayStart(id).then(value=>{if(!stopped) setYear(value);});
    return ()=>{stopped=true;};
  },[id,canRetry]);
  const retry = async () => {
    if(!id || !year || !canRetry || inFlight.current) return;
    inFlight.current = true;
    pending(true);
    if(!await useGameStore.getState().replayHistory(id)) {
      inFlight.current = false;
      pending(false);
      error(true);
    }
  };
  const earned = distinctions.filter(item=>honors.includes(item.id));
  const locked = distinctions.filter(item=>!honors.includes(item.id));
  const portraits = contacts.filter(person=>honors.includes(person.id));
  return <>
    <Top title="Geçmiş dönemler" back={()=>{if(!inFlight.current) back();}}/>
    <Page>
      <View style={s.row}>
        <Text style={[s.title,{flex:1,fontSize:26}]}>Siyasi hayatın</Text>
        <Text style={[s.small,s.tabular]}>Rekor  {Math.max(0,...past.map(p=>p.finalScore??0))} / 100</Text>
      </View>
      {last && <Report item={last} first/>}
      {!!year && canRetry && <View style={{gap:6}}>
        <Button label={busy ? 'Dönem açılıyor…' : year+' yılından tekrar oyna  →'} testID="replay-history" onPress={retry}/>
        <Text style={[s.small,{textAlign:'center',color:failed?c.red:c.muted}]}>{failed
          ? 'Dönem açılamadı. Mevcut kaydın korundu.'
          : 'Son dönemin ilk kararına dön. Bu sonuç arşivde kalır.'}</Text>
      </View>}
      <View style={[s.panel,{gap:12}]}>
        <View style={s.row}>
          <Text style={s.label}>KULİS PORTRELERİ</Text>
          <Text style={s.link}>{portraits.length} / {contacts.length}</Text>
        </View>
        <View style={s.row}>
          {contacts.map(({person,id})=>{
            const won = honors.includes(id);
            return <View key={person} testID={'memory-'+person} style={{flex:1,alignItems:'center',gap:6}}>
              <View style={{opacity:won?1:0.42,padding:3,borderColor:won?c.green:c.muted,borderRadius:40,borderWidth:1.5}}>
                <Portrait who={person} size={50}/>
              </View>
              <Text style={[s.link,{color:won?c.green:c.muted,fontSize:14}]}>{won?'✓ ':''}{person}</Text>
            </View>;
          })}
        </View>
        <Text style={s.small}>{portraits.length===3?'Üç teklifi de yayında kullandın.'
          :'İlk seçimi kazan. Kuliste görüştüğün kişinin teklifini yayında kullanıp oyunu bitir.'}</Text>
      </View>
      <View style={s.panel}>
        <Text style={s.label}>BAŞARILAR  /  {earned.length} · {distinctions.length}</Text>
        {earned.map(item=><Text key={item.id} style={[s.link,{color:c.green}]}>✓  {item.title}</Text>)}
        {!!locked.length && <Pressable testID="unearned" accessibilityRole="button" accessibilityState={{expanded:more}}
          onPress={()=>show(!more)} style={({pressed})=>[s.touch,pressed&&s.pressed]}>
          <Text style={s.link}>{more?'Hedefleri gizle  −':locked.length+' hedefi göster  +'}</Text>
        </Pressable>}
        {more && locked.map(item=><View key={item.id} style={{gap:2}}>
          <Text style={s.link}>{item.title}</Text>
          <Text style={s.small}>{item.goal}</Text>
        </View>)}
      </View>
      {past.length>1 && <Text style={s.label}>ÖNCEKİ OYUNLAR  /  {past.length-1}</Text>}
      {past.slice(1).map(item=><Report key={item.id} item={item} first={false}/>)}
    </Page>
  </>;
}
