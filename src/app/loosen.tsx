// Morning loosen-up (founder, 22 Dec 2026): ten minutes of gentle joint movements, neck to toes, guided by Myra.
import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { MixSession } from '../components/MixSession';
import { loosenScript } from '../lib/loosen';
import { lang } from '../lib/i18n';

export default function Loosen() {
  const { lang: gl } = useLocalSearchParams<{ lang?: string }>();
  const sc = useMemo(() => loosenScript(), []);
  return <MixSession kind="move" minutes={Math.round(sc.total / 60)} gLang={gl || lang()} set={sc} setName="Morning loosen-up" />;
}
