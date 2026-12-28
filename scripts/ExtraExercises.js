// ExtraExercises.js: exercises that free-exercise-db does not have.
// UpdateExercises.js puts them in src/data/Exercises.json, with all the others.
//
// To add one: copy a block, change it (the id must be new) and run
//   npm.cmd run update-exercises
// The names of the muscles and the equipment are the keys in the .properties
// files, after "muscle." and "equipment.".

export const extra_exercises = [
  {
    id: "Chest_Supported_Row",
    name: "Chest Supported Row",
    category: "strength",
    equipment: "machine",
    primaryMuscles: ["middle_back"],
    secondaryMuscles: ["biceps", "lats", "shoulders"],
  },
];
