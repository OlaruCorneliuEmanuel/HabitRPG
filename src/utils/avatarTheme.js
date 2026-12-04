import { getAvatar } from './character';

const palettes = {
  adventurer: {
    dark: { bg: '#18150F', card: '#252015', border: '#493B24', accent: '#FFD36B' },
    light: { bg: '#FAF4E7', card: '#FFFCF5', border: '#D9C6A0', accent: '#765108' },
  },
  ranger: {
    dark: { bg: '#101B17', card: '#192A23', border: '#335548', accent: '#70DFC2' },
    light: { bg: '#EBF6EF', card: '#F8FFFA', border: '#B7D5C6', accent: '#176451' },
  },
  mage: {
    dark: { bg: '#19152A', card: '#251E3A', border: '#473862', accent: '#BFABFF' },
    light: { bg: '#F3EDFC', card: '#FCF9FF', border: '#D3C4EB', accent: '#5D3F9B' },
  },
  knight: {
    dark: { bg: '#221613', card: '#30201B', border: '#593B31', accent: '#FF9C81' },
    light: { bg: '#FCEFE9', card: '#FFFAF7', border: '#E8C6B9', accent: '#9B3F29' },
  },
};

/** @param {string} avatarId @param {boolean} darkMode @returns {import('../types').Theme} */
export function getAvatarTheme(avatarId, darkMode) {
  const key = /** @type {keyof typeof palettes} */ (getAvatar(avatarId).id);
  const palette = palettes[key] ?? palettes.adventurer;
  return {
    ...palette[darkMode ? 'dark' : 'light'],
    text: darkMode ? '#FFFFFF' : '#1E1920',
    subtext: darkMode ? '#CBC5C3' : '#60575E',
    gold: darkMode ? '#FFD36B' : '#805400',
    onAccent: darkMode ? '#171318' : '#FFFFFF',
    danger: darkMode ? '#FFA29B' : '#9A2E3A',
  };
}
