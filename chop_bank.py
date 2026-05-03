import sys

with open('src/components/HealthScoreModal.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

out = []
skip = False
for line in lines:
    if "const pillarScores: Record<string,number> = {" in line:
        skip = True
        out.append("        const { week, pillarScores, signaux } = generateMissionMatrix(R, p);\n        const today = week[recDay];\n")
    if skip and "const today = week[recDay];" in line:
        skip = False
        continue
    if not skip:
        out.append(line)

with open('src/components/HealthScoreModal.tsx', 'w', encoding='utf-8') as f:
    f.writelines(out)
