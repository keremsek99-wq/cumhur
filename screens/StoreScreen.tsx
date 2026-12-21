import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CAMPAIGNS, openingChoices, sampleFollowUp, campaignDelta } from '../engine/campaign';
import { NewsPhoto, Portrait } from '../components/StoryArt';
import { c, serif } from '../components/Print';
import { purchaseArchive, refreshCatalog, restorePurchases } from '../services/iapService';
import { usePremiumStore } from '../store/premiumStore';

type Props = { initialFile: FileId; onClose: () => void; onPlay: (id:FileId) => void };

const files = [
  { id: 'blackout', who: 'Cem', prompt: 'Tek trafo kaldı. Cem telsizde. “Hastanenin pili kırk dakika dayanır. Fabrikada da gece vardiyası var.”' },
  { id: 'press', who: 'Selin', prompt: 'Selin aynı hastane için iki açılış faturası buldu. Birinde kampanya saymanının imzası var. Baskıya on dakika kaldı.' },
] as const;
type FileId = typeof files[number]['id'];

// The sample owns only its local choice indices and never opens a purchase sheet.
function Sample({ id }: { id: FileId }) {
  const [picked, pick] = useState<number | null>(null);
  const [next, advance] = useState(false);
  const [second, resolve] = useState<number | null>(null);
  const choices = openingChoices(id);
  const selected = picked === null ? null : choices[picked];
  const follow = selected && sampleFollowUp(id, selected.id);
  const result = second === null ? null : follow?.choices[second];
  const reset = () => { pick(null); advance(false); resolve(null); };
  if (selected && next && follow) return <View style={s.result}>
    <Text style={s.chosen}>2. yıl  ·  {selected.label}</Text>
    <Text accessibilityRole="header" testID="preview-title" style={s.title}>{follow.title}</Text>
    {result ? <>
      <Text style={s.chosen}>{result.label}</Text>
      <Text accessibilityLiveRegion="polite" testID="sample-ending" style={s.copy}>{result.consequence}</Text>
      <View style={s.rule}/>
      <Text style={s.chosen}>İki yılda {campaignDelta(selected)+result.pledgeDelta} / {CAMPAIGNS[id].target} {CAMPAIGNS[id].unit}</Text>
      <Text style={s.copy}>Sandığa üç karar kaldı. Tam oyunda ilk yıldan başlarsın.</Text>
      <Pressable testID="sample-other" accessibilityRole="button" onPress={()=>resolve(null)}
        style={({pressed})=>[s.reset,pressed&&s.pressed]}>
        <Text style={s.toggleText}>İkinci kararı değiştir</Text>
      </Pressable>
    </> : <>
      <Text style={s.copy}>{follow.description}</Text>
      {follow.choices.map((choice,i)=><Pressable key={choice.id} testID={'sample-'+i}
        accessibilityRole="button" onPress={()=>resolve(i)} style={({pressed})=>[s.option,pressed&&s.pressed]}>
        <Text style={s.optionText}>{choice.label}</Text>
        <Text style={s.optionDetail}>{choice.description}</Text>
      </Pressable>)}
    </>}
    <Pressable testID="preview-reset" accessibilityRole="button" onPress={reset}
      style={({pressed})=>[s.reset,pressed&&s.pressed]}>
      <Text style={s.toggleText}>İlk karara dön</Text>
    </Pressable>
  </View>;
  if (selected) return (
    <View style={s.result}>
      <Text style={s.chosen}>{selected.label}</Text>
      <NewsPhoto event={'campaign_' + id + '_0'} choice={selected.id}/>
      <Text testID="preview-result" accessibilityLiveRegion="polite" style={s.copy}>
        {selected.consequence ?? selected.description}
      </Text>
      {follow && <Pressable testID="preview-next" accessibilityRole="button" onPress={()=>advance(true)}
        style={({pressed})=>[s.option,pressed&&s.pressed]}>
        <Text style={s.optionText}>İkinci yılı oyna  →</Text>
      </Pressable>}
      <Pressable testID="preview-reset" accessibilityRole="button" onPress={reset}
        style={({ pressed }) => [s.reset, pressed && s.pressed]}>
        <Text style={s.toggleText}>Diğer seçeneği dene</Text>
      </Pressable>
    </View>
  );
  return (
    <View style={s.options}>
      {choices.slice(0, 2).map((choice, index) => (
        <Pressable key={choice.id} testID={'preview-choice-' + index} accessibilityRole="button"
          onPress={() => pick(index)} style={({ pressed }) => [s.option, pressed && s.pressed]}>
          <Text style={s.optionText}>{choice.label}</Text>
          <Text style={s.optionDetail}>{choice.description}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function StoreScreen({ initialFile, onClose, onPlay }: Props) {
  const { hasArchive, price, busy, note, awaitingApproval } = usePremiumStore();
  const [preview, setPreview] = useState<FileId | null>(initialFile);
  const [lastSample, remember] = useState<FileId>(initialFile);
  const ios = Platform.OS === 'ios';
  useEffect(() => { void refreshCatalog(); }, []);

  const action = hasArchive ? () => onPlay(preview || lastSample) : price ? purchaseArchive : refreshCatalog;
  const disabled = !action || (!hasArchive && (!!busy || awaitingApproval || !ios));
  const label = hasArchive ? CAMPAIGNS[preview || lastSample].title + '  ·  Oyunu ayarla' :
    busy === 'buying' ? 'App Store onayı bekleniyor…' :
    busy === 'loading' || busy === 'restoring' ? 'Kontrol ediliyor…' :
    awaitingApproval ? 'Onay bekleniyor' :
    price ? `Arşivi satın al  ·  ${price}` : 'Fiyatı yeniden dene';

  return (
    <View style={s.screen}>
      <View style={s.nav}>
        <Pressable testID="back" accessibilityRole="button" onPress={onClose} hitSlop={6}
          style={({ pressed }) => [s.back, pressed && s.pressed]}>
          <Text style={s.link}>‹  Geri</Text>
        </Pressable>
        <Text style={[s.tag, hasArchive && s.green]}>{hasArchive ? 'ARŞİV AÇIK' : 'EK SENARYOLAR'}</Text>
      </View>
      <ScrollView contentContainerStyle={s.body}>
        <Text accessibilityRole="header" style={s.heading}>Dosya Arşivi</Text>
        <Text style={s.intro}>Her iki hikâyenin ilk iki yılını ücretsiz oyna. Kayıtlı oyunun değişmez.</Text>

        <View style={s.files}>
          {(initialFile === 'press' ? [...files].reverse() : files).map(({ id, who, prompt }) => {
            const file = CAMPAIGNS[id];
            const open = preview === id;
            const toggle = open ? 'Önizlemeyi kapat' : 'İlk kararı dene';
            return (
              <View key={id} style={s.file}>
                <View style={s.byline}>
                  <Portrait who={who} size={46} />
                  <View style={s.page}>
                    <Text style={s.title}>{file.title}</Text>
                    <Text style={s.goal}>{file.goal}</Text>
                  </View>
                </View>
                <Text style={s.copy}>{open ? prompt : file.description}</Text>
                {open && <Sample id={id} />}
                <Pressable testID={'preview-' + id} accessibilityRole="button"
                  accessibilityState={{ expanded: open }} accessibilityLabel={file.title + ', ' + toggle}
                  onPress={() => {remember(id); setPreview(open ? null : id);}}
                  style={({ pressed }) => [s.toggle, pressed && s.pressed]}>
                  <Text style={s.toggleText}>{toggle}</Text>
                  <Text style={s.symbol}>{open ? '−' : '+'}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <Text style={s.terms}>
          {hasArchive ? 'İki senaryo da hesabında açık.' :
            ios ? 'Tek ödeme ile kalıcı erişim. Ana oyun ücretsiz.' :
            'Satın alma ve geri yükleme iOS uygulamasında kullanılabilir.'}
        </Text>
        {(ios || hasArchive) && (
          <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }}
            onPress={() => { void action?.(); }}
            style={({ pressed }) => [s.cta, hasArchive && s.owned, disabled && s.disabled, pressed && s.pressed]}>
            <Text style={s.ctaText}>{label}</Text>
          </Pressable>
        )}
        {!!note && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.note}>{note}</Text>}
        {ios && (
          <Pressable accessibilityRole="button" disabled={!!busy} accessibilityState={{ disabled: !!busy }}
            onPress={() => { void restorePurchases().catch(() => undefined); }}
            style={({ pressed }) => [s.restore, !!busy && s.disabled, pressed && s.pressed]}>
            <Text style={s.link}>{busy === 'restoring' ? 'Geri yükleniyor…' : 'Satın alımları geri yükle'}</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const { ink, paper, gold, green } = c;
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink },
  body: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 18 },
  nav: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  back: { minHeight: 48, justifyContent: 'center', minWidth: 58 },
  link: { color: paper, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  tag: { flexShrink: 1, color: gold, letterSpacing: 1.5, fontWeight: '700', fontSize: 11, textAlign: 'right' },
  green: { color: green },
  heading: { color: paper, fontFamily: serif, fontSize: 37, fontWeight: '700', marginVertical: 10 },
  intro: { color: '#C6CDD1', fontSize: 16, lineHeight: 23 },
  files: { marginVertical: 18, gap: 12 },
  file: { backgroundColor: paper, borderRadius: 10, paddingTop: 15, paddingHorizontal: 15, gap: 10 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  page: { flex: 1, gap: 3 },
  title: { fontSize: 21, fontWeight: '700', fontFamily: serif, color: ink },
  copy: { fontSize: 15, lineHeight: 21, color: '#354551' },
  goal: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: '#196050' },
  toggle: { minHeight: 46, borderTopWidth: 1, borderColor: c.line, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  toggleText: { flexShrink: 1, color: ink, fontWeight: '700', fontSize: 15 },
  symbol: { color: ink, fontSize: 22 },
  optionDetail: { fontSize:14, lineHeight:19, color:c.muted, marginTop:3, textAlign:'center' },
  options: { gap: 8 },
  option: { minHeight: 46, padding: 11, justifyContent: 'center', borderRadius: 8, backgroundColor: c.panel },
  optionText: { color: paper, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  rule: { height:1,backgroundColor:c.line,marginVertical:6 },
  result: { borderLeftWidth: 3, borderColor: '#196050', paddingLeft: 12, gap: 5 },
  chosen: { color: '#196050', fontSize: 15, fontWeight: '700' },
  reset: { minHeight: 44, justifyContent: 'center' },
  terms: { color: '#C6CDD1', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 12 },
  cta: { minHeight: 54, backgroundColor: gold, padding: 14, borderRadius: 12, justifyContent: 'center' },
  owned: { backgroundColor: green },
  ctaText: { color: ink, fontWeight: '700', fontSize: 17, textAlign: 'center' },
  note: { color: paper, marginTop: 15, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  restore: { minHeight: 52, marginTop: 6, justifyContent: 'center' },
  pressed: { opacity: 0.74 },
  disabled: { opacity: 0.62 },
});
