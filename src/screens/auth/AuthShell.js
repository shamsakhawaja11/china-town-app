import React, { useEffect } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../theme';
import { restaurantApi } from '../../api/endpoints';
import { assetUri } from '../../api/client';
import { Body, Txt, Logo, Lantern } from '../../components/ui';
function LatticePattern() {
    return (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
                <Pattern id="coins" width="44" height="44" patternUnits="userSpaceOnUse">
                    <Circle cx="22" cy="22" r="15" stroke="#F6D58E" strokeOpacity="0.16" strokeWidth="1.2" fill="none" />
                    <Circle cx="0" cy="0" r="15" stroke="#F6D58E" strokeOpacity="0.16" strokeWidth="1.2" fill="none" />
                    <Circle cx="44" cy="0" r="15" stroke="#F6D58E" strokeOpacity="0.16" strokeWidth="1.2" fill="none" />
                    <Circle cx="0" cy="44" r="15" stroke="#F6D58E" strokeOpacity="0.16" strokeWidth="1.2" fill="none" />
                    <Circle cx="44" cy="44" r="15" stroke="#F6D58E" strokeOpacity="0.16" strokeWidth="1.2" fill="none" />
                    <Rect x="19" y="19" width="6" height="6" stroke="#F6D58E" strokeOpacity="0.2" strokeWidth="1" fill="none" />
                </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#coins)" />
        </Svg>
    );
}

function HangingLantern({ left, right, string, size, delay, swing }) {
    const angle = useSharedValue(0);
    useEffect(() => {
        angle.value = withDelay(
            delay,
            withRepeat(
                withSequence(
                    withTiming(swing, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
                    withTiming(-swing, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
                ),
                -1,
                true,
            ),
        );
    }, [angle, delay, swing]);
    const total = string + size;
    const style = useAnimatedStyle(() => ({
        transform: [{ translateY: -total / 2 }, { rotate: `${angle.value}deg` }, { translateY: total / 2 }],
    }));
    return (
        <Animated.View pointerEvents="none" style={[styles.hanging, { left, right, height: total }, style]}>
            <View style={[styles.string, { height: string }]} />
            <Lantern size={size} />
        </Animated.View>
    );
}

export function AuthShell({ title, subtitle, children }) {
    const insets = useSafeAreaInsets();
    const restaurant = useQuery({ queryKey: ['restaurant'], queryFn: restaurantApi.get, retry: false, staleTime: 300000 });
    const photo = assetUri(restaurant.data?.image_url);
    const bob = useSharedValue(0);
    useEffect(() => {
        bob.value = withRepeat(withSequence(withTiming(-6, { duration: 1600 }), withTiming(0, { duration: 1600 })), -1, true);
    }, [bob]);
    const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
            <LinearGradient colors={['#C8202A', '#9E1B1F', '#6E1214']} style={[styles.hero, { paddingTop: insets.top + 12 }]}>
                {photo ? (
                    <Animated.View entering={FadeIn.duration(500)} style={StyleSheet.absoluteFill}>
                        <Animated.Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                        <LinearGradient
                            colors={['rgba(60,10,8,0.6)', 'rgba(120,20,18,0.45)', 'rgba(150,25,22,0.75)']}
                            locations={[0, 0.5, 1]}
                            style={StyleSheet.absoluteFill}
                        />
                    </Animated.View>
                ) : (
                    <>
                        <View style={styles.circle1} />
                        <View style={styles.circle2} />
                    </>
                )}
                <LatticePattern />
                <HangingLantern left={22} string={insets.top + 10} size={46} delay={0} swing={6} />
                <HangingLantern left={78} string={insets.top + 44} size={30} delay={500} swing={8} />
                <HangingLantern right={22} string={insets.top + 20} size={50} delay={250} swing={5} />
                <HangingLantern right={80} string={insets.top + 52} size={28} delay={800} swing={9} />
                <View style={styles.logoWrap}>
                    <View style={styles.sun} />
                    <View style={styles.sunInner} />
                    <Animated.View style={[styles.logo, bobStyle]}>
                        <Logo size={76} />
                    </Animated.View>
                </View>
                <Txt style={styles.brand}>Chinatown</Txt>
                <View style={styles.taglineRow}>
                    <View style={styles.rule} />
                    <Txt variant="overline" color={colors.onRedGold}>
                        Fine Chinese dining
                    </Txt>
                    <View style={styles.rule} />
                </View>
            </LinearGradient>
            <View style={styles.sheet}>
                <Body contentStyle={{ paddingTop: 28 }}>
                    <Animated.View entering={FadeInDown.springify()} style={{ gap: 4 }}>
                        <Txt variant="h1" style={{ fontSize: 30, lineHeight: 38 }}>
                            {title}
                        </Txt>
                        <Txt variant="body" color={colors.textMuted}>
                            {subtitle}
                        </Txt>
                    </Animated.View>
                    {children}
                </Body>
            </View>
        </View>
    );
}
const styles = StyleSheet.create({
    hero: { height: 320, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden', paddingBottom: 18 },
    hanging: { position: 'absolute', top: 0, alignItems: 'center' },
    string: { width: 1.5, backgroundColor: 'rgba(246,213,142,0.75)' },
    logoWrap: { alignItems: 'center', justifyContent: 'center', width: 76, height: 76, marginBottom: 6 },
    sun: {
        position: 'absolute',
        width: 190,
        height: 190,
        borderRadius: 95,
        borderWidth: 1,
        borderColor: 'rgba(246,213,142,0.3)',
        backgroundColor: 'rgba(246,213,142,0.06)',
    },
    sunInner: {
        position: 'absolute',
        width: 130,
        height: 130,
        borderRadius: 65,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: 'rgba(246,213,142,0.45)',
    },
    brand: {
        fontFamily: fonts.display,
        fontWeight: '700',
        fontSize: 34,
        color: colors.onRedGold,
        letterSpacing: 1,
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowRadius: 12,
        textShadowOffset: { width: 0, height: 2 },
    },
    taglineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rule: { width: 24, height: 1, backgroundColor: 'rgba(246,213,142,0.7)' },
    circle1: {
        position: 'absolute',
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: 'rgba(255,255,255,0.06)',
        top: -90,
        right: -80,
    },
    circle2: {
        position: 'absolute',
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(230,169,58,0.12)',
        bottom: -60,
        left: -50,
    },
    logo: {
        width: 76,
        height: 76,
        borderRadius: 20,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: 'rgba(241,208,143,0.55)',
    },
    sheet: {
        flex: 1,
        marginTop: -28,
        backgroundColor: colors.bg,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        overflow: 'hidden',
        borderTopWidth: 1,
        borderColor: 'rgba(194,144,56,0.3)',
    },
});