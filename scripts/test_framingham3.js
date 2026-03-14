// Looking at Framingham CVD 2008 published coefficients:
// Men CVD 2008:
// Age: 3.06117
// Total Chol: 1.12370
// HDL Chol: -0.93263
// SBP Untreated: 1.93303
// SBP Treated: 1.99881
// Smoker: 0.65451
// Diabetes: 0.57367
// S0(10): 0.88936
// Mean WX: 23.9802

function calculateRisk(age, chol, hdl, pas, treated, smoker, diab) {
    const L = 3.06117 * Math.log(age)
        + 1.12370 * Math.log(chol)
        - 0.93263 * Math.log(hdl)
        + (treated ? 1.99881 : 1.93303) * Math.log(pas)
        + 0.65451 * (smoker ? 1 : 0)
        + 0.57367 * (diab ? 1 : 0);

    const risk = 1 - Math.pow(0.88936, Math.exp(L - 23.9802));
    return Math.round(risk * 100);
}

console.log("Men, 45y, Chol 300, HDL 80, PAS 165 (Treated):");
console.log("Treated, Smoker, Diab:", calculateRisk(45, 300, 80, 165, true, true, true));
console.log("Untreated, Smoker, Diab:", calculateRisk(45, 300, 80, 165, false, true, true));
console.log("Treated, Smoker, Non-Diab:", calculateRisk(45, 300, 80, 165, true, true, false));
console.log("Treated, Non-Smoker, Diab:", calculateRisk(45, 300, 80, 165, true, false, true));
