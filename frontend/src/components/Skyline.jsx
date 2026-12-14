import ContributionSkyline from './ui/contribution-skyline';

// Amber ramp that matches the app accent, four steps per theme.
const PALETTE = { light: ['#fde3b8', '#f7b955', '#d9831a', '#8f4d05'], dark: ['#4a2f0b', '#8a5a12', '#d68a1f', '#f2a33a'] };

export function Skyline({ calendar, palette = PALETTE, ...props }) {
  return <ContributionSkyline data={calendar} palette={palette} {...props} />;
}
