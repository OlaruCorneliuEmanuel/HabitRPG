export const GOLD_PER_HABIT = 10;

/** @typedef {import('../types').Player} Player */
/** @typedef {import('../types').Avatar} Avatar */

/** @type {Avatar[]} */
export const AVATARS = [
  { id: 'adventurer', name: 'Adventurer', icon: 'shield-half', color: '#FFD36B', price: 0 },
  { id: 'ranger', name: 'Forest Ranger', icon: 'leaf', color: '#70DFC2', price: 10 },
  { id: 'mage', name: 'Star Mage', icon: 'sparkles', color: '#BFABFF', price: 20 },
  { id: 'knight', name: 'Dawn Knight', icon: 'flame', color: '#FF9C81', price: 30 },
];

/** @type {Player} */
export const DEFAULT_PLAYER = {
  hp: 90,
  maxHp: 100,
  xp: 60,
  level: 2,
  gold: 0,
  name: 'Adventurer',
  avatarId: AVATARS[0].id,
  ownedAvatars: [AVATARS[0].id],
};

/** @param {string} avatarId */
export const getAvatar = (avatarId) => AVATARS.find(avatar => avatar.id === avatarId) ?? AVATARS[0];

/** @param {Player} player @param {string} avatarId */
export function buyAvatar(player, avatarId) {
  const avatar = AVATARS.find(item => item.id === avatarId);
  if (!avatar || player.ownedAvatars.includes(avatarId) || player.gold < avatar.price) return player;

  return {
    ...player,
    gold: player.gold - avatar.price,
    ownedAvatars: [...player.ownedAvatars, avatarId],
  };
}

/** @param {Player} player @param {string} avatarId */
export function equipAvatar(player, avatarId) {
  if (!player.ownedAvatars.includes(avatarId) || player.avatarId === avatarId) return player;
  return { ...player, avatarId };
}

/** @param {Player} player @param {boolean} isUndo @param {number} earnedGold */
export function applyHabitReward(player, isUndo, earnedGold) {
  const totalXp = Math.max(0, (player.level - 1) * 100 + player.xp + (isUndo ? -20 : 20));

  return {
    ...player,
    level: Math.floor(totalXp / 100) + 1,
    xp: totalXp % 100,
    gold: player.gold + (isUndo ? -earnedGold : earnedGold),
  };
}
