import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Polygon } from 'react-native-svg';

type Props = {
  children?: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  points?: number; // number of star points
  strokeWidth?: number;
  colors?: [string, string]; // gradient colors
  padding?: number; // inner padding for content
};

const StarBorderCard: React.FC<Props> = ({
  children,
  style,
  points = 5,
  strokeWidth = 2,
  colors = ['#238f89ff', '#034b42ff'],
  padding = 16,
}) => {
  const [size, setSize] = React.useState({ width: 0, height: 0 });

  const onLayout = React.useCallback((e: any) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) {
      setSize({ width, height });
    }
  }, [size.width, size.height]);

  const { width, height } = size;
  const hasSize = width > 0 && height > 0;

  // Build star polygon points
  const pointsStr = React.useMemo(() => {
    if (!hasSize) return '';
    const cx = width / 2;
    const cy = height / 2;
    const R = Math.min(width, height) / 2 - strokeWidth - 2; // outer radius
    const r = R * 0.5; // inner radius

    const verts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2; // start at top
      const radius = i % 2 === 0 ? R : r;
      verts.push({ x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
    }
    return verts.map(v => `${v.x},${v.y}`).join(' ');
  }, [hasSize, width, height, points, strokeWidth]);

  return (
    <View style={[styles.wrap, style]} onLayout={onLayout}>
      {hasSize && (
        <Svg style={{ ...StyleSheet.absoluteFill, pointerEvents: 'none' } as any} width={width} height={height}>
          <Defs>
            <SvgLinearGradient id="starGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={colors[0]} />
              <Stop offset="100%" stopColor={colors[1]} />
            </SvgLinearGradient>
          </Defs>
          <Polygon points={pointsStr} stroke="url(#starGrad)" strokeWidth={strokeWidth} fill="transparent" />
        </Svg>
      )}
      <View style={{ padding }}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
});

export default StarBorderCard;
