import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { alpha, C } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_LEN = 26;
const PARTICLES = 10;

type Props = {
  done: boolean;
  color: string;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
  testID?: string;
};

export function CheckButton({ done, color, onPress, size = 40, disabled, testID }: Props) {
  const fill = useSharedValue(done ? 1 : 0);
  const draw = useSharedValue(done ? 1 : 0);
  const press = useSharedValue(1);
  const burst = useSharedValue(0);
  const prevDone = useRef(done);

  useEffect(() => {
    if (done === prevDone.current) return;
    prevDone.current = done;
    if (done) {
      fill.set(withSpring(1, { damping: 11, stiffness: 220 }));
      draw.set(withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
      press.set(withSequence(withTiming(0.82, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 260 })));
      burst.set(0);
      burst.set(withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) }));
    } else {
      fill.set(withTiming(0, { duration: 180 }));
      draw.set(withTiming(0, { duration: 120 }));
    }
  }, [done, fill, draw, press, burst]);

  const wrapStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  const fillStyle = useAnimatedStyle(() => ({
    opacity: fill.value,
    transform: [{ scale: 0.4 + 0.6 * fill.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: burst.value > 0 && burst.value < 1 ? 1 - burst.value : 0,
    transform: [{ scale: 1 + burst.value * 0.9 }],
  }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LEN * (1 - draw.value) }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={10}
      onPressIn={() => press.set(withTiming(0.9, { duration: 80 }))}
      onPressOut={() => {
        if (!done) press.set(withSpring(1));
      }}>
      <Animated.View style={[{ width: size, height: size }, wrapStyle]}>
        {Array.from({ length: PARTICLES }, (_, i) => (
          <Particle key={i} index={i} progress={burst} color={color} size={size} />
        ))}
        <Animated.View
          pointerEvents="none"
          style={[styles.abs, { borderRadius: size, borderWidth: 2, borderColor: color }, ringStyle]}
        />
        <View style={[styles.abs, { borderRadius: size, borderWidth: 2, borderColor: alpha(color, 0.45) }]} />
        <Animated.View style={[styles.abs, { borderRadius: size, backgroundColor: color }, fillStyle]} />
        <Svg width={size} height={size} viewBox="0 0 40 40" style={styles.abs}>
          <AnimatedPath
            d="M12 20.5 L17.5 26 L28.5 14.5"
            stroke={C.bg}
            strokeWidth={3.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={CHECK_LEN}
            animatedProps={checkProps}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

function Particle({
  index,
  progress,
  color,
  size,
}: {
  index: number;
  progress: SharedValue<number>;
  color: string;
  size: number;
}) {
  const angle = (index / PARTICLES) * Math.PI * 2 + (index % 2 ? 0.25 : 0);
  const dist = size * (index % 2 ? 0.95 : 1.25);
  const dot = index % 3 === 0 ? 7 : 5;
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p > 0 && p < 1 ? 1 - p : 0,
      transform: [
        { translateX: Math.cos(angle) * dist * p },
        { translateY: Math.sin(angle) * dist * p },
        { scale: 1 - 0.5 * p },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: size / 2 - dot / 2,
          top: size / 2 - dot / 2,
          width: dot,
          height: dot,
          borderRadius: dot,
          backgroundColor: index % 4 === 0 ? C.text : color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
});
