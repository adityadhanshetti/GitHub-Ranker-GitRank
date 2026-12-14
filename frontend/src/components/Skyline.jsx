import ContributionSkyline from './ui/contribution-skyline';
import { useThemes } from '../lib/queries';

// Amber ramp that matches the app accent, four steps per theme.
const PALETTE = { light: ['#fde3b8', '#f7b955', '#d9831a', '#8f4d05'], dark: ['#4a2f0b', '#8a5a12', '#d68a1f', '#f2a33a'] };

// Colours follow the signed-in user's chosen theme; signed-out visitors get the default amber.
export function Skyline({ calendar, palette, ...props }) {
  const t = useThemes().data;
  const own = t?.items.find((i) => i.key === t.selected)?.ramp;
  return <ContributionSkyline data={calendar} palette={palette ?? own ?? PALETTE} {...props} />;
}
