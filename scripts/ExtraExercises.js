// ExtraExercises.js: exercises that free-exercise-db does not have.
// UpdateExercises.js puts them in src/data/Exercises.json, with all the others.
//
// To add one: copy a block, change it (the id must be new) and run
//   npm.cmd run update-exercises
// The names of the muscles and the equipment are the keys in the .properties
// files, after "muscle." and "equipment.".
// isTimed: true = counted in seconds, not in reps.

export const extra_exercises = [
  {
    id: "Chest_Supported_Row",
    name: "Chest Supported Row",
    equipment: "machine",
    primaryMuscles: ["middle_back"],
    secondaryMuscles: ["biceps", "lats", "shoulders"],
  },
  {
    id: "Dead_Hang",
    name: "Dead Hang",
    equipment: "body_only",
    primaryMuscles: ["forearms"],
    secondaryMuscles: ["lats", "shoulders"],
    isTimed: true,
  },
  {
    id: "Dumbbell_Skullover",
    name: "Dumbbell Skullover",
    equipment: "dumbbell",
    primaryMuscles: ["triceps"],
    secondaryMuscles: ["chest", "lats"],
  },
  {
    id: "Machine_Pulldown",
    name: "Machine Pulldown",
    equipment: "machine",
    primaryMuscles: ["lats"],
    secondaryMuscles: ["biceps", "middle_back", "shoulders"],
  },
];
