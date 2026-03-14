import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { getNotifications, markNotificationAsRead, deleteNotification, NotificationEntry } from '../services/database';

const { width } = Dimensions.get('window');

const NotificationScreen = ({ navigation }: any) => {
    const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadNotifications = useCallback(async () => {
        try {
            const data = await getNotifications();
            setNotifications(data);
        } catch (e) {
            console.error('Erreur chargement notifications:', e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadNotifications();
        }, [loadNotifications])
    );

    const handleMarkAsRead = async (id: number) => {
        await markNotificationAsRead(id);
        loadNotifications();
    };

    const handleDelete = async (id: number) => {
        await deleteNotification(id);
        loadNotifications();
    };

    const getTypeStyle = (type: string | undefined) => {
        switch (type) {
            case 'rdv': return { icon: 'calendar', color: '#3B82F6', bg: '#EFF6FF' };
            case 'systeme': return { icon: 'settings', color: '#8B5CF6', bg: '#F5F3FF' };
            default: return { icon: 'information-circle', color: '#039790', bg: '#F0FDFA' };
        }
    };

    return (
        <View style={styles.container}>
            <BackgroundOrbs />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Notifications</Text>
                    <Pressable onPress={loadNotifications} style={styles.refreshButton}>
                        <Ionicons name="refresh" size={20} color="#64748B" />
                    </Pressable>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {notifications.length > 0 ? (
                        notifications.map((item) => {
                            const style = getTypeStyle(item.type);
                            return (
                                <View key={item.id} style={[styles.notificationCard, !item.est_lu && styles.unreadCard]}>
                                    <View style={[styles.iconBox, { backgroundColor: style.bg }]}>
                                        <Ionicons name={style.icon as any} size={24} color={style.color} />
                                    </View>

                                    <View style={styles.contentBox}>
                                        <View style={styles.cardHeader}>
                                            <Text style={[styles.title, !item.est_lu && styles.boldText]}>{item.titre}</Text>
                                            {!item.est_lu && <View style={styles.unreadDot} />}
                                        </View>
                                        <Text style={styles.description}>{item.description}</Text>
                                        <Text style={styles.date}>
                                            {item.date_heure ? new Date(item.date_heure.replace(' ', 'T')).toLocaleDateString('fr-FR', {
                                                day: 'numeric',
                                                month: 'short',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            }) : ''}
                                        </Text>
                                    </View>

                                    <View style={styles.actionsBox}>
                                        {!item.est_lu && (
                                            <Pressable onPress={() => handleMarkAsRead(item.id!)} style={styles.actionBtn}>
                                                <Ionicons name="checkmark-circle-outline" size={22} color="#039790" />
                                            </Pressable>
                                        )}
                                        <Pressable onPress={() => handleDelete(item.id!)} style={styles.actionBtn}>
                                            <Ionicons name="trash-outline" size={22} color="#EF4444" />
                                        </Pressable>
                                    </View>
                                </View>
                            );
                        })
                    ) : (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconCircle}>
                                <Ionicons name="notifications-off-outline" size={60} color="#CBD5E1" />
                            </View>
                            <Text style={styles.emptyTitle}>Tout est calme ici</Text>
                            <Text style={styles.emptySub}>Vous n'avez aucune notification pour le moment.</Text>
                        </View>
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

export default NotificationScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#0F172A',
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    refreshButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 40,
    },
    notificationCard: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
        elevation: 2,
    },
    unreadCard: {
        borderColor: '#03979040',
        backgroundColor: '#F0FDFA50',
    },
    iconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contentBox: {
        flex: 1,
        marginLeft: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    title: {
        fontSize: 16,
        color: '#1E293B',
        fontWeight: '600',
    },
    boldText: {
        fontWeight: '800',
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#039790',
    },
    description: {
        fontSize: 14,
        color: '#64748B',
        lineHeight: 20,
        marginBottom: 8,
    },
    date: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '500',
    },
    actionsBox: {
        justifyContent: 'center',
        gap: 12,
        marginLeft: 8,
    },
    actionBtn: {
        padding: 4,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 100,
    },
    emptyIconCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 8,
    },
    emptySub: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        paddingHorizontal: 40,
        lineHeight: 22,
    },
});
