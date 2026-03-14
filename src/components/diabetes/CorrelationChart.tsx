import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { G, Path, Circle, Rect, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { InsulinLog } from '../../services/database';

const { width } = Dimensions.get('window');

interface GlucoseRecord {
    id: string;
    value: number;
    date: string;
    type_repas?: string;
    activite_apres_repas?: string;
}

interface CorrelationChartProps {
    glucoseLogs: GlucoseRecord[];
    insulinLogs: InsulinLog[];
}

const CorrelationChart = ({ glucoseLogs, insulinLogs }: CorrelationChartProps) => {
    const chartWidth = width - 48;
    const chartHeight = 250;
    const paddingX = 40;
    const paddingY = 40;

    const { points, insulinMarkers, timeLabels } = useMemo(() => {
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // Filter logs for the last 24h
        const recentGlucose = glucoseLogs.filter(g => new Date(g.date) >= yesterday);
        const recentInsulin = insulinLogs.filter(i => new Date(i.date_heure || '').getTime() >= yesterday.getTime());

        // Sort by date
        recentGlucose.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const startTime = yesterday.getTime();
        const endTime = now.getTime();
        const timeSpan = endTime - startTime;

        const getX = (dateStr: string) => {
            const time = new Date(dateStr).getTime();
            return paddingX + ((time - startTime) / timeSpan) * (chartWidth - 2 * paddingX);
        };

        const getY = (val: number) => {
            // Assume glucose range 0 - 3.0 g/L for display
            return chartHeight - paddingY - (val / 3.0) * (chartHeight - 2 * paddingY);
        };

        const gPoints = recentGlucose.map(g => ({
            x: getX(g.date),
            y: getY(g.value),
            value: g.value,
            meal: g.type_repas,
            activity: g.activite_apres_repas
        }));

        const iMarkers = recentInsulin.map(i => ({
            x: getX(i.date_heure || ''),
            type: i.type_insuline,
            unites: i.unites,
            contexte: i.contexte
        }));

        // Time labels (every 6 hours)
        const tLabels = [];
        for (let i = 0; i <= 24; i += 6) {
            const time = new Date(startTime + i * 60 * 60 * 1000);
            tLabels.push({
                x: paddingX + (i / 24) * (chartWidth - 2 * paddingX),
                label: time.getHours() + 'h'
            });
        }

        return { points: gPoints, insulinMarkers: iMarkers, timeLabels: tLabels };
    }, [glucoseLogs, insulinLogs, chartWidth]);

    const linePath = useMemo(() => {
        if (points.length < 2) return "";
        return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    }, [points]);

    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.title}>Corrélation (Dernières 24h)</Text>

                <Svg width={chartWidth} height={chartHeight}>
                    <G>
                        {/* Grid Lines */}
                        {[0.7, 1.1, 1.8, 2.5].map(val => {
                            const y = chartHeight - paddingY - (val / 3.0) * (chartHeight - 2 * paddingY);
                            return (
                                <G key={val}>
                                    <Path d={`M ${paddingX} ${y} L ${chartWidth - paddingX} ${y}`} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="5,5" />
                                    <SvgText fontSize="10" fill="#94A3B8" fontWeight="700" x={8} y={y + 4}>{val}</SvgText>
                                </G>
                            );
                        })}

                        {/* Insulin Markers (Vertical Bars) */}
                        {insulinMarkers.map((m, i) => (
                            <G key={i}>
                                <Rect
                                    x={m.x - 2}
                                    y={paddingY}
                                    width={4}
                                    height={chartHeight - 2 * paddingY}
                                    fill={m.type === 'bolus' ? "rgba(219, 39, 119, 0.2)" : "rgba(14, 165, 233, 0.2)"}
                                />
                                <Circle
                                    cx={m.x}
                                    cy={paddingY - 5}
                                    r={6}
                                    fill={m.type === 'bolus' ? "#DB2777" : "#0EA5E9"}
                                />
                                <SvgText
                                    x={m.x}
                                    y={paddingY - 15}
                                    fontSize="8"
                                    fontWeight="900"
                                    fill={m.type === 'bolus' ? "#DB2777" : "#0EA5E9"}
                                    textAnchor="middle"
                                >
                                    {m.unites}U
                                </SvgText>
                            </G>
                        ))}

                        {/* Glucose Line */}
                        <Path
                            d={linePath}
                            stroke="#6366F1"
                            strokeWidth="2.5"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />

                        {/* Glucose Points & Meal/Activity Markers */}
                        {points.map((p, i) => (
                            <G key={i}>
                                <Circle cx={p.x} cy={p.y} r="3" fill="#6366F1" />
                                {p.meal && (
                                    <SvgText x={p.x} y={p.y - 12} fontSize="12" textAnchor="middle">🍽️</SvgText>
                                )}
                                {p.activity && p.activity !== 'Repos' && (
                                    <SvgText x={p.x} y={p.y + 18} fontSize="12" textAnchor="middle">🏃</SvgText>
                                )}
                            </G>
                        ))}

                        {/* Time Labels */}
                        {timeLabels.map((t, i) => (
                            <SvgText
                                key={i}
                                x={t.x}
                                y={chartHeight - 10}
                                fontSize="10"
                                fill="#94A3B8"
                                fontWeight="800"
                                textAnchor="middle"
                            >
                                {t.label}
                            </SvgText>
                        ))}
                    </G>
                </Svg>

                <View style={styles.legend}>
                    <View style={styles.legendItem}>
                        <View style={[styles.indicator, { backgroundColor: '#6366F1' }]} />
                        <Text style={styles.legendText}>Glycémie</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.indicator, { backgroundColor: '#DB2777' }]} />
                        <Text style={styles.legendText}>Bolus</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.indicator, { backgroundColor: '#0EA5E9' }]} />
                        <Text style={styles.legendText}>Basale</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <Text style={styles.legendEmoji}>🍽️</Text>
                        <Text style={styles.legendText}>Repas</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <Text style={styles.legendEmoji}>🏃</Text>
                        <Text style={styles.legendText}>Activité</Text>
                    </View>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    card: {
        backgroundColor: '#FFF',
        borderRadius: 24,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    title: {
        fontSize: 15,
        fontWeight: '900',
        color: '#1E293B',
        marginBottom: 20,
        marginLeft: 8,
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 16,
        marginTop: 10,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    indicator: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    legendText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#64748B',
    },
    legendEmoji: {
        fontSize: 12,
    }
});

export default CorrelationChart;
