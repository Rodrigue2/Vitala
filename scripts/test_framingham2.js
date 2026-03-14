const fs = require('fs');

function calcul_risque_framingham(age, sexe, chol_total, HDL, PAS, traitement_htA, fumeur, diabete) {
    if (age <= 0 || chol_total <= 0 || HDL <= 0 || PAS <= 0) {
        return "Erreur";
    }

    const ln_age = Math.log(age);
    const ln_chol = Math.log(chol_total);
    const ln_HDL = Math.log(HDL);
    const ln_PAS = Math.log(PAS);

    let coef_age, coef_chol, coef_HDL, coef_PAS, coef_fumeur, coef_diabete, S0, Lmoyenne;

    if (sexe === "H") {
        coef_age = 3.06117;
        coef_chol = 1.12370;
        coef_HDL = 0.93263;
        coef_PAS = traitement_htA ? 1.93303 : 1.99881;
        coef_fumeur = 0.65451;
        coef_diabete = 0.57367;
        S0 = 0.88936;
        Lmoyenne = 23.9802;
    } else if (sexe === "F") {
        coef_age = 2.32888;
        coef_chol = 1.20904;
        coef_HDL = 0.70833;
        coef_PAS = traitement_htA ? 2.82263 : 2.76157;
        coef_fumeur = 0.52873;
        coef_diabete = 0.69154;
        S0 = 0.95012;
        Lmoyenne = 26.1931;
    } else {
        return "Erreur";
    }

    const L = (coef_age * ln_age) + (coef_chol * ln_chol) - (coef_HDL * ln_HDL) + (coef_PAS * ln_PAS) + (coef_fumeur * (fumeur ? 1 : 0)) + (coef_diabete * (diabete ? 1 : 0));

    const risque = 1 - (S0 ** Math.exp(L - Lmoyenne));

    let risque_pct = risque * 100;
    if (risque_pct < 0) risque_pct = 0;
    if (risque_pct > 100) risque_pct = 100;

    return Math.round(risque_pct);
}

// Lançons les 4 tests du tableau (Homme, 45 ans, Chol 300, HDL 80, PAS 165)
console.log("TESTING THE LITERAL PSEUDO CODE:");
console.log("Non traité, fumeur, diabète:", calcul_risque_framingham(45, "H", 300, 80, 165, false, true, true) + "% (Expected 47)");
console.log("Traité, fumeur, diabète:", calcul_risque_framingham(45, "H", 300, 80, 165, true, true, true) + "% (Expected 40)");
console.log("Traité, fumeur, non-diab:", calcul_risque_framingham(45, "H", 300, 80, 165, true, true, false) + "% (Expected 28)");
console.log("Traité, non fumeur, diab:", calcul_risque_framingham(45, "H", 300, 80, 165, true, false, true) + "% (Expected 26)");

// Could HDL be different? What if the UI passes g/L directly?
console.log("\nWhat if HDL was passed as 0.8 g/L without conversion and Chol as 3.0 g/L?");
console.log("Traité, fumeur, diabète:", calcul_risque_framingham(45, "H", 3.0, 0.8, 165, true, true, true) + "%");

// Let's grid search the benchmark table with the literal pseudocode. If no params match, the pseudo-code logic is structurally not what the site uses.
let match = false;
for (let age of [45, 50, 55, 60]) {
    for (let chol of [180, 200, 240, 280, 300]) {
        for (let hdl of [35, 40, 45, 50, 60, 80]) {
            for (let pas of [120, 140, 150, 160, 165, 170]) {
                const r1 = calcul_risque_framingham(age, "H", chol, hdl, pas, false, true, true);
                if (r1 === 47) {
                    const r2 = calcul_risque_framingham(age, "H", chol, hdl, pas, true, true, true);
                    if (r2 === 40) {
                        const r3 = calcul_risque_framingham(age, "H", chol, hdl, pas, true, true, false);
                        const r4 = calcul_risque_framingham(age, "H", chol, hdl, pas, true, false, true);
                        if (r3 === 28 && r4 === 26) {
                            console.log(`BINGO! The real profile is: Age=${age}, Chol=${chol}, HDL=${hdl}, PAS=${pas}`);
                            match = true;
                        }
                    }
                }
            }
        }
    }
}
if (!match) console.log("No profile on earth yields 47/40/28/26 using this strict mathematical formula.");
