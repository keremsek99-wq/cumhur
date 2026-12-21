import React, {useState} from 'react';
import { Alert, Platform, Switch, Text, View } from 'react-native';
import { Button, Page, c, s } from '../components/Print';
import { isHapticsEnabled, setHapticsEnabled } from '../services/hapticManager';
import { restorePurchases } from '../services/iapService';
import { usePremiumStore } from '../store/premiumStore';
import { expo } from '../app.json';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@cumhur_vibration';
export async function readPreferences() {
  try {
    const vibration = await AsyncStorage.getItem(KEY);
    if (vibration !== null) setHapticsEnabled(vibration === '1');
    else {
      const old = JSON.parse((await AsyncStorage.getItem('@cumhur_settings')) || '{}');
      setHapticsEnabled(old?.vibrationEnabled !== false);
    }
  } catch { /* Keep defaults if preferences are unavailable. */ }
}

export default function SettingsScreen() {
  const [vibration, toggle] = useState(isHapticsEnabled());
  const { busy, hasArchive } = usePremiumStore();
  return <Page>
    <Text style={s.title}>Ayarlar</Text>
    {Platform.OS !== 'web' && <View style={[s.panel, s.row]}>
      <Text style={s.heading}>Dokunsal geri bildirim</Text>
      <Switch accessibilityLabel="Dokunsal geri bildirim" value={vibration}
        trackColor={{true: c.green, false: c.edge}} onValueChange={v => {
          toggle(v); setHapticsEnabled(v);
          void AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => Alert.alert('Bu tercih yalnızca bu oturumda geçerli.'));
        }} />
    </View>}
    <View style={s.panel}>
      <Text style={s.heading}>Nasıl oynanır?</Text>
      <Text style={s.copy}>Her yıl bir karar ver. Öncesinde kabinede en fazla üç hamle puanı harcayabilirsin. Kullanılmayan puanlar devretmez.</Text>
      <Text style={s.copy}>“Hedef kaçacak” uyarısı, o imzadan sonra kalan yıllarda sözünü tutamayacağın anlamına gelir. Yine de %50 oyla kazanabilirsin.</Text>
      <Text style={s.copy}>Yıl sonundaki özel mesajları yanıtlamak isteğe bağlı. Yanıtların sonraki konuşmaları ve dengeleri değiştirir. Karar defterinden tekrar okuyabilirsin.</Text>
      <Text style={s.copy}>İlk seçimi geçince Kulis açılır. İkinci ve üçüncü dönemlerde seçim yılından önce bir kişiyle görüşebilirsin. Görüşme bir hamle puanı tutar ve canlı yayında ek bir yanıt açar.</Text>
      <Text style={s.copy}>Oklar beklenen yönü gösterir. Ekonominin durumu, zorluk ve diğer kararların sonucu değiştirebilir. Yolsuzluk düştükçe işin kolaylaşır.</Text>
      <Text style={s.copy}>Sandıkta en az %50 oy al. Seçim sözünü tutmak desteğini artırır. Bir hedefi tutturup diğerini kaçırabilirsin.</Text>
      <Text style={s.copy}>İlk sözünü tutarsan 1 güven kazanırsın. 8. ve 9. yıllarda iki fırsat daha var. 2 güvenle canlı yayındaki üçüncü seçeneği açarsın. Rakibinin oy oranına etkisini Kabine’de gör.</Text>
    </View>
    {Platform.OS === 'ios' && <>
      <Text style={s.label}>{hasArchive ? 'DOSYA ARŞİVİ AÇIK' : 'APP STORE'}</Text>
      <Button secondary label={busy === 'restoring' ? 'Kontrol ediliyor…' : 'Satın alımları geri yükle'} onPress={async() => {
        if (busy) return;
        try {
          const ids = await restorePurchases();
          Alert.alert(ids.length ? 'Satın alımların geri yüklendi.' : 'Bu hesapta satın alım bulunamadı.');
        } catch { Alert.alert('App Store’a bağlanılamadı.', 'Bağlantını ve Apple hesabını kontrol et.'); }
      }}/>
    </>}
    <Text style={s.small}>Cumhur {expo.version}  ·  Kurgu siyasi simülasyon</Text>
    <Text style={s.small}>Kararlar ve otomatik kayıt bu cihazda saklanır. Uygulamayı silersen dönem geçmişini kaybedebilirsin.</Text>
  </Page>;
}
