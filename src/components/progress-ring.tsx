import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { C } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = { done: number; total: number; size?: number; stroke?: number; color?: string };

export function ProgressRing({ done, total, size = 64, stroke = 6, color = C.accent }: Props) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const target = total === 0 ? 0 : done / total;
  const p = useSharedValue(target);

  useEffect(() => {
    p.set(withTiming(target, { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, [target, p]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - p.value) }));
  const complete = total > 0 && done >= total;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.cardHigh} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={complete ? C.success : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circ}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.label}>{complete ? '✓' : `${done}/${total}`}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { color: C.text, fontSize: 15, fontWeight: '700' },
});
