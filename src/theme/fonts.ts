import {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from '@expo-google-fonts/bricolage-grotesque';
import {
  Literata_400Regular,
  Literata_400Regular_Italic,
  Literata_500Medium,
} from '@expo-google-fonts/literata';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { fonts } from './index';

/** Passed to `useFonts` in the root layout. Keys are the family names in `fonts`. */
export const fontAssets = {
  [fonts.display]: BricolageGrotesque_800ExtraBold,
  [fonts.displayBold]: BricolageGrotesque_700Bold,
  [fonts.body]: PlusJakartaSans_400Regular,
  [fonts.bodyMedium]: PlusJakartaSans_500Medium,
  [fonts.bodySemibold]: PlusJakartaSans_600SemiBold,
  [fonts.bodyBold]: PlusJakartaSans_700Bold,
  [fonts.reading]: Literata_400Regular,
  [fonts.readingMedium]: Literata_500Medium,
  [fonts.readingItalic]: Literata_400Regular_Italic,
};
