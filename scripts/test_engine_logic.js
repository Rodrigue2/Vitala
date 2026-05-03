// Verification of HealthEngineService v6.0 logic
const profile_hta = { sys: 150, dia: 95, gly: 0.9, stress: 8, weight: 70, activity: 'modéré' };
const profile_prediabete = { sys: 120, dia: 80, gly: 1.25, stress: 3, weight: 90, activity: 'sédentaire' };

function testScoring(p) {
    let t_score = 0;
    if (p.sys > 140) t_score += 2;
    if (p.sys > 160) t_score += 2;
    if (p.dia > 90) t_score += 1;
    if (p.stress > 7) t_score += 1;

    let g_score = 0;
    if (p.gly > 1.1) g_score += 2;
    if (p.weight > 80) g_score += 1;
    if (p.activity === 'sédentaire') g_score += 1;

    console.log(`Profile: Sys ${p.sys}, Gly ${p.gly}`);
    console.log(`Scores: T=${t_score}, G=${g_score}`);
    console.log(`Mode: ${t_score > g_score ? 'HTA' : (g_score > t_score ? 'PREDIABETE' : 'MIXTE')}`);
}

console.log("--- TEST HTA ---");
testScoring(profile_hta);
console.log("\n--- TEST PREDIABETE ---");
testScoring(profile_prediabete);
