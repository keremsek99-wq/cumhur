import React, {useEffect, useState} from 'react';
import {Alert, Text, View} from 'react-native';
import {getAllSlotMetas, type SaveMeta, saveToSlot, deleteSlot} from '../services/saveManager';
import {useGameStore} from '../store/gameStore';
import {usePremiumStore} from '../store/premiumStore';
import {Link, Page, Top, s} from './Print';

type Props = {onClose: () => void; onLoad?: (id: number) => void};
export default function Slots({onClose, onLoad}: Props) {
  const extra = usePremiumStore(p => p.extraSaveSlotsUnlocked);
  const game = useGameStore(g => g.gameState);
  const [slots, update] = useState<(SaveMeta | null)[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {void getAllSlotMetas(extra).then(update);}, [extra]);
  const write = async (id: number, remove: boolean) => {
    if (!extra || busy || id === 0) return;
    setBusy(true);
    const ok = remove ? await deleteSlot(id) : game && await saveToSlot(id,game);
    if (!ok) Alert.alert('Kayıt işlemi başarısız oldu.');
    update(await getAllSlotMetas(extra));
    setBusy(false);
  };
  function ask(id: number, label: string, action: () => void) {
    if (busy) return;
    Alert.alert(label, 'Bu işlem geri alınamaz.', [
      {text: 'Vazgeç', style: 'cancel'}, {text:'Onayla',style:'destructive',onPress:action},
    ]);
  }
  return <>
    <Top title="Kayıtlar" back={onClose} />
    <Page>
      {slots.map((entry,id) => <View style={s.panel} key={id}>
        <Text style={s.label}>{id ? 'KAYIT ' + id : 'OTOMATİK KAYIT'}</Text>
        <Text style={s.heading}>{entry ? entry.year + '  ·  ' + entry.playerName : 'Boş'}</Text>
        {!!entry && <Text style={s.copy}>{new Date(entry.timestamp).toLocaleString('tr-TR')}</Text>}
        {!busy && <View style={s.row}>
          {onLoad && entry && <Link label="Yükle" onPress={() => {
            if (id && slots[0]) ask(id, 'Otomatik kaydın değişecek.', () => onLoad(id));
            else onLoad(id);
          }} />}
          {!onLoad && id > 0 && <Link label="Kaydet" onPress={() => entry ?
            ask(id,'Önceki kaydın değişecek.',() => void write(id,false)) : void write(id,false)}/>}
          {entry && id > 0 && <Link label="Sil" onPress={() => ask(id,'Bu kayıt silinsin mi?',() => void write(id,true))}/>}
        </View>}
      </View>)}
    </Page>
  </>;
}
