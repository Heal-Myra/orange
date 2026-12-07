// A tab's top band merges into the page (founder, 7 Dec 2026: "Today's top is very neatly merged … as compared to Body,
// Mind and Soul"): see-through at rest, taking the sky's top colour only once the page scrolls, so cards never run into it.
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { skyTop } from '../components/DuskScene';
import { isGlass, isLight } from '../theme';
import { useSkyHour } from './useSkyHour';

export function useMergedHeader(): (y: number) => void {
  const navigation = useNavigation();
  const [scrolled, setScrolled] = useState(false);
  const skyH = useSkyHour();
  useEffect(() => {
    if (!isGlass || isLight) return;
    navigation.setOptions({ headerStyle: { backgroundColor: scrolled ? skyTop(skyH) : 'transparent' } });
  }, [scrolled, navigation, skyH]);
  return (y: number) => setScrolled(y > 24);
}
