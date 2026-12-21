import React, { ReactNode, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AP_COSTS } from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { COLORS } from './theme';
import ActionPointsBar from './ActionPointsBar';
import ActionToast from './ActionToast';

export const numberTR = (n: number, digits = 1) => n.toFixed(digits).replace(/\.0+$/, '').replace('.', ',');
export const percent = (n: number) => '%' + numberTR(n);
export const signed = (n: number) => (n > 0 ? '+' : '') + numberTR(n);

export function Cabinet({ children, letters = false }: { children: ReactNode; letters?: boolean }) {
    return (
        <View style={styles.page}>
            {!letters && <ActionPointsBar />}
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                {children}
            </ScrollView>
            <ActionToast />
        </View>
    );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
            {children}
        </View>
    );
}

export function Note({ children }: { children: ReactNode }) {
    return <Text style={styles.note}>{children}</Text>;
}

export function Figures({ values }: { values: [string, string | number][] }) {
    return (
        <View style={styles.figures}>
            {values.map(([label, value]) => (
                <View key={label} accessible accessibilityLabel={label + ', ' + value} style={styles.figure}>
                    <Text style={styles.caption}>{label}</Text>
                    <Text style={styles.number}>{value}</Text>
                </View>
            ))}
        </View>
    );
}

type Move = keyof Pick<ReturnType<typeof useGameStore.getState>,
    'changeInterestRate' | 'printMoney' | 'appointGovernor' | 'transferOffshore' |
    'improveRelation' | 'signTradeAgreement' | 'imposeSanctions' | 'changeMilitarySpending' |
    'launchOperation' | 'makeMafiaDeal' | 'rejectMafiaBoss' | 'exposeMafiaBoss' |
    'suppressProtest' | 'negotiateProtest' | 'togglePressFreedom' | 'changeSocialSpending' |
    'changeIntelligenceFunding' | 'prepareEscape'>;

type ActionProps = {
    move?: Move;
    title: string;
    detail: string;
    run: () => void;
    unavailable?: string;
    confirm?: string;
};

// Confirmation stays next to the proposal. The store rechecks the budget before applying it.
export function Action({ move, title, detail, run, unavailable, confirm }: ActionProps) {
    const [pending, setPending] = useState(false);
    const points = useGameStore(s => s.gameState?.actionPoints);
    useEffect(() => { setPending(false); }, [points]);
    const cost = move ? AP_COSTS[move] : 0;
    const turns = move ? points?.cooldowns[move] ?? 0 : 0;
    const reason = unavailable || (turns ? turns + ' yıl sonra' :
        cost > (points?.current ?? 0) ? 'Puan yetmiyor' : '');
    const price = cost ? cost + ' AP' : '';
    const request = () => {
        if (reason) return;
        if (confirm && !pending) {
            setPending(true);
            return;
        }
        setPending(false);
        run();
    };
    const asking = confirm && pending && !reason;
    return (
        <View style={styles.action}>
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !!reason }}
                accessibilityLabel={[title, price, detail, reason].filter(Boolean).join('. ')}
                disabled={!!reason}
                style={({ pressed }) => [styles.actionBody, pressed && styles.pressed]}
                onPress={() => asking ? setPending(false) : request()}
            >
                <View style={styles.line}>
                    <Text style={[styles.actionName, !!reason && styles.inactive]}>{title}</Text>
                    {!!price && <Text style={[styles.price, !!reason && styles.inactive]}>{price}</Text>}
                </View>
                <Note>{detail}</Note>
                {!!reason && <Text style={styles.reason}>{reason}</Text>}
            </Pressable>
            {!!asking && (
                <View style={styles.confirm}>
                    <Text style={styles.reason}>{confirm}</Text>
                    <View style={styles.line}>
                        <Pressable accessibilityRole="button" style={styles.choice} onPress={() => setPending(false)}>
                            <Text style={styles.cancel}>Vazgeç</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={title + ', onayla'}
                            style={[styles.choice, styles.execute]} onPress={request}>
                            <Text style={styles.apply}>Onayla</Text>
                        </Pressable>
                    </View>
                </View>
            )}
        </View>
    );
}

type FolderProps = {
    title: string;
    meta: string;
    open: boolean;
    toggle: () => void;
    children: ReactNode;
    unread?: boolean;
};

export function Folder({ title, meta, open, toggle, children, unread }: FolderProps) {
    return (
        <View style={styles.folder}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
                style={({ pressed }) => [styles.line, styles.folderRow, pressed && styles.pressed]}
                onPress={toggle}>
                <View style={styles.folderLabel}>
                    <Text style={[styles.caption, unread && styles.reason]}>{meta}</Text>
                    <Text style={styles.subject}>{title}</Text>
                </View>
                <Text accessibilityElementsHidden style={styles.sign}>{open ? '−' : '+'}</Text>
            </Pressable>
            {open && <View style={styles.revealed}>{children}</View>}
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: COLORS.bg.primary },
    content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 30, gap: 16 },
    section: { gap: 9, paddingTop: 4 },
    heading: { fontSize: 21, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontWeight: '700', color: COLORS.text.primary },
    note: { color: '#C0CAD3', fontSize: 14, lineHeight: 20 },
    figures: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 8 },
    figure: { flexGrow: 1, flexBasis: '43%', gap: 3 },
    caption: { color: '#ADC0CF', fontSize: 13, lineHeight: 18, fontWeight: '500' },
    number: { color: COLORS.text.primary, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
    line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    action: { borderRadius: 12, backgroundColor: '#1E2C3B' },
    actionBody: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 12, gap: 5, borderRadius: 12 },
    actionName: { color: COLORS.accent.gold, flex: 1, fontWeight: '700', fontSize: 16 },
    price: { fontSize: 13, fontWeight: '700', color: COLORS.text.primary },
    inactive: { color: '#A3B2C3' },
    pressed: { opacity: 0.65 },
    reason: { color: COLORS.accent.gold, fontWeight: '600', fontSize: 14 },
    confirm: { gap: 10, paddingHorizontal: 14, paddingBottom: 12 },
    choice: { flex: 1, minHeight: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center', padding: 6 },
    cancel: { fontSize: 15, fontWeight: '600', color: COLORS.text.primary },
    execute: { backgroundColor: COLORS.accent.gold },
    apply: { color: COLORS.bg.primary, fontSize: 15, fontWeight: '700' },
    folder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#4A5864' },
    folderRow: { minHeight: 56, paddingVertical: 13 },
    folderLabel: { flex: 1, gap: 4 },
    subject: { color: COLORS.text.primary, fontSize: 17, fontWeight: '600' },
    sign: { color: COLORS.accent.gold, fontSize: 23 },
    revealed: { gap: 9, paddingBottom: 10 },
});
