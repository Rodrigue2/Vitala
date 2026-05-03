const { runVitaliaV95, QUESTIONS } = require('../src/screens/PsychologyAssessmentScreen.tsx');

// Mock data for burnout_chronique
const makeAnswers = (preset) => {
  const a = { _v: "9.5" };
  if (preset === "burnout_chronique") {
    for (let i = 1; i <= 8; i++) a[i] = { intensity: 1, duration: 1 };
    for (let i = 9; i <= 13; i++) a[i] = { intensity: 2, duration: 2 };
    a[14] = { triggered: 0 };
    for (let i = 21; i <= 24; i++) a[i] = 0;
    for (let i = 25; i <= 30; i++) a[i] = 1;
    for (let i = 31; i <= 42; i++) a[i] = { intensity: 1, duration: 1 };
    for (let i = 43; i <= 50; i++) a[i] = { intensity: 2, duration: 2 };
  }
  return a;
};

try {
  const answers = makeAnswers("burnout_chronique");
  const result = runVitaliaV95(answers);
  console.log("TEST RESULT - BURNOUT CHRONIQUE:");
  console.log("Global Score:", result.globalScore);
  console.log("Risk:", result.risk);
  console.log("Label:", result.scoreLabel.label);
  console.log("Profile:", result.profile.dominant);
  console.log("---------------------------------");
  
  if (result.globalScore > 60 && result.profile.dominant === "Travail") {
    console.log("SUCCESS: Logic verified.");
  } else {
    console.log("FAILURE: Scores do not match expected range.");
  }
} catch (e) {
  console.error("ERROR during logic test:", e.message);
}
