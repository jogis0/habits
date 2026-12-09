import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** A flickering fire emoji used to mark urgent habits. */
export function UrgentFlame({ size = 16 }: { size?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 260, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.4, { duration: 180, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.85, { duration: 220 }),
          withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
      ),
    );
  }, [t]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { scale: 0.92 + t.value * 0.16 },
      { rotate: `${(t.value - 0.5) * 10}deg` },
      { translateY: -t.value * 1.5 },
    ],
  }));
  return (
    <Animated.View style={style}>
      <Text style={{ fontSize: size }}>🔥</Text>
    </Animated.View>
  );
}

/** Shared pulse value (0 → 1 → 0) for glowing urgent borders. */
export function usePulse(active: boolean) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(
      active
        ? withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true)
        : withTiming(0, { duration: 200 }),
    );
  }, [active, v]);
  return v;
}
