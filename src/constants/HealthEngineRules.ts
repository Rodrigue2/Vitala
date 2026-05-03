export const HealthEngineRules = {
  "engine_version": "MSNM_1.1",

  "core_concept": {
    "structure": ["MEASURE", "SPORT", "NUTRITION", "MENTAL"],
    "rule": "4 blocs adaptatifs, max 3 blocs actifs/jour (priorisation automatique)"
  },

  "health_classification": {
    "hta": {
      "condition": "tension_sys >= 140 OR tension_dia >= 90",
      "severity_2": "tension_sys >= 160 OR tension_dia >= 100",
      "emergency": "tension_sys >= 180 OR tension_dia >= 110"
    },
    "prediabetes": { "condition": "glycemia >= 1.1" },
    "mixed":       { "condition": "hta AND prediabetes" }
  },

  "risk_scoring": {
    "tension_score": [
      { "condition": "sys >= 140",       "points": 2 },
      { "condition": "stress == high",    "points": 2 },
      { "condition": "sleep == bad",      "points": 1 },
      { "condition": "diet == poor",      "points": 1 }
    ],
    "glycemia_score": [
      { "condition": "glycemia >= 1.1",  "points": 2 },
      { "condition": "activity == low",  "points": 1 },
      { "condition": "weight == high",   "points": 1 },
      { "condition": "diet == poor",     "points": 1 }
    ]
  },

  "level_thresholds": {
    "1": [1, 30],
    "2": [31, 60],
    "3": [61, 90]
  },

  "daily_engine": {
    "priority_order": ["MEASURE", "SPORT", "NUTRITION", "MENTAL"],

    "decision_rules": {
      "low_adherence":       "simplify = true, force level 1",
      "high_stress":         "boost_mental = true",
      "worsening_tension":   "prioritize MENTAL + SPORT",
      "worsening_glycemia":  "prioritize SPORT + NUTRITION",
      "user_fatigue":        "remove high intensity, use level 1 actions",
      "skip_2_days":         "reduce to 2 actions only"
    },

    "sport_matrix": {
      "HTA": {
        "1": ["walk_10_min", "slow_walk_10_min", "light_stretching"],
        "2": ["walk_20_min", "post_meal_walk_15_min", "brisk_walk_15_min"],
        "3": ["walk_30_min", "brisk_walk_20_min", "walk_split_2x15_min"]
      },
      "PREDIABETE": {
        "1": ["post_meal_walk_10_min", "walk_15_min", "slow_walk_15_min"],
        "2": ["post_meal_walk_15_min", "walk_20_min", "brisk_walk_15_min"],
        "3": ["post_meal_walk_20_min", "walk_25_min", "brisk_walk_20_min"]
      },
      "MIXED": {
        "1": ["walk_10_min", "post_meal_walk_10_min", "light_stretching"],
        "2": ["walk_10_15_min", "post_meal_walk_10_min", "slow_walk_15_min"],
        "3": ["walk_20_min", "post_meal_walk_15_min", "brisk_walk_15_min"]
      }
    },

    "nutrition_matrix": {
      "HTA":        ["reduce_salt", "avoid_processed_food", "increase_water", "potassium_rich_meal"],
      "PREDIABETE": ["reduce_sugar", "balanced_plate", "avoid_liquid_sugar", "fiber_rich_meal"],
      "MIXED":      ["balanced_plate", "reduce_salt", "reduce_sugar", "increase_water"]
    },

    "mental_matrix": [
      "breathing_5_min",
      "mental_reset_5_min",
      "guided_relaxation_5_min",
      "body_scan_3_min"
    ],

    "blocks": {
      "MEASURE": {
        "goal": "Diagnostic santé quotidien",
        "actions": {
          "HTA":       ["measure_blood_pressure"],
          "PREDIABETE":["measure_blood_glucose"],
          "MIXED":     ["measure_blood_pressure", "measure_blood_glucose"]
        },
        "instructions": [
          "Repos 5 minutes avant la mesure",
          "Éviter café ou effort avant mesure",
          "Mesurer à la même heure chaque jour"
        ]
      },
      "SPORT": {
        "goal": "Réduction tension + glucose",
        "instructions": [
          "Intensité modérée uniquement",
          "Régularité > intensité",
          "Ne pas forcer si fatigue"
        ]
      },
      "NUTRITION": {
        "goal": "Stabilisation métabolique",
        "instructions": [
          "½ assiette de légumes à chaque repas",
          "Limiter le sucre liquide (jus, sodas)",
          "Éviter les excès de friture",
          "Réduire le sel ajouté dans vos plats"
        ]
      },
      "MENTAL": {
        "goal": "Réduction stress → baisse tension + glycémie",
        "instructions": [
          "Assis ou allongé, position confortable",
          "Respiration lente : 4s inspirer / 6s expirer",
          "Aucune distraction pendant 5 minutes"
        ]
      }
    },

    "translations": {
      "measure_blood_pressure":   "Mesure ta tension artérielle",
      "measure_blood_glucose":    "Mesure ta glycémie",

      "walk_10_min":              "Marche active — 10 min",
      "slow_walk_10_min":         "Marche lente — 10 min",
      "light_stretching":         "Étirements légers — 5 min",
      "walk_15_min":              "Marche active — 15 min",
      "slow_walk_15_min":         "Marche lente — 15 min",
      "post_meal_walk_10_min":    "Marche après repas — 10 min",
      "post_meal_walk_15_min":    "Marche après repas — 15 min",
      "post_meal_walk_20_min":    "Marche après repas — 20 min",
      "walk_10_15_min":           "Marche active — 10 à 15 min",
      "brisk_walk_15_min":        "Marche rapide — 15 min",
      "brisk_walk_20_min":        "Marche rapide — 20 min",
      "walk_20_min":              "Marche active — 20 min",
      "walk_25_min":              "Marche active — 25 min",
      "walk_30_min":              "Marche active — 30 min",
      "walk_split_2x15_min":      "Marche fractionnée — 2 × 15 min",

      "reduce_salt":              "Pas de sel ajouté aujourd'hui",
      "avoid_processed_food":     "Éviter les aliments ultra-transformés",
      "increase_water":           "Boire 1,5 à 2 L d'eau aujourd'hui",
      "potassium_rich_meal":      "Repas riche en potassium (banane, légumes verts)",
      "reduce_sugar":             "Éviter le sucre et boissons sucrées",
      "balanced_plate":           "Assiette équilibrée — ½ légumes",
      "avoid_liquid_sugar":       "Remplacer jus et sodas par de l'eau",
      "fiber_rich_meal":          "Repas riche en fibres (légumes, légumineuses)",

      "breathing_5_min":          "Respiration calme — 5 min",
      "mental_reset_5_min":       "Reset mental — 5 min",
      "guided_relaxation_5_min":  "Relaxation guidée — 5 min",
      "body_scan_3_min":          "Body scan — 3 min"
    },

    "action_instructions": {
      "measure_blood_pressure":   "Assieds-toi, repose-toi 5 min, puis mesure",
      "measure_blood_glucose":    "Mesure à jeun ou 2h après repas",

      "walk_10_min":              "Rythme confortable, respiration libre",
      "slow_walk_10_min":         "Très lent, décontracté — idéal si fatigué",
      "light_stretching":         "Mouvements doux, 30 sec par position",
      "walk_15_min":              "Rythme modéré, ne pas courir",
      "slow_walk_15_min":         "Marche lente et régulière",
      "post_meal_walk_10_min":    "30 min après le repas, rythme lent",
      "post_meal_walk_15_min":    "30 min après le repas, rythme confortable",
      "post_meal_walk_20_min":    "30 min après le repas, rythme modéré",
      "walk_10_15_min":           "Choisis 10 ou 15 min selon ton énergie",
      "brisk_walk_15_min":        "Rythme rapide mais sans essoufflement",
      "brisk_walk_20_min":        "Maintiens un rythme soutenu régulier",
      "walk_20_min":              "Rythme modéré à confortable",
      "walk_25_min":              "Rythme modéré, hydrate-toi après",
      "walk_30_min":              "Rythme modéré — félicitations pour ce niveau !",
      "walk_split_2x15_min":      "Matin 15 min + soir 15 min — séparé dans la journée",

      "reduce_salt":              "Évite la salière et les plats préparés salés",
      "avoid_processed_food":     "Cuisine maison uniquement aujourd'hui",
      "increase_water":           "Un verre d'eau à chaque repas + entre les repas",
      "potassium_rich_meal":      "Banane, avocat, épinards, haricots — choisis un",
      "reduce_sugar":             "Pas de sucre dans les boissons, pas de confiserie",
      "balanced_plate":           "½ légumes, ¼ protéine, ¼ glucide à chaque repas",
      "avoid_liquid_sugar":       "Eau plate ou tisane uniquement aujourd'hui",
      "fiber_rich_meal":          "Ajoute des légumineuses ou légumes à chaque repas",

      "breathing_5_min":          "4s inspirer, 6s expirer — 5 min sans distraction",
      "mental_reset_5_min":       "Ferme les yeux, vide l'esprit 5 min, assis confortablement",
      "guided_relaxation_5_min":  "Suit l'audio ou compte mentalement en respirant",
      "body_scan_3_min":          "Parcours ton corps de la tête aux pieds en respirant"
    },

    "ideal_times": {
      "walk_10_min":              "⏰ Idéal : 7h–9h du matin",
      "slow_walk_10_min":         "⏰ Idéal : à tout moment, même le soir",
      "light_stretching":         "⏰ Idéal : au réveil ou avant de dormir",
      "walk_15_min":              "⏰ Idéal : 7h–9h du matin",
      "slow_walk_15_min":         "⏰ Idéal : 7h–9h ou 18h–19h",
      "post_meal_walk_10_min":    "⏰ Idéal : 30 min après le repas de midi",
      "post_meal_walk_15_min":    "⏰ Idéal : 30 min après le repas de midi ou soir",
      "post_meal_walk_20_min":    "⏰ Idéal : 30 min après le repas de midi",
      "walk_10_15_min":           "⏰ Idéal : 7h–9h du matin ou après le déjeuner",
      "brisk_walk_15_min":        "⏰ Idéal : 7h–9h du matin, pas en pleine chaleur",
      "brisk_walk_20_min":        "⏰ Idéal : matin avant la chaleur",
      "walk_20_min":              "⏰ Idéal : 7h–9h du matin ou 17h–18h",
      "walk_25_min":              "⏰ Idéal : 7h–9h du matin",
      "walk_30_min":              "⏰ Idéal : 7h–9h du matin — fractionnez si besoin",
      "walk_split_2x15_min":      "⏰ Idéal : 8h le matin + 18h le soir"
    },

    "messages": {
      "day_start": [
        "Chaque mesure nous rapproche de l'équilibre.",
        "Aujourd'hui, un petit pas = demain, un grand progrès.",
        "La régularité fait la différence.",
        "Ton corps répond à chaque effort que tu fais.",
        "La santé se construit un jour à la fois.",
        "Tu es en train de reprendre le contrôle.",
        "Aujourd'hui compte. Continue.",
        "Chaque action d'aujourd'hui protège ton avenir.",
        "La constance est plus puissante que l'intensité.",
        "Ce que tu fais maintenant, tu le ressens dans 30 jours."
      ],
      "level_promotion": "🎯 Tu passes au niveau supérieur — le programme évolue avec toi !",
      "simplify_notice": "Programme allégé activé — reprends à ton rythme.",
      "fatigue_notice":  "Mode douceur activé — effort réduit pour aujourd'hui.",
      "worsening_alert": "Programme renforcé — on s'adapte à tes données."
    },

    "expected_effects": {
      "HTA":        "Stabilisation progressive de la tension artérielle",
      "PREDIABETE": "Régulation de la glycémie par l'activité et l'alimentation",
      "MIXED":      "Amélioration globale tension + glycémie en parallèle"
    },

    "action_examples": {
      "reduce_salt":          "Ex : cuisiner sans sale, éviter chips, charcuterie, fromage fondu, cube Maggi",
      "avoid_processed_food": "Ex : pas de biscuits salés, saucisses, plats en boîte, beurre de cacahuète industriel",
      "increase_water":       "Ex : eau plate, tisane de gingembre, eau infusée citron + menthe — 1 verre par repas",
      "potassium_rich_meal":  "Ex : banane, avocat, patate douce, haricots verts, épinards, igname bouillie",
      "reduce_sugar":         "Ex : pas de Coca, jus de sachet, bonbons, beignets sucrés, pain blanc le matin",
      "balanced_plate":       "Ex : ½ légumes + ¼ poisson grillé + ¼ attiéké ou riz — sauce légère, sans friture",
      "avoid_liquid_sugar":   "Ex : remplacer Fanta, jus Minute Maid, Youki par eau plate ou thé vert sans sucre",
      "fiber_rich_meal":      "Ex : niébé, lentilles, feuilles de manioc, légumes cuits, fonio, sorgho"
    },

    "badges": [
      { "id": "7_day_control",       "label": "7 jours de contrôle",      "day": 7  },
      { "id": "14_day_stability",    "label": "14 jours de stabilité",    "day": 14 },
      { "id": "30_day_improvement",  "label": "30 jours d'amélioration",  "day": 30 },
      { "id": "60_day_transformation","label": "60 jours de transformation","day": 60 },
      { "id": "90_day_mastery",      "label": "90 jours — Maîtrise totale","day": 90 }
    ]
  },

  "engagement_system": {
    "success":       "Ton corps répond bien — continue ainsi.",
    "progress":      "Tu es en train de stabiliser ta santé.",
    "encouragement": "Continue, tu es sur la bonne trajectoire."
  },

  "safety_rules": {
    "emergency":    "⚠️ URGENCE : Tension critique (>180/110). Contactez un médecin.",
    "consultation": "👨‍⚕️ Conseil : Une consultation médicale est recommandée."
  }
};
