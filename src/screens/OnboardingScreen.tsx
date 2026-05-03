import React, { useState, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StyleSheet, Dimensions, FlatList, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { checkIfProfileExists } from '../services/database';

const { width, height } = Dimensions.get('window');

const SLIDES = [
    {
        id: '1',
        title: 'Assistant Médical',
        subtitle: 'Votre santé entre de bonnes mains. Discutez avec Dr. Esdras pour une assistance médicale rapide et précise.',
        icon: 'chatbubbles-outline',
        color: '#039790',
        colors: ['#039790', '#02665E'],
    },
    {
        id: '2',
        title: 'Suivi des Constantes',
        subtitle: 'Gardez un œil sur vos signes vitaux. Tension, glycémie, poids, et plus encore, suivis en temps réel.',
        icon: 'pulse-outline',
        color: '#F59E0B',
        colors: ['#F59E0B', '#D97706'],
    },
    {
        id: '3',
        title: 'Téléconsultation',
        subtitle: 'Connectez-vous avec des spécialistes directement depuis votre téléphone, où que vous soyez.',
        icon: 'videocam-outline',
        color: '#3B82F6',
        colors: ['#3B82F6', '#2563EB'],
    },
    {
        id: '4',
        title: 'Protection Vitalia',
        subtitle: 'Evitez certaines maladies telles que l\'AVC,le Diabète,le cancer du sein et bien d\'autres en les prévenant.',
        icon: 'shield-checkmark-outline',
        color: '#F43F5E',
        colors: ['#F43F5E', '#E11D48'],
    },
    {
        id: '5',
        title: 'Dossier Médical',
        subtitle: 'Gardez dans votre poche votre dossier médical et vos différents carnets de santé gratuitement.',
        icon: 'folder-open-outline',
        color: '#8B5CF6',
        colors: ['#8B5CF6', '#7C3AED'],
    },
    {
        id: '6',
        title: 'Pharmacie',
        subtitle: 'Commandez depuis votre position tous vos médicaments en pharmacie.',
        icon: 'medkit-outline',
        color: '#10B981',
        colors: ['#10B981', '#059669'],
    },
];

const OnboardingScreen = ({ navigation }: any) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const scrollX = useRef(new Animated.Value(0)).current;
    const slidesRef = useRef<FlatList>(null);

    React.useEffect(() => {
        const checkExisting = async () => {
            const isLoggedOut = await AsyncStorage.getItem('vitala_user_logged_out');
            if (isLoggedOut === 'true') {
                return; // Mode déconnecté manuel, on reste sur l'onboarding
            }
            const hasProfile = await checkIfProfileExists();
            if (hasProfile) {
                navigation.replace('Home');
            }
        };
        checkExisting();
    }, []);

    const viewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems && viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index);
        }
    }).current;

    const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    React.useEffect(() => {
        const timer = setInterval(() => {
            if (currentIndex < SLIDES.length - 1) {
                slidesRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
            } else {
                clearInterval(timer);
            }
        }, 4000);

        return () => clearInterval(timer);
    }, [currentIndex]);

    const scrollToNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            slidesRef.current?.scrollToIndex({ index: currentIndex + 1 });
        } else {
            navigation.replace('AuthSelection');
        }
    };

    const renderItem = ({ item }: { item: typeof SLIDES[0] }) => {
        return (
            <View style={{ width, alignItems: 'center', padding: 20 }}>
                <View style={styles.imageContainer}>
                    <LinearGradient
                        colors={[item.colors[0] + '20', item.colors[1] + '40']}
                        style={styles.iconBackground}
                    >
                        <Ionicons name={item.icon as any} size={100} color={item.color} />
                    </LinearGradient>
                    <View style={[styles.ring, { borderColor: item.color + '30' }]} />
                    <View style={[styles.ring, { width: 260, height: 260, borderColor: item.color + '15' }]} />
                </View>

                <View style={styles.textContainer}>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.subtitle}>{item.subtitle}</Text>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={styles.safeArea}>

                <View style={styles.header}>
                    <Text style={styles.appName}>Vitalia</Text>
                </View>

                <View style={{ flex: 3 }}>
                    <FlatList
                        data={SLIDES}
                        renderItem={renderItem}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        pagingEnabled
                        bounces={false}
                        keyExtractor={(item) => item.id}
                        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
                            useNativeDriver: false,
                        })}
                        scrollEventThrottle={32}
                        onViewableItemsChanged={viewableItemsChanged}
                        viewabilityConfig={viewConfig}
                        ref={slidesRef}
                    />
                </View>

                <View style={styles.footer}>
                    {/* Paginator */}
                    <View style={styles.paginator}>
                        {SLIDES.map((_, i) => {
                            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
                            const dotWidth = scrollX.interpolate({
                                inputRange,
                                outputRange: [10, 20, 10],
                                extrapolate: 'clamp',
                            });
                            const opacity = scrollX.interpolate({
                                inputRange,
                                outputRange: [0.3, 1, 0.3],
                                extrapolate: 'clamp',
                            });
                            return (
                                <Animated.View
                                    key={i.toString()}
                                    style={[
                                        styles.dot,
                                        { width: dotWidth, opacity, backgroundColor: '#039790' }
                                    ]}
                                />
                            );
                        })}
                    </View>

                    <TouchableOpacity
                        style={styles.button}
                        activeOpacity={0.8}
                        onPress={scrollToNext}
                    >
                        <LinearGradient
                            colors={['#039790', '#02665E']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.buttonGradient}
                        >
                            <Text style={styles.buttonText}>
                                {currentIndex === SLIDES.length - 1 ? 'Commencer' : 'Suivant'}
                            </Text>
                            <Ionicons
                                name={currentIndex === SLIDES.length - 1 ? "rocket-outline" : "arrow-forward"}
                                size={20}
                                color="#FFF"
                            />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 20,
    },
    appName: {
        fontSize: 24,
        fontWeight: '900',
        color: '#039790',
        letterSpacing: 2,
        textTransform: 'uppercase',
    },
    imageContainer: {
        flex: 0.7,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        marginTop: 60,
    },
    iconBackground: {
        width: 180,
        height: 180,
        borderRadius: 90,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    ring: {
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
        borderWidth: 1,
    },
    textContainer: {
        flex: 0.3,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: '#0F172A',
        textAlign: 'center',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 10,
    },
    footer: {
        flex: 1,
        justifyContent: 'space-between',
        paddingHorizontal: 30,
        paddingBottom: 40,
    },
    paginator: {
        flexDirection: 'row',
        height: 64,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dot: {
        height: 10,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    button: {
        borderRadius: 100,
        overflow: 'hidden',
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    buttonGradient: {
        paddingVertical: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default OnboardingScreen;
