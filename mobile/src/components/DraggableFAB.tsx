import React from 'react';
import { StyleSheet, Pressable, Platform } from 'react-native';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useColors } from './ui';

export function DraggableFAB() {
  const c = useColors();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const context = useSharedValue({ x: 0, y: 0 });

  // Press ripple feedback
  const pressRipple = useSharedValue(0);

  const gesture = Gesture.Pan()
    .onStart(() => {
      context.value = { x: translateX.value, y: translateY.value };
    })
    .onUpdate((event) => {
      translateX.value = event.translationX + context.value.x;
      translateY.value = event.translationY + context.value.y;
    })
    .onEnd(() => {
      // Snap back slightly for better feel
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
    // Pulsing effect when idle to draw attention
    opacity: 1,
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.fab, { backgroundColor: c.accent }, animatedStyle]}>
        <Pressable
          onPress={() => {
            pressRipple.value = 1;
            setTimeout(() => { pressRipple.value = 0; }, 300);
            router.push('/transaction');
          }}
          style={({ pressed }) => [
            styles.pressable,
            { opacity: pressed ? 0.8 : 1 }
          ]}
        >
          <Plus size={32} color="white" />
        </Pressable>
        {/* Ripple overlay for feedback */}
        {pressRipple.value > 0 && (
          <Animated.View style={[{ ...styles.ripple, opacity: 1 - pressRipple.value }]} />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20, // Right side in RTL (Arabic) - changed from left
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    zIndex: 1000,
    // Pulso gentle animation to attract attention
    transform: [{ scale: 1 }],
  },
  pressable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ripple: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    transform: [{ scale: 0 }],
  },
});
