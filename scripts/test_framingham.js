function calcMale(age, chol, hdl, pas, treated, smoker, diab) {
    const ln_age = Math.log(age);
    const ln_chol = Math.log(chol);
    const ln_HDL = Math.log(hdl);
    const ln_PAS = Math.log(pas);

    // User's exact provided coefficients
    const coef_age = 3.06117;
    const coef_chol = 1.12370;
    const coef_HDL = 0.93263;
    const coef_PAS = treated ? 1.93303 : 1.99881;
    const coef_fumeur = 0.65451;
    const coef_diabete = 0.57367;

    const S0 = 0.88936;
    const Lmoyenne = 23.9802;

    const L = (coef_age * ln_age)
        + (coef_chol * ln_chol)
        - (coef_HDL * ln_HDL)
        + (coef_PAS * ln_PAS)
        + (coef_fumeur * (smoker ? 1 : 0))
        + (coef_diabete * (diab ? 1 : 0));

    // Let's print exactly L
    let risque = 1 - Math.pow(S0, Math.exp(L - Lmoyenne));
    if (risque < 0) risque = 0;
    if (risque > 1) risque = 1;
    let rounded = Math.round(risque * 100);
    return rounded;
}

const age = 45;
const chol = 300;
const hdl = 80;
const pas = 165;
console.log(`45y, Chol 300, HDL 80, PAS 165:`);
console.log(`Non trait, Fum Oui, Diab Oui -> ${calcMale(age, chol, hdl, pas, false, true, true)}% (Expected 47)`);
console.log(`Trait, Fum Oui, Diab Oui     -> ${calcMale(age, chol, hdl, pas, true, true, true)}% (Expected 40)`);
console.log(`Trait, Fum Oui, Diab Non     -> ${calcMale(age, chol, hdl, pas, true, true, false)}% (Expected 28)`);
console.log(`Trait, Fum Non, Diab Oui     -> ${calcMale(age, chol, hdl, pas, true, false, true)}% (Expected 26)`);

// What if HDL was actually lower (like 40 instead of 80) but the user typo'd 80 on the website?
console.log(`\nWhat if HDL was 40 mg/dL?`);
console.log(`Non trait, Fum Oui, Diab Oui -> ${calcMale(age, chol, 40, pas, false, true, true)}%`);
console.log(`Trait, Fum Oui, Diab Oui     -> ${calcMale(age, chol, 40, pas, true, true, true)}%`);
console.log(`Trait, Fum Oui, Diab Non     -> ${calcMale(age, chol, 40, pas, true, true, false)}%`);
console.log(`Trait, Fum Non, Diab Oui     -> ${calcMale(age, chol, 40, pas, true, false, true)}%`);

// What if we were using the Framingham CVD 2008 point-based system? (We are using Cox Regression mathematical modeling)
