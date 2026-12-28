import assert from "node:assert/strict";
import { test } from "node:test";
import { compatibility, mainGap, type Needs, type Profile, readNeeds, readProfile } from "./compatibility.ts";

const oslo: Needs = { outing: 90, alone: 4, cost: 60, outdoor: false, experienced: false, noCats: true, noChildrenUnder8: true };
const camille: Profile = {
  steps: [1, 2, 3, 4, 5, 6], outside: ["Balcon"], outing: 30, absence: 8,
  kidsAge: [], pets: ["Aucun"], experience: "J’ai déjà vécu avec un animal", budget: 80,
};

test("retrouve l’exemple du mémoire : Oslo et Camille, 75 %", () => {
  const result = compatibility(oslo, camille);
  assert.equal(result.score, 75);
  assert.equal(result.known, 6);
  assert.deepEqual(result.criteria.map((item) => item.value), [33, 50, 100, 100, 100, 100]);
  assert.equal(mainGap(result)?.id, "outing");
});

test("donne 100 % quand tous les besoins sont couverts, jamais plus", () => {
  assert.equal(compatibility(oslo, { ...camille, outing: 180, absence: 0, budget: 500 }).score, 100);
});

test("un critère éliminatoire supprime le score", () => {
  for (const household of [{ pets: ["Chat"] }, { kidsAge: ["3 à 7 ans"] }]) {
    const result = compatibility(oslo, { ...camille, ...household });
    assert.equal(result.blocked, true);
    assert.equal(result.score, null);
  }
});

test("une information inconnue sort du calcul au lieu de valoir zéro", () => {
  const result = compatibility({ ...oslo, outing: undefined }, camille);
  assert.equal(result.known, 5);
  assert.equal(result.criteria[0].value, null);
  assert.equal(result.score, 86); // (50×3 + 100×8) / 11
});

test("pas de score sans questionnaire, ni avec trop peu de critères", () => {
  assert.equal(compatibility(oslo, { ...camille, steps: [] }).score, null);
  assert.equal(compatibility({ cost: 60, outing: 30 }, camille).score, null);
  assert.equal(compatibility({}, camille).score, null);
});

test("extérieur et expérience valent 50 s’ils manquent", () => {
  const result = compatibility({ ...oslo, outdoor: true, experienced: true }, { ...camille, experience: "Ce serait ma première fois" });
  assert.equal(result.criteria.find((item) => item.id === "space")?.value, 50);
  assert.equal(result.criteria.find((item) => item.id === "experience")?.value, 50);
});

test("un besoin nul ne provoque pas de division par zéro", () => {
  assert.equal(compatibility({ ...oslo, outing: 0, cost: 0 }, { ...camille, outing: 0, budget: 0, absence: 0 }).score, 100);
});

test("ignore les valeurs invalides", () => {
  assert.deepEqual(readNeeds({ outing: "90", alone: -1, cost: 60, noCats: "oui", autre: 1 }), { cost: 60 });
  assert.deepEqual(readNeeds(null), {});
  assert.equal(readProfile(undefined), null);
  assert.equal(readProfile({ ...camille, outing: Infinity }), null);
  assert.equal(readProfile({ ...camille, compatibilityScore: 100 })?.steps.length, 6);
});
