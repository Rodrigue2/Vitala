import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';

const { width } = Dimensions.get('window');

interface InjectionSiteMapProps {
    heatmap: Record<string, string>;
    selectedSite: string | null;
    onSelectSite: (site: string) => void;
}

export default function InjectionSiteMap({ heatmap, selectedSite, onSelectSite }: InjectionSiteMapProps) {

    const renderSite = (label: string, id: string, style: any) => {
        const color = heatmap[id] || '#10B981';
        const isSelected = selectedSite === id;

        return (
            <Pressable
                onPress={() => onSelectSite(id)}
                style={[
                    styles.siteIndicator,
                    { backgroundColor: color + '20', borderColor: color },
                    isSelected && styles.selectedSite,
                    style
                ]}
            >
                <View style={[styles.dot, { backgroundColor: color }]} />
                <Text style={[styles.siteText, { color: isSelected ? '#FFF' : color }]}>{label}</Text>
            </Pressable>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.mapContainer}>
                {/* Visual Body Outline (Widened) */}
                <Svg width="220" height="320" viewBox="0 0 220 400" style={styles.bodySvg}>
                    <Path
                        d="M110,20 C135,20 155,35 155,55 C155,75 135,90 110,90 C85,90 65,75 65,55 C65,35 85,20 110,20 Z"
                        fill="#CBD5E1"
                    />
                    <Path
                        d="M70,100 L150,100 C180,100 190,110 190,140 L190,200 C190,210 180,220 150,220 L70,220 C40,220 30,210 30,200 L30,140 C30,110 40,100 70,100 Z"
                        fill="#CBD5E1"
                    />
                    <Path d="M30,140 L5,240 Q-5,270 25,260 L45,180 Z" fill="#CBD5E1" />
                    <Path d="M190,140 L215,240 Q225,270 195,260 L175,180 Z" fill="#CBD5E1" />
                    <Path d="M70,220 L55,380 Q55,400 85,395 L100,220 Z" fill="#CBD5E1" />
                    <Path d="M150,220 L165,380 Q165,400 135,395 L120,220 Z" fill="#CBD5E1" />
                </Svg>

                {/* Interactive Overlay Zones */}
                <View style={styles.overlay}>
                    {/* Arms */}
                    {renderSite('Bras G.', 'Bras gauche', { top: 100, left: 0 })}
                    {renderSite('Bras D.', 'Bras droit', { top: 100, right: 0 })}

                    {/* Belly */}
                    {renderSite('Ventre G.', 'Ventre gauche', { top: 160, left: 55, paddingHorizontal: 4 })}
                    {renderSite('Ventre D.', 'Ventre droit', { top: 160, right: 55, paddingHorizontal: 4 })}

                    {/* Thighs */}
                    {renderSite('Cuisse G.', 'Cuisse gauche', { bottom: 70, left: 40 })}
                    {renderSite('Cuisse D.', 'Cuisse droit', { bottom: 70, right: 40 })}
                </View>
            </View>

            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                    <Text style={styles.legendText}>Zone reposée</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                    <Text style={styles.legendText}>Utilisée récemment</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                    <Text style={styles.legendText}>Trop sollicitée</Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { alignItems: 'center', marginVertical: 20 },
    mapContainer: { width: 300, height: 320, justifyContent: 'center', alignItems: 'center' },
    bodySvg: { opacity: 0.5 },
    overlay: { ...StyleSheet.absoluteFillObject },
    siteIndicator: {
        position: 'absolute',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1.5,
        backgroundColor: '#FFF',
        minWidth: 80,
    },
    selectedSite: {
        backgroundColor: '#1E293B',
        borderColor: '#1E293B',
        transform: [{ scale: 1.1 }],
        zIndex: 10,
    },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    siteText: { fontSize: 10, fontWeight: '800' },
    legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 10 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 11, color: '#64748B', fontWeight: '600' },
});
