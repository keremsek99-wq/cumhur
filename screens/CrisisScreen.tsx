import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useGameStore } from '../store/gameStore';
import { CrisisType } from '../engine/types';
import { hapticTap, hapticWarning } from '../services/hapticManager';

const bulletins: Record<CrisisType, [string, string]> = {
    coup: [
        'Sarayın kapısında tanklar',
        'Genelkurmaydan iki telefon geldi. Biri teslim olmanı istiyor. Diğeri hâlâ emrini bekliyor.',
    ],
    revolution: [
        'Meydanlar doldu',
        'Göstericiler meclis kapısına dayandı. Bir heyet görüşmek istiyor. Polis barikatı kaldırmak için emir bekliyor.',
    ],
    assassination: [
        'Konvoy yola çıkmadı',
        'Koruma müdürü aracın kapısını kapattı. İstihbarat, güzergâhta bir suikast planı olduğunu bildiriyor.',
    ],
};

// The engine resolves these effects on success. The two exits always end the run.
const choices: Record<string, [string, string]> = {
    resist: ['Sadık birlikleri çağır', 'Darbeyi önlersen ordu ve halk desteğin artar.'],
    negotiate: ['Generallerle masaya otur', 'Anlaşma koltuğunu korur. Halkın güveni azalır, yolsuzluk artar.'],
    flee: ['Ülkeyi terk et', 'Başkentten ayrılır, iktidarı bırakırsın.'],
    suppress: ['Meydanı boşalt', 'Ayaklanma biterse bile desteğin düşer ve dış ilişkiler bozulur.'],
    reform: ['Heyetle reformda anlaş', 'Halkın güvenini geri kazanabilirsin. Ekonomiye yük getirir.'],
    resign: ['İstifa et', 'Görevi barışçıl biçimde devredersin.'],
    intelligence: ['İstihbarat ekibini gönder', 'Planı durdurursan istihbarat ağın güçlenir.'],
    announce: ['Kameraların karşısına geç', 'Halkın desteği artabilir. Panik istikrarı sarsar.'],
    bunker: ['Sığınağa geç', 'Günü atlatsan da itibarın ve ordu desteğin azalır.'],
};

export default function CrisisScreen() {
    const { pendingCrisis, handleCrisis } = useGameStore();
    const [confirmExit, setConfirmExit] = useState(false);
    if (!pendingCrisis) return null;
    const { options, state, type } = pendingCrisis;
    const [title, description] = bulletins[type];

    return (
        <ScrollView style={s.page} contentContainerStyle={s.body}>
            <View style={s.masthead}>
                <Text style={s.label}>ACİL OTURUM</Text>
                <Text style={s.year}>{state.meta.currentYear}</Text>
            </View>
            <View style={s.paper}>
                <Text style={s.title} accessibilityRole="header">{title}</Text>
                <Text style={s.story}>{description}</Text>
            </View>
            <Text style={s.prompt}>Görevde kalma ihtimalin</Text>
            {options.map(option => {
                const exit = option.id === 'resign' || option.id === 'flee';
                const [name, detail] = choices[option.id] ?? [option.label, option.description];
                const probability = '%' + Math.round(option.successChance);
                const commit = () => {
                    if (useGameStore.getState().pendingCrisis === pendingCrisis) handleCrisis(option.id);
                };

                if (exit && confirmExit) {
                    return (
                        <View key={option.id} style={[s.card, s.exit]}>
                            <Text style={s.action} accessibilityRole="header">Görevi bırakıyor musun?</Text>
                            <Text style={s.detail}>Bu karar oyunu bitirir.</Text>
                            <View style={s.confirmation}>
                                <Pressable accessibilityRole="button" onPress={() => { hapticTap(); setConfirmExit(false); }}
                                    style={({ pressed }) => [s.control, pressed && s.pressed]}>
                                    <Text style={s.action}>Vazgeç</Text>
                                </Pressable>
                                <Pressable accessibilityRole="button" onPress={commit}
                                    style={({ pressed }) => [s.control, s.end, pressed && s.pressed]}>
                                    <Text style={[s.action, s.dark]}>{name}</Text>
                                </Pressable>
                            </View>
                        </View>
                    );
                }
                return (
                    <Pressable key={option.id} accessibilityRole="button"
                        accessibilityLabel={name + '. ' + (exit ? 'Oyunu bitirir.' : 'Görevde kalma ihtimalin ' + probability + '.') + ' ' + detail}
                        onPress={() => {
                            if (!exit) return commit();
                            hapticWarning();
                            setConfirmExit(true);
                        }}
                        style={({ pressed }) => [s.card, exit && s.exit, pressed && s.pressed]}>
                        <View style={s.row}>
                            <Text style={s.action}>{name}</Text>
                            <Text style={[s.rate, exit && s.label]}>{exit ? 'OYUN BİTER' : probability}</Text>
                        </View>
                        <Text style={s.detail}>{detail}</Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

const ink = '#101923';
const ivory = '#F8F3E7';
const coral = '#FFA68F';
const s = StyleSheet.create({
    page: { flex: 1, backgroundColor: ink },
    body: { padding: 20, gap: 12, maxWidth: 540, width: '100%', alignSelf: 'center' },
    masthead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
    label: { color: coral, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
    year: { color: ivory, fontSize: 16, fontWeight: '700' },
    paper: { backgroundColor: ivory, padding: 18, borderTopWidth: 5, borderTopColor: '#BD4132', borderRadius: 6, gap: 10 },
    title: { color: ink, fontSize: 30, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontWeight: '700' },
    story: { color: ink, fontSize: 16, lineHeight: 23 },
    prompt: { fontSize: 15, fontWeight: '600', color: '#C0CFD9', marginTop: 6 },
    card: { gap: 7, borderColor: '#415566', borderWidth: 1, borderRadius: 14, padding: 16, backgroundColor: '#1A2A39' },
    exit: { backgroundColor: ink, borderColor: '#855951' },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
    action: { color: ivory, fontSize: 17, fontWeight: '700', flexShrink: 1 },
    detail: { color: '#CDD8E1', fontSize: 15, lineHeight: 21 },
    rate: { color: '#73D5BA', fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
    confirmation: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    control: { minHeight: 48, padding: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 10, flexGrow: 1 },
    end: { backgroundColor: coral },
    dark: { color: ink },
    pressed: { opacity: 0.65 },
});
