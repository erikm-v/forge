import { useWindowDimensions } from 'react-native';

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  const xwide = width >= 1200;
  return {
    width,
    height,
    wide,
    xwide,
    sidebarWidth: xwide ? 256 : 88,
    railWidth: 360,
    showRail: width >= 1100,
  };
}
