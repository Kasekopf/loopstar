import { canInteract, Effect, effectModifier, Item, visitUrl } from "kolmafia";
import { $effect, $item, $items, $location, $skill, clamp, get, getStep, have } from "libram";
import { atLevel } from "../lib";
import { Priorities } from "../engine/priority";
import { councilSafe } from "./level12";
import { Quest, ResourceRequest, Resources } from "../engine/task";
import { tryPlayApriling } from "../lib";

// The latte mug pins the off-hand in Heart and Elbow, keeping the cocoon umbrella out,
// so those turns sit at -33% instead of the -35% cap. Two extra -5% sources close the gap.
// moods.ts only offers the free ones after the necklace quest, so add them here.
const FRIARS_POTIONS = $items`Pork Elf deodorant, trampled ticket stub`; // -5% each, 25/30 turns
const FRIARS_POTION_PRICE = 500; // mall 150/100 on 2026-11-04
const FRIARS_EXTRA_SOURCES = 2;

function potionEffect(item: Item): Effect {
  return effectModifier(item, "Effect");
}

function freeFriarsEffects(): Effect[] {
  const result: Effect[] = [];
  if (
    have($item`Clan VIP Lounge key`) &&
    (get("_photoBoothEffects", 0) < 3 || have($effect`Wild and Westy!`))
  )
    result.push($effect`Wild and Westy!`);
  if (
    have($skill`Emotionally Chipped`) &&
    (get("_feelLonelyUsed") < 3 || have($effect`Feeling Lonely`))
  )
    result.push($effect`Feeling Lonely`);
  return result;
}

// Potions fill whatever the free sources could not, cheapest first.
function friarsPotionsWanted(): Item[] {
  const missing = FRIARS_EXTRA_SOURCES - freeFriarsEffects().length;
  return FRIARS_POTIONS.slice(0, Math.max(0, missing));
}

function friarsEffects(): Effect[] {
  const potions = friarsPotionsWanted()
    .filter((item) => have(item) || have(potionEffect(item)))
    .map(potionEffect);
  return [...freeFriarsEffects(), ...potions];
}

function friarsAcquire() {
  if (!canInteract()) return [];
  return friarsPotionsWanted().map((item) => ({
    item,
    price: FRIARS_POTION_PRICE,
    optional: true,
    useful: () => !have(potionEffect(item)),
  }));
}

export const FriarQuest: Quest = {
  name: "Friar",
  tasks: [
    {
      name: "Start",
      after: [],
      ready: () => atLevel(6),
      completed: () => getStep("questL06Friar") !== -1,
      do: () => visitUrl("council.php"),
      limit: { tries: 1 },
      priority: () => (councilSafe() ? Priorities.None : Priorities.BadMood),
      freeaction: true,
    },
    {
      name: "Heart",
      after: ["Start"],
      priority: () => {
        if (
          get("noncombatForcerActive") &&
          have($item`latte lovers member's mug`) &&
          !get("latteUnlocks").includes("wing")
        )
          return { score: -2, reason: "Still need latte here" };
        else return Priorities.None;
      },
      completed: () => have($item`box of birthday candles`) || getStep("questL06Friar") === 999,
      prepare: () => {
        tryPlayApriling("-combat");
      },
      do: $location`The Dark Heart of the Woods`,
      effects: friarsEffects,
      acquire: friarsAcquire,
      outfit: () => {
        if (have($item`latte lovers member's mug`) && !get("latteUnlocks").includes("wing")) {
          return { modifier: "-combat", equip: $items`latte lovers member's mug` };
        }
        return { modifier: "-combat" };
      },
      resources: () =>
        <ResourceRequest>{
          which: Resources.NCForce,
          benefit: 1 / 0.65 / 2, // discounted due to late free runs
          repeat: clamp(4 - get("lastFriarsHeartNC"), 0, 4),
        },
      limit: { tries: 24 },
    },
    {
      name: "Neck",
      after: ["Start"],
      completed: () => have($item`dodecagram`) || getStep("questL06Friar") === 999,
      prepare: () => {
        tryPlayApriling("-combat");
      },
      do: $location`The Dark Neck of the Woods`,
      effects: friarsEffects,
      acquire: friarsAcquire,
      outfit: { modifier: "-combat" },
      choices: { 1428: 2 },
      resources: () => {
        const maxNCs = have($skill`Comprehensive Cartography`) ? 2 : 4;
        return {
          which: Resources.NCForce,
          benefit: 1 / 0.65 / 2, // discounted due to late free runs
          repeat: clamp(4 - get("lastFriarsNeckNC"), 0, maxNCs),
        };
      },
      limit: { tries: 24 },
    },
    {
      name: "Elbow",
      after: ["Start"],
      priority: () => {
        if (
          get("noncombatForcerActive") &&
          have($item`latte lovers member's mug`) &&
          !get("latteUnlocks").includes("vitamins")
        )
          return { score: -2, reason: "Still need latte here" };
        else return Priorities.None;
      },
      completed: () => have($item`eldritch butterknife`) || getStep("questL06Friar") === 999,
      prepare: () => {
        tryPlayApriling("-combat");
      },
      do: $location`The Dark Elbow of the Woods`,
      effects: friarsEffects,
      acquire: friarsAcquire,
      outfit: () => {
        if (have($item`latte lovers member's mug`) && !get("latteUnlocks").includes("vitamins")) {
          return { modifier: "-combat", equip: $items`latte lovers member's mug` };
        }
        return { modifier: "-combat" };
      },
      resources: () =>
        <ResourceRequest>{
          which: Resources.NCForce,
          benefit: 1 / 0.65 / 2, // discounted due to late free runs
          repeat: clamp(4 - get("lastFriarsElbowNC"), 0, 4),
        },
      limit: { tries: 24 },
    },
    {
      name: "Finish",
      after: ["Heart", "Elbow", "Neck"],
      completed: () => getStep("questL06Friar") === 999,
      do: () => visitUrl("friars.php?action=ritual&pwd"),
      limit: { tries: 1 },
      freeaction: true,
    },
  ],
};
