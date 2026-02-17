// ─────────────────────────────────────────
// Cumhur — Premium Store Screen
// Glassmorphic product cards with gold accents
// ─────────────────────────────────────────

import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Animated,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { usePremiumStore } from '../store/premiumStore';
import {
    getProducts,
    purchaseProduct,
    restorePurchases,
    isIAPConnected,
    PRODUCT_IDS,
    type ProductInfo,
} from '../services/iapService';

// ── Product Card Component ───────────────────
function ProductCard({
    product,
    owned,
    onPurchase,
    purchasing,
}: {
    product: ProductInfo;
    owned: boolean;
    onPurchase: () => void;
    purchasing: boolean;
}) {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (owned) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(glowAnim, {
                        toValue: 1,
                        duration: 2000,
                        useNativeDriver: false,
                    }),
                    Animated.timing(glowAnim, {
                        toValue: 0,
                        duration: 2000,
                        useNativeDriver: false,
                    }),
                ])
            ).start();
        }
    }, [owned]);

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.97,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 3,
            useNativeDriver: true,
        }).start();
    };

    const borderColor = owned
        ? glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [COLORS.accent.gold + '40', COLORS.accent.gold + '80'],
        })
        : COLORS.bg.glassBorder;

    return (
        <Animated.View
            style={[
                styles.productCard,
                { transform: [{ scale: scaleAnim }] },
                owned && styles.productCardOwned,
            ]}
        >
            <Animated.View
                style={[
                    styles.productCardInner,
                    { borderColor: borderColor as any },
                ]}
            >
                {/* Icon + Info */}
                <View style={styles.productHeader}>
                    <View style={[styles.productIconBg, owned && styles.productIconBgOwned]}>
                        <Text style={styles.productIcon}>{product.icon}</Text>
                    </View>
                    <View style={styles.productInfo}>
                        <Text style={styles.productTitle}>{product.title}</Text>
                        <Text style={styles.productDesc}>{product.description}</Text>
                    </View>
                </View>

                {/* Price / Status */}
                <View style={styles.productFooter}>
                    {owned ? (
                        <View style={styles.ownedBadge}>
                            <Text style={styles.ownedText}>✓ SATIN ALINDI</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={styles.buyButton}
                            onPress={onPurchase}
                            onPressIn={handlePressIn}
                            onPressOut={handlePressOut}
                            disabled={purchasing}
                            activeOpacity={0.8}
                        >
                            {purchasing ? (
                                <ActivityIndicator color="#000" size="small" />
                            ) : (
                                <>
                                    <Text style={styles.buyPrice}>{product.price}</Text>
                                    <Text style={styles.buyLabel}>SATIN AL</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    )}

                    {product.isConsumable && !owned && (
                        <Text style={styles.consumableHint}>Tekrarlanabilir</Text>
                    )}
                </View>
            </Animated.View>
        </Animated.View>
    );
}

// ── Main Store Screen ────────────────────────
export default function StoreScreen() {
    const { isOwned, unlockProduct, restoreProducts: restoreToStore } = usePremiumStore();
    const [purchasing, setPurchasing] = useState<string | null>(null);
    const [restoring, setRestoring] = useState(false);
    const headerAnim = useRef(new Animated.Value(0)).current;

    const products = getProducts();

    useEffect(() => {
        Animated.timing(headerAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
        }).start();
    }, []);

    const handlePurchase = async (productId: string) => {
        setPurchasing(productId);
        try {
            const result = await purchaseProduct(productId);
            if (result.success) {
                unlockProduct(productId);
                Alert.alert('🎉 Başarılı!', 'Satın alma tamamlandı. Keyfini çıkarın!');
            } else if (result.error && result.error !== 'İptal edildi') {
                Alert.alert('Hata', result.error);
            }
        } catch (e: any) {
            Alert.alert('Hata', 'Beklenmeyen bir hata oluştu');
        } finally {
            setPurchasing(null);
        }
    };

    const handleRestore = async () => {
        setRestoring(true);
        try {
            const restored = await restorePurchases();
            if (restored.length > 0) {
                restoreToStore(restored);
                Alert.alert(
                    '✓ Geri Yüklendi',
                    `${restored.length} satın alma başarıyla geri yüklendi.`
                );
            } else {
                Alert.alert(
                    'Bilgi',
                    'Geri yüklenecek satın alma bulunamadı.'
                );
            }
        } catch (e) {
            Alert.alert('Hata', 'Geri yükleme başarısız oldu');
        } finally {
            setRestoring(false);
        }
    };

    const connected = isIAPConnected();

    return (
        <LinearGradient
            colors={[COLORS.gradient.primaryStart, COLORS.bg.primary, COLORS.bg.primary]}
            style={styles.gradient}
        >
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* ── Header ─── */}
                    <Animated.View
                        style={[
                            styles.header,
                            {
                                opacity: headerAnim,
                                transform: [{
                                    translateY: headerAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [-20, 0],
                                    }),
                                }],
                            },
                        ]}
                    >
                        <Text style={styles.headerIcon}>💎</Text>
                        <View>
                            <Text style={styles.headerTitle}>Premium Mağaza</Text>
                            <Text style={styles.headerSubtitle}>
                                Stratejik avantajlarınızı genişletin
                            </Text>
                        </View>
                    </Animated.View>

                    {/* ── Connection Status ─── */}
                    {!connected && (
                        <View style={styles.offlineBanner}>
                            <Text style={styles.offlineIcon}>📡</Text>
                            <Text style={styles.offlineText}>
                                Mağaza çevrimdışı — geliştirme modunda fiyatlar tahminidir
                            </Text>
                        </View>
                    )}

                    {/* ── Featured Product (Advisor Pack) ─── */}
                    {products.filter(p => p.id === PRODUCT_IDS.ADVISOR_PACK).map(product => (
                        <View key={product.id} style={styles.featuredSection}>
                            <View style={styles.featuredBadge}>
                                <Text style={styles.featuredBadgeText}>⭐ ÖNE ÇIKAN</Text>
                            </View>
                            <ProductCard
                                product={product}
                                owned={isOwned(product.id)}
                                onPurchase={() => handlePurchase(product.id)}
                                purchasing={purchasing === product.id}
                            />
                        </View>
                    ))}

                    {/* ── All Products ─── */}
                    <Text style={styles.sectionTitle}>🛒 Tüm Ürünler</Text>

                    {products
                        .filter(p => p.id !== PRODUCT_IDS.ADVISOR_PACK)
                        .map(product => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                owned={isOwned(product.id)}
                                onPurchase={() => handlePurchase(product.id)}
                                purchasing={purchasing === product.id}
                            />
                        ))}

                    {/* ── Restore Button ─── */}
                    <TouchableOpacity
                        style={styles.restoreButton}
                        onPress={handleRestore}
                        disabled={restoring}
                        activeOpacity={0.7}
                    >
                        {restoring ? (
                            <ActivityIndicator color={COLORS.accent.gold} size="small" />
                        ) : (
                            <Text style={styles.restoreText}>
                                🔄 Satın Alımları Geri Yükle
                            </Text>
                        )}
                    </TouchableOpacity>

                    {/* ── Legal ─── */}
                    <View style={styles.legal}>
                        <Text style={styles.legalText}>
                            Satın almalar Apple hesabınız üzerinden işlenir.
                        </Text>
                        <Text style={styles.legalText}>
                            Otomatik yenileme yoktur. Geri ödeme politikası Apple'ın
                            standart koşullarına tabidir.
                        </Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ═══════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    content: {
        padding: SPACING.xl,
        paddingTop: SPACING.giant,
        paddingBottom: SPACING.giant * 2,
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        marginBottom: SPACING.xxl,
    },
    headerIcon: { fontSize: 36 },
    headerTitle: {
        fontSize: 26,
        fontWeight: '900',
        color: COLORS.text.primary,
        letterSpacing: 1,
    },
    headerSubtitle: {
        fontSize: 12,
        color: COLORS.text.muted,
        fontWeight: '600',
        marginTop: 2,
    },

    // Offline banner
    offlineBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        backgroundColor: COLORS.accent.gold + '10',
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
    },
    offlineIcon: { fontSize: 16 },
    offlineText: {
        flex: 1,
        fontSize: 11,
        color: COLORS.accent.gold,
        fontWeight: '600',
    },

    // Featured
    featuredSection: {
        marginBottom: SPACING.lg,
    },
    featuredBadge: {
        alignSelf: 'flex-start',
        backgroundColor: COLORS.accent.gold + '20',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.full,
        marginBottom: SPACING.sm,
    },
    featuredBadgeText: {
        fontSize: 10,
        fontWeight: '900',
        color: COLORS.accent.gold,
        letterSpacing: 1.5,
    },

    // Section
    sectionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.text.primary,
        letterSpacing: 0.5,
        marginBottom: SPACING.lg,
        marginTop: SPACING.sm,
    },

    // Product Card
    productCard: {
        marginBottom: SPACING.md,
    },
    productCardOwned: {
        opacity: 0.85,
    },
    productCardInner: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.xl,
        padding: SPACING.lg,
        borderWidth: 1,
        borderColor: COLORS.bg.glassBorder,
    },

    productHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: SPACING.md,
        marginBottom: SPACING.md,
    },
    productIconBg: {
        width: 48,
        height: 48,
        borderRadius: RADIUS.lg,
        backgroundColor: COLORS.bg.cardElevated,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    productIconBgOwned: {
        backgroundColor: COLORS.accent.gold + '15',
        borderColor: COLORS.accent.gold + '30',
    },
    productIcon: { fontSize: 24 },
    productInfo: { flex: 1 },
    productTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.text.primary,
        letterSpacing: 0.3,
    },
    productDesc: {
        fontSize: 12,
        color: COLORS.text.secondary,
        marginTop: 4,
        lineHeight: 17,
    },

    productFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    // Buy button
    buyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        backgroundColor: COLORS.accent.gold,
        paddingVertical: SPACING.sm + 2,
        paddingHorizontal: SPACING.lg,
        borderRadius: RADIUS.full,
        minWidth: 130,
        justifyContent: 'center',
    },
    buyPrice: {
        fontSize: 14,
        fontWeight: '900',
        color: '#000',
    },
    buyLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: 'rgba(0,0,0,0.5)',
        letterSpacing: 1,
    },

    // Owned badge
    ownedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.accent.gold + '15',
        paddingVertical: SPACING.sm,
        paddingHorizontal: SPACING.lg,
        borderRadius: RADIUS.full,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '30',
    },
    ownedText: {
        fontSize: 11,
        fontWeight: '900',
        color: COLORS.accent.gold,
        letterSpacing: 1.5,
    },

    consumableHint: {
        fontSize: 10,
        color: COLORS.text.muted,
        fontWeight: '600',
        fontStyle: 'italic',
    },

    // Restore
    restoreButton: {
        alignItems: 'center',
        paddingVertical: SPACING.lg,
        marginTop: SPACING.lg,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
        backgroundColor: COLORS.bg.card,
    },
    restoreText: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.accent.gold,
        letterSpacing: 0.5,
    },

    // Legal
    legal: {
        marginTop: SPACING.xl,
        gap: SPACING.xs,
    },
    legalText: {
        fontSize: 10,
        color: COLORS.text.muted,
        textAlign: 'center',
        lineHeight: 15,
    },
});
