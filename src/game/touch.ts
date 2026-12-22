import type { GestureResponderEvent } from 'react-native';

export function findTouch({ nativeEvent }: GestureResponderEvent, identifier: number) {
  return nativeEvent.touches.find((touch) => touch.identifier === identifier);
}
