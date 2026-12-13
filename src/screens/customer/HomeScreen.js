import React, { useMemo, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
    Extrapolation,
    FadeIn,
    FadeInDown,
    FadeInRight,
    ZoomIn,
    interpolate,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { menuApi, notificationsApi, ordersApi, restaurantApi, reviewsApi } from '../../api/endpoints';
import { assetUri } from '../../api/client';
import { colors, fonts, radius, shadow } from '../../theme';
import { ago, compact, money, openState } from '../../utils/format';
import { orderStatus } from '../../utils/status';
import { useCart } from '../../hooks/useCart';
import { Appear, EmptyState, Icon, IconButton, PressableScale, PulseDot, Skeleton, Stars, Txt, Lantern } from '../../components/ui';
import { CartBar } from '../../components/CartBar';
import { DishCard } from '../../components/DishCard';

const HERO = 300;
const GAP = 12;
const POPULAR = 'popular';

function fmtClock(t) {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function GlassButton({ icon, onPress, badge }) {
    return (
        <PressableScale haptic onPress={onPress} scaleTo={0.9} style={[styles.glass, shadow(1)]}>
            <Icon name={icon} size={21} color={colors.text} />
            {badge ? (
                <View style={styles.glassBadge}>
                    <Txt variant="tiny" color={colors.white} style={{ fontWeight: '800', fontSize: 9.5 }}>
                        {badge > 9 ? '9+' : badge}
                    </Txt>
                </View>
            ) : null}
        </PressableScale>
    );
}

function InfoCell({ icon, title, sub, color, onPress, last }) {
    return (
        <PressableScale onPress={onPress} disabled={!onPress} scaleTo={0.96} style={[styles.infoCell, !last && styles.infoDivider]}>
            <View style={[styles.infoIcon, { backgroundColor: `${color}1A` }]}>
                <Icon name={icon} size={17} color={color} />
            </View>
            <View style={{ flex: 1 }}>
                <Txt variant="smallMedium" color={colors.text} numberOfLines={1} style={{ fontWeight: '800' }}>
                    {title}
                </Txt>
                <Txt variant="tiny" numberOfLines={1}>
                    {sub}
                </Txt>
            </View>
        </PressableScale>
    );
}

function OfferCard({ item, index }) {
    const [failed, setFailed] = useState(false);
    const photo = assetUri(item.photo);
    return (
        <Animated.View entering={FadeInRight.delay(200 + index * 80).springify().damping(15)}>
            <PressableScale haptic onPress={item.onPress} scaleTo={0.96} style={[styles.offer, { backgroundColor: item.tint }, shadow(1)]}>
                <View style={styles.offerThumb}>
                    {photo && !failed ? (
                        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
                    ) : (
                        <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
                            <Icon name={item.icon} size={26} color={colors.white} />
                        </LinearGradient>
                    )}
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Icon name={item.icon} size={15} color={item.accent} />
                        <Txt variant="bodyMedium" style={{ fontWeight: '800' }} numberOfLines={1}>
                            {item.label}
                        </Txt>
                    </View>
                    <Txt variant="tiny" numberOfLines={2}>
                        {item.sub}
                    </Txt>
                </View>
                <View style={[styles.offerGo, { backgroundColor: item.accent }]}>
                    <Icon name="arrow-right" size={16} color={colors.white} />
                </View>
            </PressableScale>
        </Animated.View>
    );
}

function Tab({ label, active, onPress }) {
    const bar = useSharedValue(active ? 1 : 0);
    React.useEffect(() => {
        bar.value = withTiming(active ? 1 : 0, { duration: 260 });
    }, [active, bar]);
    const barStyle = useAnimatedStyle(() => ({ opacity: bar.value, transform: [{ scaleX: 0.3 + bar.value * 0.7 }] }));
    return (
        <PressableScale haptic onPress={onPress} scaleTo={0.94} style={styles.tab}>
            <Txt
                variant="bodyMedium"
                color={active ? colors.primary : colors.textMuted}
                style={{ fontWeight: active ? '800' : '600' }}
                numberOfLines={1}
            >
                {label}
            </Txt>
            <Animated.View style={[styles.tabBar, barStyle]} />
        </PressableScale>
    );
}

export function HomeScreen() {
    const nav = useNavigation();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const { cart, add, setQty, remove, qtyOf, lineOf } = useCart();
    const [tab, setTab] = useState(POPULAR);
    const restaurant = useQuery({ queryKey: ['restaurant'], queryFn: restaurantApi.get });
    const tables = useQuery({ queryKey: ['tables', 'live'], queryFn: restaurantApi.liveTables, refetchInterval: 30000 });
    const categories = useQuery({ queryKey: ['categories'], queryFn: menuApi.categories });
    const popular = useQuery({
        queryKey: ['menu', 'popular'],
        queryFn: () => menuApi.items({ sortBy: 'rating', order: 'desc', limit: 8 }),
    });
    const byCategory = useQuery({
        queryKey: ['menu', 'home-category', tab],
        queryFn: () => menuApi.items({ categoryId: tab, limit: 8 }),
        enabled: tab !== POPULAR,
    });
    const reviews = useQuery({
        queryKey: ['reviews', 'restaurant', 'home'],
        queryFn: () => reviewsApi.restaurant({ limit: 5, withComment: true }),
    });
    const active = useQuery({ queryKey: ['orders', 'active'], queryFn: () => ordersApi.mine('active'), refetchInterval: 20000 });
    const pending = useQuery({ queryKey: ['reviews', 'pending'], queryFn: reviewsApi.pending });
    const unread = useQuery({ queryKey: ['notifications', 'unread'], queryFn: notificationsApi.unread, refetchInterval: 30000 });

    const scrollY = useSharedValue(0);
    const onScroll = useAnimatedScrollHandler((e) => {
        scrollY.value = e.contentOffset.y;
    });
    const heroStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: interpolate(scrollY.value, [-120, 0, HERO], [-60, 0, HERO * 0.5], Extrapolation.CLAMP) },
            { scale: interpolate(scrollY.value, [-160, 0], [1.4, 1], Extrapolation.CLAMP) },
        ],
    }));
    const heroTextStyle = useAnimatedStyle(() => ({
        opacity: interpolate(scrollY.value, [0, HERO * 0.45], [1, 0], Extrapolation.CLAMP),
        transform: [{ translateY: interpolate(scrollY.value, [0, HERO * 0.45], [0, -18], Extrapolation.CLAMP) }],
    }));
    const barStyle = useAnimatedStyle(() => ({
        opacity: interpolate(scrollY.value, [HERO - 140, HERO - 70], [0, 1], Extrapolation.CLAMP),
    }));

    const r = restaurant.data;
    const open = openState(r?.opening_time, r?.closing_time);
    const tableList = tables.data?.tables ?? [];
    const freeTables = tableList.filter((t) => t.isAvailable).length;
    const cartCount = cart?.itemCount ?? 0;
    const cardW = (width - 40 - GAP) / 2;
    const current = tab === POPULAR ? popular : byCategory;
    const dishes = (current.data?.items ?? []).slice(0, 8);
    const tabs = useMemo(() => [{ id: POPULAR, name: 'Popular' }, ...(categories.data ?? [])], [categories.data]);
    const tabName = tabs.find((t) => t.id === tab)?.name ?? 'Popular';

    const refreshing = restaurant.isRefetching || popular.isRefetching;
    const refresh = () => {
        restaurant.refetch();
        tables.refetch();
        categories.refetch();
        popular.refetch();
        if (tab !== POPULAR) byCategory.refetch();
        reviews.refetch();
        active.refetch();
        pending.refetch();
    };
    const changeQty = (menuItemId, qty) => {
        const line = lineOf(menuItemId);
        if (!line) return;
        if (qty <= 0) remove.mutate(line.id);
        else setQty.mutate({ lineId: line.id, quantity: qty });
    };
    const activeOrder = active.data?.items[0];
    const toReview = pending.data?.[0];
    const offers = [
        {
            icon: 'silverware-fork-knife',
            label: 'Dine in',
            sub: tables.data ? `${freeTables} tables free right now` : 'Pick your table',
            photo: '/uploads/dine-in.jpg',
            colors: ['#E8503F', colors.primaryDark],
            tint: '#FFF1EE',
            accent: colors.primary,
            onPress: () => nav.navigate('TablePicker', { mode: 'walkin' }),
        },
        {
            icon: 'shopping-outline',
            label: 'Takeaway',
            sub: 'Order now, pick up hot',
            photo: '/uploads/takeaway.jpg',
            colors: ['#F0B44C', '#C9771B'],
            tint: '#FFF6E6',
            accent: '#C9771B',
            onPress: () => nav.navigate('Tabs', { screen: 'Menu' }),
        },
        {
            icon: 'calendar-star',
            label: 'Book a table',
            sub: 'Reserve for later today',
            photo: '/uploads/book-table.jpg',
            colors: ['#5A140D', '#2A0B07'],
            tint: '#F4EEFA',
            accent: '#6A3FA0',
            onPress: () => nav.navigate('TablePicker', { mode: 'booking' }),
        },
    ];

    const fabBottom = useSharedValue(16);
    React.useEffect(() => {
        fabBottom.value = withSpring(cartCount > 0 ? 16 + 58 + 12 : 16, { damping: 16, stiffness: 160 });
    }, [cartCount, fabBottom]);
    const fabStyle = useAnimatedStyle(() => ({ bottom: fabBottom.value }));

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Animated.ScrollView
                onScroll={onScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: cartCount > 0 ? 190 : 120 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.white} progressViewOffset={insets.top + 40} />
                }
            >
                <Animated.View style={[{ height: HERO }, heroStyle]}>
                    {r?.image_url ? (
                        <Animated.Image entering={FadeIn.duration(500)} source={{ uri: assetUri(r.image_url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    ) : (
                        <LinearGradient colors={['#5A140D', colors.primaryDark, '#E0583F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
                            {['noodles', 'food-variant', 'bowl-mix', 'pot-steam', 'cup', 'food-drumstick'].map((ic, i) => (
                                <Icon
                                    key={ic}
                                    name={ic}
                                    size={70 + (i % 3) * 18}
                                    color="rgba(255,255,255,0.08)"
                                    style={{ position: 'absolute', left: (i * 73) % 330, top: 40 + ((i * 97) % 200) }}
                                />
                            ))}
                        </LinearGradient>
                    )}
                    <LinearGradient
                        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(20,6,4,0.72)']}
                        locations={[0, 0.3, 0.55, 1]}
                        style={StyleSheet.absoluteFill}
                    />
                    <Animated.View style={[styles.heroText, heroTextStyle]}>
                        <View style={styles.heroChip}>
                            <PulseDot color={open.open ? '#4ADE80' : '#F87171'} size={7} />
                            <Txt variant="tiny" color={colors.white} style={{ fontWeight: '700', letterSpacing: 0.4 }}>
                                {open.open ? `OPEN NOW · UNTIL ${fmtClock(r?.closing_time)}` : `CLOSED · OPENS ${fmtClock(r?.opening_time)}`}
                            </Txt>
                        </View>
                        <Txt style={styles.heroTitle} numberOfLines={2}>
                            Authentic Chinese,{'\n'}made fresh daily
                        </Txt>
                    </Animated.View>
                </Animated.View>

                <View style={styles.sheet}>
                    {restaurant.isLoading ? (
                        <View style={{ gap: 12, paddingTop: 16 }}>
                            <Skeleton height={60} r={18} />
                            <Skeleton height={20} width="70%" />
                            <Skeleton height={64} r={18} />
                        </View>
                    ) : r ? (
                        <View style={{ gap: 16 }}>
                            <View style={styles.idRow}>
                                <Animated.View entering={ZoomIn.delay(80).springify().damping(14)} style={[styles.logoRing, shadow(3)]}>
                                    <LinearGradient colors={['#E6403A', colors.primary, colors.primaryDark]} style={styles.logo}>
                                        <Lantern size={38} />
                                    </LinearGradient>
                                </Animated.View>
                                <Animated.View entering={FadeInRight.delay(140).springify()} style={styles.idText}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Txt numberOfLines={1} style={styles.name}>
                                            {r.name ?? 'Chinatown'}
                                        </Txt>
                                        <Icon name="check-decagram" size={20} color="#2F80ED" />
                                    </View>
                                    <PressableScale onPress={() => nav.navigate('RestaurantReviews')} scaleTo={0.97} style={styles.ratingRow}>
                                        <Icon name="star" size={16} color="#F5A524" />
                                        <Txt variant="bodyMedium" style={{ fontWeight: '800' }}>
                                            {Number(r.rating ?? 0).toFixed(1)}
                                        </Txt>
                                        <Txt variant="small">({compact(r.review_count ?? 0)} reviews)</Txt>
                                        <View style={styles.dot} />
                                        <Txt variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                                            Chinese cuisine
                                        </Txt>
                                    </PressableScale>
                                </Animated.View>
                            </View>

                            <Animated.View entering={FadeInDown.delay(180).springify().damping(15)} style={[styles.infoStrip, shadow(1)]}>
                                <InfoCell
                                    icon="clock-outline"
                                    title={open.open ? 'Open now' : 'Closed'}
                                    sub={open.open ? `Till ${fmtClock(r.closing_time)}` : `Opens ${fmtClock(r.opening_time)}`}
                                    color={open.open ? colors.success : colors.danger}
                                />
                                <InfoCell
                                    icon="table-chair"
                                    title={tables.data ? `${freeTables} free` : `${tableList.length || '–'} tables`}
                                    sub="Tables now"
                                    color={colors.primary}
                                    onPress={() => nav.navigate('TablePicker', { mode: 'walkin' })}
                                />
                                <InfoCell icon="map-marker-radius-outline" title="Directions" sub="View map" color="#2F80ED" onPress={() => nav.navigate('Map')} last />
                            </Animated.View>
                        </View>
                    ) : null}

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offerRow} style={styles.bleed}>
                        {offers.map((o, i) => (
                            <OfferCard key={o.label} item={o} index={i} />
                        ))}
                    </ScrollView>

                    {activeOrder ? (
                        <Appear index={1}>
                            <PressableScale onPress={() => nav.navigate('OrderTracking', { id: activeOrder.id })} style={[styles.liveOrder, shadow(2)]}>
                                <LinearGradient colors={['#4A1A12', '#2A100C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                                <View style={styles.liveIcon}>
                                    <Icon name={orderStatus[activeOrder.status]?.icon ?? 'receipt'} size={24} color={colors.onRedGold} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <PulseDot color={colors.onRedGold} size={7} />
                                        <Txt variant="tiny" color={colors.onRedGold}>
                                            LIVE ORDER #{activeOrder.orderNumber}
                                        </Txt>
                                    </View>
                                    <Txt variant="h3" color={colors.white}>
                                        {orderStatus[activeOrder.status]?.label}
                                    </Txt>
                                    <Txt variant="small" color="#CBB5AC">
                                        {activeOrder.itemCount} items · {money(activeOrder.total)}
                                    </Txt>
                                </View>
                                <Icon name="chevron-right" size={24} color={colors.white} />
                            </PressableScale>
                        </Appear>
                    ) : null}

                    {toReview ? (
                        <Appear index={2}>
                            <PressableScale onPress={() => nav.navigate('RateOrder', { orderId: toReview.orderId })} style={[styles.reviewNudge, shadow(1)]}>
                                <View style={styles.nudgeIcon}>
                                    <Icon name="star-face" size={24} color="#F5A524" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Txt variant="bodyMedium" style={{ fontWeight: '700' }}>
                                        How was order #{toReview.orderNumber}?
                                    </Txt>
                                    <Txt variant="small">Rate the food & service in 20 seconds.</Txt>
                                </View>
                                <Icon name="chevron-right" size={22} color={colors.textMuted} />
                            </PressableScale>
                        </Appear>
                    ) : null}

                    <View style={{ gap: 12 }}>
                        <View style={styles.sectionHead}>
                            <Txt style={styles.section}>Our menu</Txt>
                            <PressableScale onPress={() => nav.navigate('Tabs', { screen: 'Menu' })} hitSlop={8} style={styles.seeAll}>
                                <Txt variant="smallMedium" color={colors.primary} style={{ fontWeight: '800' }}>
                                    See all
                                </Txt>
                                <Icon name="chevron-right" size={16} color={colors.primary} />
                            </PressableScale>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.bleed, styles.tabsWrap]} contentContainerStyle={styles.tabs}>
                            {categories.isLoading
                                ? [0, 1, 2, 3].map((i) => <Skeleton key={i} width={78} height={22} r={8} />)
                                : tabs.map((t) => <Tab key={t.id} label={t.name} active={tab === t.id} onPress={() => setTab(t.id)} />)}
                        </ScrollView>

                        {current.isLoading ? (
                            <View style={styles.grid}>
                                {[0, 1, 2, 3].map((i) => (
                                    <Skeleton key={i} width={cardW} height={cardW * 0.78 + 96} r={22} />
                                ))}
                            </View>
                        ) : current.isError ? (
                            <EmptyState tone="error" title="Menu didn't load" action="Retry" onAction={() => current.refetch()} />
                        ) : dishes.length === 0 ? (
                            <EmptyState icon="food-off-outline" title={`No ${tabName.toLowerCase()} yet`} message="Check back soon." />
                        ) : (
                            <View style={styles.grid} key={tab}>
                                {dishes.map((item, i) => (
                                    <DishCard
                                        key={item.id}
                                        item={item}
                                        index={i}
                                        width={cardW}
                                        qty={qtyOf(item.id)}
                                        onPress={() => nav.navigate('ItemDetail', { id: item.id })}
                                        onAdd={() => add.mutate({ menuItemId: item.id, quantity: 1, name: item.name })}
                                        onChangeQty={(q) => changeQty(item.id, q)}
                                    />
                                ))}
                            </View>
                        )}

                        {dishes.length > 0 ? (
                            <PressableScale
                                haptic
                                onPress={() => nav.navigate('Tabs', { screen: 'Menu', params: tab === POPULAR ? undefined : { categoryId: tab } })}
                                style={styles.moreBtn}
                            >
                                <Txt variant="bodyMedium" color={colors.primary} style={{ fontWeight: '800' }}>
                                    {tab === POPULAR ? 'Explore the full menu' : `See all ${tabName}`}
                                </Txt>
                                <Icon name="arrow-right" size={18} color={colors.primary} />
                            </PressableScale>
                        ) : null}
                    </View>

                    {(reviews.data?.items ?? []).length ? (
                        <View style={{ gap: 12 }}>
                            <View style={styles.sectionHead}>
                                <Txt style={styles.section}>What guests say</Txt>
                                <PressableScale onPress={() => nav.navigate('RestaurantReviews')} hitSlop={8} style={styles.seeAll}>
                                    <Txt variant="smallMedium" color={colors.primary} style={{ fontWeight: '800' }}>
                                        All reviews
                                    </Txt>
                                    <Icon name="chevron-right" size={16} color={colors.primary} />
                                </PressableScale>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.reviewRow}>
                                {(reviews.data?.items ?? []).map((item, index) => (
                                    <Animated.View key={item.id} entering={FadeInRight.delay(index * 70).springify()}>
                                        <View style={[styles.reviewCard, shadow(1)]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                                <View style={styles.avatar}>
                                                    <Txt variant="bodyMedium" color={colors.primary} style={{ fontWeight: '800' }}>
                                                        {String(item.reviewer ?? '?').slice(0, 1).toUpperCase()}
                                                    </Txt>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Txt variant="bodyMedium" style={{ fontWeight: '700' }} numberOfLines={1}>
                                                        {item.reviewer}
                                                    </Txt>
                                                    <Txt variant="tiny">
                                                        {ago(item.createdAt)} · {item.orderType === 'takeaway' ? 'Takeaway' : 'Dine-in'}
                                                    </Txt>
                                                </View>
                                            </View>
                                            <Stars value={item.rating} size={14} />
                                            <Txt variant="small" color={colors.text} numberOfLines={3}>
                                                {item.comment}
                                            </Txt>
                                        </View>
                                    </Animated.View>
                                ))}
                            </ScrollView>
                        </View>
                    ) : null}
                </View>
            </Animated.ScrollView>

            <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
                <Animated.View style={[StyleSheet.absoluteFill, styles.topBarBg, shadow(1), barStyle]} />
                <Animated.View style={[{ flex: 1 }, barStyle]}>
                    <Txt variant="h3" numberOfLines={1} style={{ fontWeight: '800' }}>
                        {r?.name ?? 'Chinatown'}
                    </Txt>
                </Animated.View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    <GlassButton icon="magnify" onPress={() => nav.navigate('Tabs', { screen: 'Menu', params: { focusSearch: true } })} />
                    <GlassButton icon="bell-outline" badge={unread.data?.unread} onPress={() => nav.navigate('Notifications')} />
                </View>
            </View>

            {r ? (
                <Animated.View entering={ZoomIn.delay(600).springify().damping(13)} style={[styles.fabWrap, fabStyle]}>
                    <PressableScale haptic onPress={() => nav.navigate('RestaurantReviews')} style={[styles.fab, shadow(3)]}>
                        <View style={styles.fabIcon}>
                            <Icon name="message-star-outline" size={20} color={colors.white} />
                        </View>
                        <View>
                            <Txt variant="bodyMedium" style={{ fontWeight: '800' }}>
                                See reviews
                            </Txt>
                            <Txt variant="tiny">
                                {Number(r.review_count ?? 0).toLocaleString()} {Number(r.review_count) === 1 ? 'review' : 'reviews'}
                            </Txt>
                        </View>
                    </PressableScale>
                </Animated.View>
            ) : null}

            <CartBar count={cartCount} total={cart?.total ?? 0} onPress={() => nav.navigate('Cart')} />
        </View>
    );
}

const styles = StyleSheet.create({
    center: { alignItems: 'center', justifyContent: 'center' },
    heroText: { position: 'absolute', left: 20, right: 20, bottom: 46, gap: 8 },
    heroChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(20,6,4,0.55)',
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
    },
    heroTitle: {
        fontFamily: fonts.display,
        fontSize: 27,
        lineHeight: 33,
        fontWeight: '800',
        color: colors.white,
        textShadowColor: 'rgba(0,0,0,0.35)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 8,
    },
    sheet: {
        marginTop: -28,
        backgroundColor: colors.bg,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 20,
        gap: 22,
    },
    idRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
    logoRing: { marginTop: -34, borderRadius: 26, backgroundColor: colors.bg, padding: 4 },
    logo: { width: 70, height: 70, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    idText: { flex: 1, gap: 2, paddingTop: 10 },
    name: { fontFamily: fonts.bold, fontWeight: '800', fontSize: 24, lineHeight: 30, color: colors.text, flexShrink: 1 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textFaint, marginHorizontal: 3 },
    infoStrip: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    infoCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10 },
    infoDivider: { borderRightWidth: 1, borderRightColor: colors.border },
    infoIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    bleed: { marginHorizontal: -20 },
    offerRow: { paddingHorizontal: 20, gap: 12, paddingVertical: 4 },
    offer: {
        width: 252,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: 'rgba(110,50,30,0.08)',
    },
    offerThumb: { width: 58, height: 58, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
    offerGo: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    liveOrder: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: radius.xl,
        overflow: 'hidden',
    },
    liveIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: 'rgba(246,213,142,0.14)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    reviewNudge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: radius.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    nudgeIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFF4DE', alignItems: 'center', justifyContent: 'center' },
    sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    section: { fontFamily: fonts.bold, fontWeight: '800', fontSize: 20, lineHeight: 26, color: colors.text },
    seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    tabsWrap: { borderBottomWidth: 1, borderBottomColor: colors.border },
    tabs: { paddingHorizontal: 20, gap: 22 },
    tab: { paddingTop: 4, paddingBottom: 10, alignItems: 'center' },
    tabBar: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, borderRadius: 2, backgroundColor: colors.primary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: GAP },
    moreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        height: 48,
        borderRadius: radius.lg,
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: 'rgba(200,32,42,0.15)',
    },
    reviewRow: { paddingHorizontal: 20, gap: 12, paddingBottom: 6 },
    reviewCard: {
        width: 270,
        gap: 8,
        padding: 14,
        borderRadius: radius.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    topBar: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 10,
        gap: 10,
    },
    topBarBg: { backgroundColor: colors.bg },
    glass: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.94)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    glassBadge: {
        position: 'absolute',
        top: 4,
        right: 4,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        paddingHorizontal: 3,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: colors.white,
    },
    fabWrap: { position: 'absolute', right: 16 },
    fab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.surface,
        paddingLeft: 8,
        paddingRight: 18,
        height: 56,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: colors.border,
    },
    fabIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
