# HabitRPG 🛡️

An offline-first mobile habit tracker built with **React Native (Expo)** that turns daily consistency into RPG character progression.

## Current Features

### Core (Base Tier)
* **Offline-First Persistence:** All habits, completion history, and RPG stats are stored locally using `AsyncStorage`.
* **Habit Management (CRUD):** Create, edit, and delete habits with custom names, icons, colors, and scheduling (`Every day` or specific weekdays).
* **Today View:** Dynamically filters and displays only habits due on the current weekday, with single-tap completion and same-day undo.
* **Streak Engine:** Automatically calculates `Current Streak` and `Best Streak`, ignoring non-scheduled days.
* **Habit Details:** Inspect full completion history and streak counters per habit.

### RPG & Plus Tier
* **Character Progression:** Earn XP (+20 XP per completed habit) to level up, with missed-day HP penalty calculation and a soft-reset respawn mechanic when HP reaches 0.
* **Activity Heatmap:** 28-day contribution grid and 14-day completion rates in the Stats tab.
* **UX Polish:** Smooth `Animated` transitions for HP/XP bars and level-up effects, Dark/Light mode toggle, and Haptic feedback.

### Gold, Avatar Shop, and Character
* **Gold rewards:** Each completed habit earns 10 gold alongside its 20 XP. Undo subtracts the original reward. After spending the reward, earn enough gold before undoing. Earlier saves keep their XP and history and begin with 0 gold.
* **Avatar Shop:** Unlock Forest Ranger (10 gold), Star Mage (20 gold), or Dawn Knight (30 gold). Each purchase is permanent and saved locally.
* **Character:** Choose a name and equip an unlocked avatar. Both appear in the player header.

## Presentation demo

Run `npm run web` and open the URL printed by Expo. Complete any available habit in **Today** to earn 10 gold. In **Shop**, buy **Forest Ranger**, then open **Character** to equip it and save a name. Reload the page to show that the name, avatar, and purchase persist. A fresh install includes sample habits and completion history for the Stats view.

## Project Structure
```text
HabitRPG/
├── src/
│   ├── app/                  # Expo Router entry and root layout
│   ├── components/
│   │   ├── CalendarHeatmap.js
│   │   ├── CharacterPanels.js
│   │   └── RPGHeader.js
│   └── utils/
│       ├── character.js
│       ├── constants.js
│       ├── demoHabits.js
│       └── streakHelper.js
└── App.js
