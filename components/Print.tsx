import React from 'react';
import { Pressable, Text, StyleSheet, Platform, View, ScrollView, type ViewStyle } from 'react-native';
import type { GameState } from '../engine/types';
import { mandateGuide } from '../engine/mandateGuide';
import { CAMPAIGNS } from '../engine/campaign';

export const c = {
  ink: '#101923', panel: '#1A2A39', edge: '#364C5C', muted: '#C0CFDA',
  paper: '#F8F3E7', line: '#D4CBB9', gold: '#F0B558', green: '#73D5BA',
  red: '#FF9381', stamp: '#9C3324', charcoal: '#38434B',
};
export const serif = Platform.select({ ios: 'Georgia', default: 'serif' });
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.ink },
  body: { flexGrow: 1, padding: 18, gap: 15, maxWidth: 550, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rule: { height: 1, backgroundColor: c.edge },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: c.gold },
  title: { fontFamily: serif, color: c.paper, fontWeight: '700', fontSize: 30, letterSpacing: -0.6 },
  heading: { color: c.paper, fontWeight: '700', fontSize: 17 },
  copy: { color: c.muted, fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, color: c.muted, lineHeight: 18 },
  panel: { backgroundColor: c.panel, borderRadius: 12, padding: 15, gap: 8 },
  sheet: { backgroundColor: c.paper, padding: 18, borderRadius: 9, gap: 10 },
  headline: { fontFamily: serif, color: c.ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.4 },
  lead: { fontSize: 17, color: c.charcoal, lineHeight: 24 },
  link: { color: c.paper, fontSize: 15, fontWeight: '600' },
  nav: { minHeight: 48, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderBottomColor: c.edge },
  button: { minHeight: 54, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16,
    justifyContent: 'center', alignItems: 'center', backgroundColor: c.gold },
  action: { fontSize: 17, fontWeight: '700', color: c.ink, textAlign: 'center' },
  touch: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.68, transform: [{scale: 0.986}] },
  tabular: { fontVariant: ['tabular-nums'], fontWeight: '700' },
});

export function Page({ children, style }: React.PropsWithChildren<{style?: ViewStyle}>) {
  return <ScrollView style={s.page} contentContainerStyle={[s.body, style]}
    keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView>;
}

type Action = { label: string; onPress: () => void; testID?: string; secondary?: boolean };
export function Button({label, onPress, testID, secondary}: Action) {
  return <Pressable testID={testID} accessibilityRole="button" onPress={onPress}
    style={({pressed}) => [s.button, secondary && {backgroundColor: c.panel}, pressed && s.pressed]}>
    <Text style={[s.action, secondary && {color: c.paper}]}>{label}</Text>
  </Pressable>;
}

export function Link({label, onPress, testID}: Action) {
  return <Pressable testID={testID} accessibilityRole="button" onPress={onPress}
    style={({pressed}) => [s.touch, pressed && s.pressed]}><Text style={s.link}>{label}</Text></Pressable>;
}

export function Top({title, back, label = 'Geri'}: {title: string; back: () => void; label?: string}) {
  return <View style={s.nav}>
    <Link label={'‹  ' + label} onPress={back} testID="back" />
    <Text style={[s.label, {flexShrink: 1, textAlign: 'right'}]}>{title.toLocaleUpperCase('tr-TR')}</Text>
  </View>;
}

export const signed = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString('tr-TR', {maximumFractionDigits: 1});

export function PromiseBar({state,compact=false}: {state: GameState;compact?:boolean}) {
  const p = state.campaign;
  if (!p) return null;
  const spec = CAMPAIGNS[p.id];
  const done = p.outcome !== 'active';
  const guide = done ? null : mandateGuide(state);
  const color = p.outcome === 'broken' || guide?.status === 'lost' ? c.red : c.green;
  const title = done ? (p.outcome === 'kept' ? 'SÖZ TUTULDU' : 'SÖZ TUTULAMADI') :
    guide?.status === 'lost' ? 'HEDEF KAÇTI' : guide?.status === 'kept' ? 'SÖZ GÜVENDE' : 'SEÇİM SÖZÜ';
  return <View accessible style={{gap: 7}}>
    <View style={[s.row, {flexWrap: 'wrap'}]}>
      <Text style={[s.label, {color}]}>{title}</Text>
      <Text style={[s.small, s.tabular, {color: c.paper}]}>{p.progress.toLocaleString('tr-TR')} / {spec.target.toLocaleString('tr-TR')} {spec.unit}</Text>
    </View>
    <View style={{height: 5, backgroundColor: c.edge, borderRadius: 3}}>
      <View style={{height: 5, borderRadius: 3, backgroundColor: color,
        width: `${Math.max(0, Math.min(100, p.progress * 100 / spec.target))}%`}} />
    </View>
    {!done && (!compact || guide?.status !== 'possible') && <Text style={s.small}>{guide?.status === 'lost'
      ? 'En fazla ' + guide.maxReachable.toLocaleString('tr-TR') + ' ' + spec.unit + '. Hâlâ seçimi kazanabilirsin.'
      : guide?.advice ?? spec.goal}</Text>}
  </View>;
}

export function metrics(state: GameState) {
  const p = state.political;
  return [
    ['Destek',p.publicSupport], ['Ekonomi',state.economy.score], ['İstikrar',p.stability],
    ['Yolsuzluk',p.corruption], ['Ordu',p.militaryLoyalty], ['Dış ilişkiler',p.foreignRelations],
    ['Medya kontrolü',p.mediaControl], ['Basın özgürlüğü',state.public.pressFreedom],
  ] as const;
}
