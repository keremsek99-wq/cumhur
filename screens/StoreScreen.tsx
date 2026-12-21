import React, { useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CAMPAIGNS } from '../engine/campaign';
import { purchaseArchive, refreshCatalog, restorePurchases } from '../services/iapService';
import { usePremiumStore } from '../store/premiumStore';

type Props = { onClose?: () => void; onPlay?: () => void };

const files = [CAMPAIGNS.blackout, CAMPAIGNS.press];

export default function StoreScreen({ onClose, onPlay }: Props) {
  const { hasArchive, price, busy, note, awaitingApproval } = usePremiumStore();
  const ios = Platform.OS === 'ios';
  useEffect(() => { void refreshCatalog(); }, []);

  const action = hasArchive ? onPlay : price ? purchaseArchive : refreshCatalog;
  const disabled = !action || (!hasArchive && (!!busy || awaitingApproval || !ios));
  const label = hasArchive ? 'Senaryo seç' :
    busy === 'buying' ? 'App Store onayı bekleniyor…' :
    busy === 'loading' || busy === 'restoring' ? 'Kontrol ediliyor…' :
    awaitingApproval ? 'Onay bekleniyor' :
    price ? `Arşivi satın al  ·  ${price}` : 'Fiyatı yeniden dene';

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.body}>
      <View style={s.nav}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={6}
          style={({ pressed }) => [s.back, pressed && s.pressed]}>
          <Text style={s.link}>‹  Geri</Text>
        </Pressable>
        <Text style={[s.tag, hasArchive && s.green]}>{hasArchive ? 'ARŞİV AÇIK' : 'EK SENARYOLAR'}</Text>
      </View>
      <Text accessibilityRole="header" style={s.heading}>Dosya Arşivi</Text>
      <Text style={s.intro}>Cem’in şehrine elektrik götür veya Selin’le bir ihale dosyasını aç. İkinci dönemde kimin sana güveneceğini kararların belirler.</Text>

      <View style={s.files}>
        {files.map((file, index) => (
          <View key={file.title} accessible style={s.file}>
            <View style={s.spine}><Text style={s.number}>0{index + 1}</Text></View>
            <View style={s.page}>
              <Text style={s.title}>{file.title}</Text>
              <Text style={s.copy}>{file.description}</Text>
              <Text style={s.goal}>{file.goal}</Text>
            </View>
          </View>
        ))}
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
  );
}

const ink = '#101923';
const paper = '#F8F3E7';
const gold = '#E7AF55';
const green = '#73D5BA';
const serif = Platform.select({ ios: 'Georgia', default: 'serif' });
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink },
  body: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 18 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  back: { minHeight: 48, justifyContent: 'center', minWidth: 58 },
  link: { color: paper, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  tag: { flexShrink: 1, color: gold, letterSpacing: 1.5, fontWeight: '700', fontSize: 11, textAlign: 'right' },
  green: { color: green },
  heading: { color: paper, fontFamily: serif, fontSize: 37, fontWeight: '700', marginVertical: 10 },
  intro: { color: '#C6CDD1', fontSize: 16, lineHeight: 23 },
  files: { marginVertical: 24, gap: 12 },
  file: { flexDirection: 'row', backgroundColor: paper, borderRadius: 10, paddingVertical: 17 },
  spine: { paddingHorizontal: 13, borderRightWidth: 1, borderColor: '#D4C8B2' },
  number: { fontVariant: ['tabular-nums'], fontWeight: '700', color: '#805116', fontSize: 15 },
  page: { flex: 1, paddingHorizontal: 14, gap: 6 },
  title: { fontSize: 21, fontWeight: '700', fontFamily: serif, color: ink },
  copy: { fontSize: 15, lineHeight: 21, color: '#354551' },
  goal: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: '#196050' },
  terms: { color: '#C6CDD1', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 12 },
  cta: { minHeight: 54, backgroundColor: gold, padding: 14, borderRadius: 12, justifyContent: 'center' },
  owned: { backgroundColor: green },
  ctaText: { color: ink, fontWeight: '700', fontSize: 17, textAlign: 'center' },
  note: { color: paper, marginTop: 15, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  restore: { minHeight: 52, marginTop: 6, justifyContent: 'center' },
  pressed: { opacity: 0.74 },
  disabled: { opacity: 0.62 },
});
