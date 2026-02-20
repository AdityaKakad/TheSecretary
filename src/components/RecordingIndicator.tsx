import React, { useEffect, useRef } from 'react';
import { Pressable, Animated } from 'react-native';
import type { RecordingState } from '../types';

interface RecordingIndicatorProps {
  state: RecordingState;
  onPress: () => void;
}

const RecordingIndicator: React.FC<RecordingIndicatorProps> = ({ state, onPress }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (animationRef.current) {
      animationRef.current.stop();
      animationRef.current = null;
    }

    if (state === 'RECORDING' || state === 'BUFFERING') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 0.4,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );
      animationRef.current = pulse;
      pulse.start();
    } else {
      opacity.setValue(1);
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [state, opacity]);

  if (state === 'PAUSED') {
    return null;
  }

  const isActive = state === 'RECORDING' || state === 'BUFFERING';

  return (
    <Pressable onPress={onPress} hitSlop={12}>
      <Animated.View
        className={isActive ? 'bg-red-500' : 'bg-gray-400'}
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          opacity,
        }}
      />
    </Pressable>
  );
};

export default RecordingIndicator;
