# Antigravity Prompt: Shadow Lineage – Ninja Legends

Paste everything below into Antigravity. Attach `shadow-lineage.html` as the working prototype to upgrade.

---

You are a senior game developer, game designer and UI artist. Upgrade the attached prototype `shadow-lineage.html` into a full, polished, playable anime ninja action RPG called **Shadow Lineage: Ninja Legends**. It must be an ORIGINAL game: original hero names, bloodline ("lineage") names, skill names, villages and art. Do not use names, characters, logos, sprites or exact designs from any existing anime or game. Anime-ninja genre feel (chakra, shadow clones, elemental jutsu, glowing eye powers, masked and headbanded shinobi) is welcome.

## Tech stack
Vite + React + TypeScript + Tailwind CSS + Phaser 3 (combat scenes) + Zustand (state) + localStorage (saves) + lucide-react (icons). No backend, no paid APIs. Keep Phaser logic separate from React UI. Modular folders: `/src/game` (Phaser scenes, entities, effects), `/src/ui` (React screens), `/src/data` (heroes, lineages, skills, items, quests, locations), `/src/store` (Zustand), `/src/assets`.

## Content targets
- **10 heroes** with unique fighting style, passive, ultimate, stats, unlock level and distinct visual effects.
- **20+ lineages** across Common, Rare, Epic, Ultra, Legendary with colour, aura, passive, awakening, evolution ranks, damage multiplier, chakra bonus and level requirement.
- **40+ skills** (ninjutsu, genjutsu, taijutsu, summoning, lineage skills, sage skills). Each has damage, chakra cost, cooldown, level unlock, rarity, visual effect and description.
- **10+ maps/locations** unlocked by level, each with its own parallax background, props, enemies, music mood and boss. Include a clickable illustrated world map.
- **Levels:** max level 100, stage chains of 5 missions per location, endless survival mode, daily quests.
- **Enemies:** rogue ninja, bandit, elite, mini-bosses, legendary bosses with 2-3 attack phases and telegraphed attacks.
- **Gear:** kunai, shuriken, armor, charms, lineage gear, 5 rarities, upgrade and equip screens.

## Graphics and effects
Create original SVG or procedurally drawn character art (idle, run, attack, hit, ultimate poses), animated chakra auras per lineage, particle effects per skill element, screen shake, hit-stop, damage numbers, level-up bursts, parallax backgrounds, and an animated summon reveal. Dark ninja theme: charcoal and black with purple, red, blue and gold glow. Anime-style display font.

## Systems
Combat with movement, basic attack combos, 4-slot skill hotbar, ultimate, dodge, chakra, cooldowns, crits, enemy AI, boss phases. Leveling to 100 with stat points, mastery, evolution quests. Bloodline summon with clear odds, duplicates giving awakening ranks. Quests with tracking and reward screen. Autosave and a Reset button with in-page confirmation (no `confirm()` dialogs). Desktop keyboard and mobile touch controls (virtual joystick and skill buttons).

## Process
1. Scaffold the project and data files. 2. Port the prototype's mechanics. 3. Add content in stages. 4. Run the game, test every button, fix TypeScript and runtime errors. 5. Test leveling, combat, summoning, quests and save/reload. 6. Optimize for school computers (object pooling, small assets). Never leave a button non-functional; if a feature is too big, ship a working simplified version.
