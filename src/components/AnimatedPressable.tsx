import React from 'react';
import { Pressable, PressableProps, Animated } from 'react-native';

const AnimatedPressable = ({ children, style, ...props }: PressableProps & { children?: React.ReactNode }) => {
  const scale = React.useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, friction: 6, tension: 200 }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 200 }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }]}> 
      <Pressable {...props} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
};

export default AnimatedPressable;
