function normalizeSymptomId(label) {
    return label
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/\s+/g, '_')           // replace spaces with underscores
        .replace(/[()]/g, '');          // remove parentheses
}

const testCases = [
    "Fracture suspectée",
    "Perte de connaissance",
    "Jaunisse (yeux/peau jaunes)",
    "Difficulté à respirer"
];

testCases.forEach(l => {
    console.log(`'${l}' -> '${normalizeSymptomId(l)}'`);
});
