import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { colors, glow, gradients, radius, shadow } from '../theme';
import { money, num } from '../utils/format';
import { DishImage, Icon, PressableScale, Txt } from './ui';
import { VegBadge } from './MenuItemCard';

function QtyPill({ qty, onChange }) {
    return (
        <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.pill, glow(colors.primary, 0.5)]}>
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <PressableScale haptic onPress={() => onChange?.(qty - 1)} scaleTo={0.85} hitSlop={6} style={styles.pillBtn}>
                <Icon name={qty === 1 ? 'trash-can-outline' : 'minus'} size={14} color={colors.white} />
            </PressableScale>
            <Txt variant="smallMedium" color={colors.white} style={styles.pillQty}>
                {qty}
            </Txt>
            <PressableScale haptic onPress={() => onChange?.(qty + 1)} scaleTo={0.85} hitSlop={6} style={styles.pillBtn}>
                <Icon name="plus" size={14} color={colors.white} />
            </PressableScale>
        </Animated.View>
    );
}

function AddButton({ onAdd, disabled }) {
    return (
        <Animated.View entering={ZoomIn.springify().damping(14)}>
            <PressableScale haptic disabled={disabled} onPress={onAdd} scaleTo={0.88} style={[styles.add, !disabled && glow(colors.primary, 0.5), disabled && styles.addOff]}>
                {!disabled ? <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
                <Icon name="plus" size={20} color={colors.white} />
            </PressableScale>
        </Animated.View>
    );
}

export function DishCard({ item, width, index = 0, qty = 0, onPress, onAdd, onChangeQty }) {
    const rating = num(item.avg_rating);
    const imgH = Math.round(width * 0.78);
    const soldOut = item.is_available === false;
    return (
        <Animated.View entering={FadeInDown.delay(60 + index * 55).springify().damping(16)} style={{ width }}>
            <PressableScale onPress={onPress} scaleTo={0.97} style={[styles.card, shadow(1), soldOut && { opacity: 0.6 }]}>
                <View style={[styles.imgWrap, { height: imgH }]}>
                    <DishImage uri={item.image_url} category={item.category?.name} size="fill" radius={18} />
                    {item.preparation_time_minutes ? (
                        <View style={styles.timeBadge}>
                            <Icon name="clock-outline" size={12} color={colors.text} />
                            <Txt variant="tiny" color={colors.text} style={{ fontWeight: '700' }}>
                                {item.preparation_time_minutes} min
                            </Txt>
                        </View>
                    ) : null}
                    {rating > 0 ? (
                        <View style={styles.rateBadge}>
                            <Icon name="star" size={11} color="#FFC94A" />
                            <Txt variant="tiny" color={colors.white} style={{ fontWeight: '700' }}>
                                {rating.toFixed(1)}
                            </Txt>
                        </View>
                    ) : null}
                    {soldOut ? (
                        <View style={styles.soldOut}>
                            <Txt variant="smallMedium" color={colors.white} style={{ fontWeight: '700' }}>
                                Sold out
                            </Txt>
                        </View>
                    ) : null}
                </View>
                <View style={styles.body}>
                    <Txt variant="bodyMedium" numberOfLines={1} style={styles.name}>
                        {item.name}
                    </Txt>
                    <View style={styles.metaRow}>
                        <Txt variant="tiny" numberOfLines={1} style={{ flexShrink: 1 }}>
                            {item.category?.name ?? 'Chef special'}
                        </Txt>
                        <VegBadge veg={item.isVegetarian} vegan={item.isVegan} />
                    </View>
                    <View style={styles.footer}>
                        <Txt style={styles.price} numberOfLines={1}>
                            {money(item.price)}
                        </Txt>
                        {qty > 0 ? <QtyPill qty={qty} onChange={onChangeQty} /> : <AddButton onAdd={onAdd} disabled={soldOut} />}
                    </View>
                </View>
            </PressableScale>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        padding: 7,
        borderWidth: 1,
        borderColor: colors.border,
    },
    imgWrap: {
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: colors.surfaceAlt,
    },
    timeBadge: {
        position: 'absolute',
        left: 7,
        bottom: 7,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(255,255,255,0.94)',
        borderRadius: radius.pill,
        paddingHorizontal: 7,
        paddingVertical: 3,
    },
    rateBadge: {
        position: 'absolute',
        right: 7,
        top: 7,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(30,12,8,0.62)',
        borderRadius: radius.pill,
        paddingHorizontal: 7,
        paddingVertical: 3,
    },
    soldOut: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(30,12,8,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        paddingHorizontal: 5,
        paddingTop: 8,
        paddingBottom: 3,
        gap: 2,
    },
    name: {
        fontWeight: '700',
        fontSize: 14.5,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 4,
        marginTop: 6,
        minHeight: 36,
    },
    price: {
        fontSize: 15,
        fontWeight: '800',
        color: colors.primary,
        flexShrink: 1,
    },
    add: {
        width: 34,
        height: 34,
        borderRadius: 12,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    addOff: { backgroundColor: colors.textFaint },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 32,
        borderRadius: 16,
        overflow: 'hidden',
        paddingHorizontal: 1,
        backgroundColor: colors.primary,
    },
    pillBtn: { width: 25, height: 28, alignItems: 'center', justifyContent: 'center' },
    pillQty: { minWidth: 16, textAlign: 'center', fontWeight: '800' },
});
