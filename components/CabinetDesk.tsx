import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BALANCE } from '../engine/balanceConfig';
import { cabinetPriority, type Office } from '../engine/cabinetPriority';
import { calcElectionScore, rivalPressure } from '../engine/electionEngine';
import { generateWarnings } from '../engine/gameLoop';
import type { GameState } from '../engine/types';
import { usePremiumStore } from '../store/premiumStore';
import { Link, Page, c, s, serif, signed } from './Print';

export const officeTitles: Record<Office, string> = {
  letters: 'Gelen kutusu', economy: 'Ekonomi', public: 'Halk ve basın', military: 'Ordu',
  diplomacy: 'Diplomasi', mafia: 'Yeraltı', profile: 'Başkanlık',
};

type Props = {
  state: GameState;
  go: (route: Office | 'settings' | 'slots' | 'desk') => void;
};

export function CabinetDesk({ state, go }: Props) {
  const extraSlots = usePremiumStore(p => p.extraSaveSlotsUnlocked);
  const [showWarnings, setShowWarnings] = useState(false);
  const { political, economy, letters, actionPoints: ap, meta } = state;
  const priority = cabinetPriority(state);
  const warnings = generateWarnings(state);
  const score = calcElectionScore(state);
  const pressure = rivalPressure(state);
  const threshold = BALANCE.election.winThreshold;
  const margin = Math.round((score - threshold) * 10) / 10;
  const supportPoints = political.publicSupport * BALANCE.election.supportWeight;
  const details: Record<Office, string> = {
    letters: letters.unreadCount ? letters.unreadCount + ' okunmamış' : 'Yazışmalar',
    economy: 'Enflasyon %' + Math.round(economy.inflation),
    public: 'Destek %' + Math.round(political.publicSupport),
    military: 'Bağlılık ' + Math.round(political.militaryLoyalty),
    diplomacy: 'İlişkiler ' + Math.round(political.foreignRelations),
    mafia: 'Yolsuzluk ' + Math.round(political.corruption),
    profile: 'İstihbarat ve kaçış',
  };

  return <Page style={{ paddingTop: 6, gap: 12 }}>
    <View style={{ gap: 2 }}>
      <View style={[s.row, styles.wrap]}>
        <Text accessibilityRole="header" style={s.title}>Kabine</Text>
        <Link testID="cabinet-return" label="Gündeme dön  →" onPress={() => go('desk')} />
      </View>
      <Text style={s.small}>
        <Text style={[s.tabular, { color: c.gold }]}>{ap.current}/{ap.max} AP</Text>
        {ap.current ? '  ·  Hamle puanların her yıl yenilenir.' : '  ·  Puanların gelecek yıl yenilenir.'}
      </Text>
    </View>

    {priority && <Pressable testID="cabinet-priority" accessibilityRole="button"
      accessibilityHint="İlgili bölümü açar. Henüz puan harcamaz."
      onPress={() => go(priority.office)}
      style={({pressed}) => [s.sheet, styles.recommendation, pressed && s.pressed]}>
      <Text style={[s.headline, {fontSize: 21}]}>{priority.title}</Text>
      <Text style={[s.copy, {color: c.charcoal}]}>{priority.detail}</Text>
      <View style={[s.row, styles.wrap]}>
        <Text style={[s.link, {color: c.stamp}]}>{officeTitles[priority.office]}  →</Text>
        <Text style={styles.cost}>{priority.cost ? priority.cost + ' AP' : 'Ücretsiz'}</Text>
      </View>
    </Pressable>}

    <View style={styles.forecast} testID="cabinet-forecast">
      <View style={[s.row, styles.wrap]}>
        <Text style={s.heading}>{meta.nextElectionYear} oy tahmini</Text>
        <Text style={[styles.vote, {color: margin < 0 ? c.red : c.green}]}>%{score.toLocaleString('tr-TR')}</Text>
      </View>
      <Text style={[s.small, {color: c.paper}]}>
        Kazanmak için %{threshold}  ·  {margin === 0 ? 'Tam sınırdasın' : 'Fark ' + signed(margin) + ' puan'}
      </Text>
      <Text style={s.small}>%{political.publicSupport.toLocaleString('tr-TR', {maximumFractionDigits: 1})} halk desteği oya {supportPoints.toLocaleString('tr-TR', {maximumFractionDigits: 1})} puan katıyor. Ekonomi, medya, istikrar ve skandallar da etkili.</Text>
      {pressure > 0 && <Text style={[s.small, {color: c.gold}]}>Nehir Sarp’ın kampanyası tahmini {pressure} puan düşürdü.</Text>}
    </View>

    {warnings.length > 0 && <View style={{gap: 6}}>
      <Pressable testID="cabinet-warnings" accessibilityRole="button" accessibilityState={{expanded: showWarnings}}
        onPress={() => setShowWarnings(!showWarnings)}
        style={({pressed}) => [s.row, s.touch, pressed && s.pressed]}>
        <Text style={[s.link, {flex: 1, color: c.red}]}>{warnings.length} uyarı</Text>
        <Text style={s.link}>{showWarnings ? 'Gizle  −' : 'Göster  +'}</Text>
      </Pressable>
      {showWarnings && warnings.map((note,i) => <Text key={i} style={s.copy}>{note}</Text>)}
    </View>}

    <View style={styles.directory}>
      {(Object.keys(officeTitles) as Office[]).map(id =>
        <Pressable key={id} testID={'office-' + id} accessibilityRole="button" onPress={() => go(id)}
          style={({pressed}) => [s.row, styles.office, pressed && s.pressed]}>
          <Text style={[s.heading, {flex: 1}]}>{officeTitles[id]}</Text>
          <Text style={[s.small, styles.detail, id === 'letters' && letters.unreadCount > 0 && {color:c.gold}]}>
            {details[id]}
          </Text>
          <Text accessibilityElementsHidden style={styles.chevron}>›</Text>
        </Pressable>
      )}
    </View>
    {extraSlots && <Link label="Ayrı bir kayıt oluştur" onPress={() => go('slots')} />}
    <Link label="Ayarlar ve oyun kuralları" onPress={() => go('settings')} />
  </Page>;
}

const styles = StyleSheet.create({
  wrap: { flexWrap: 'wrap', rowGap: 2 },
  recommendation: { gap: 6, padding: 14 },
  cost: { color: c.charcoal, fontWeight: '700', fontSize: 13 },
  forecast: { gap: 4, paddingHorizontal: 2 },
  vote: { fontFamily: serif, fontWeight: '700', fontSize: 25, fontVariant: ['tabular-nums'] },
  directory: { borderTopWidth: 1, borderColor: c.edge },
  office: { minHeight: 51, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.edge },
  detail: { textAlign: 'right', maxWidth: '44%' },
  chevron: { fontSize: 21, color: c.muted },
});
