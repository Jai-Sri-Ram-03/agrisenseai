/* ============================================================
   AGRISENSE AI — Demonstration Risk Engine
   ------------------------------------------------------------
   Transparent, rule-based simulation. NOT a trained ML model.
   Replace evaluateCropRisk() with a real model integration
   (e.g. fetch to a hosted inference API) in the future.
   ============================================================ */

/* Crop-specific baselines: ideal ranges and disease/pest pressure traits.
   Values simplified from general agronomic literature for demonstration. */
const CROP_PROFILE = {
  tomato: {
    optimalTemp: [20, 30], optimalHumidity: [55, 70],
    diseaseNote: 'Tomato is highly susceptible to early blight, late blight and leaf mold when humidity stays high.',
    pests: ['whitefly', 'leafminer', 'aphid'],
    humidityDiseaseWeight: 1.35, rainDiseaseWeight: 1.15
  },
  rice: {
    optimalTemp: [22, 32], optimalHumidity: [70, 90],
    diseaseNote: 'Rice under standing water and dense canopy is prone to bacterial leaf blight and sheath blight.',
    pests: ['stem borer', 'planthopper', 'leaf folder'],
    humidityDiseaseWeight: 0.9, rainDiseaseWeight: 0.85
  },
  wheat: {
    optimalTemp: [15, 25], optimalHumidity: [50, 65],
    diseaseNote: 'Wheat favours rust infections when mild, humid weather coincides with dense growth.',
    pests: ['aphid', 'armyworm'],
    humidityDiseaseWeight: 1.1, rainDiseaseWeight: 1.0
  },
  maize: {
    optimalTemp: [21, 30], optimalHumidity: [55, 75],
    diseaseNote: 'Maize is vulnerable to turcicum leaf blight and downy mildew in warm, wet spells.',
    pests: ['fall armyworm', 'stem borer', 'aphid'],
    humidityDiseaseWeight: 1.1, rainDiseaseWeight: 1.2
  },
  cotton: {
    optimalTemp: [25, 33], optimalHumidity: [55, 75],
    diseaseNote: 'Cotton under humid warmth risks bacterial blight and alternaria leaf spot.',
    pests: ['bollworm', 'whitefly', 'jassid'],
    humidityDiseaseWeight: 1.05, rainDiseaseWeight: 1.0
  },
  potato: {
    optimalTemp: [15, 25], optimalHumidity: [60, 75],
    diseaseNote: 'Potato is extremely susceptible to late blight when cool, humid conditions persist.',
    pests: ['aphid', 'potato tuber moth'],
    humidityDiseaseWeight: 1.4, rainDiseaseWeight: 1.1
  },
  sugarcane: {
    optimalTemp: [24, 34], optimalHumidity: [60, 85],
    diseaseNote: 'Sugarcane in wet, humid spells risks red rot and wilt complex.',
    pests: ['borer complex', 'whitefly', 'mealybug'],
    humidityDiseaseWeight: 0.95, rainDiseaseWeight: 1.0
  },
  groundnut: {
    optimalTemp: [24, 32], optimalHumidity: [55, 75],
    diseaseNote: 'Groundnut risks tikka leaf spot when humidity is sustained with warm nights.',
    pests: ['leaf miner', 'aphid', 'white grub'],
    humidityDiseaseWeight: 1.2, rainDiseaseWeight: 1.1
  }
};

/* Observation options in the monitoring form (farmer-reported) */
const OBSERVATIONS = [
  { id: 'none',            label: 'No unusual observations', disease: 0,  pest: 0 },
  { id: 'spots',           label: 'Spots or lesions on leaves', disease: 14, pest: 2 },
  { id: 'discoloration',   label: 'Yellowing or discoloured foliage', disease: 10, pest: 5 },
  { id: 'wilting',         label: 'Wilting despite moist soil', disease: 12, pest: 3 },
  { id: 'chewing',         label: 'Chewed or ragged leaves', disease: 3,  pest: 16 },
  { id: 'insects',         label: 'Insects visibly present', disease: 3,  pest: 18 },
  { id: 'sticky',          label: 'Sticky residue / honeydew on leaves', disease: 4, pest: 13 },
  { id: 'powdery',         label: 'White powdery or fuzzy growth', disease: 18, pest: 2 }
];

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* Band-distance scoring: 0 when inside the ideal band, rising outside it */
function bandDistance(value, band, maxDist, weight) {
  if (value >= band[0] && value <= band[1]) return { pts: 0, outside: false, dist: 0 };
  const d = value < band[0] ? band[0] - value : value - band[1];
  const norm = clamp(d / maxDist, 0, 1);
  return { pts: norm * weight, outside: true, dist: d };
}

function classify(score) {
  if (score >= 70) return { level: 'Critical', badge: 'critical' };
  if (score >= 50) return { level: 'High', badge: 'high' };
  if (score >= 30) return { level: 'Moderate', badge: 'moderate' };
  return { level: 'Low', badge: 'low' };
}

/**
 * Demonstration risk assessment.
 * @returns {{disease:object, pest:object}} each with score, level, badge, factors[], prevention[], note
 */
function evaluateCropRisk(input) {
  const profile = CROP_PROFILE[input.crop] || CROP_PROFILE.tomato;
  const obs = OBSERVATIONS.find(function (o) { return o.id === input.observation; }) || OBSERVATIONS[0];

  let dis = 6, pest = 8;
  const dFactors = [], pFactors = [];

  /* ---- Temperature ---- */
  const t = bandDistance(input.temperature, profile.optimalTemp, 14, 16);
  if (t.outside) {
    const high = input.temperature > profile.optimalTemp[1];
    dis += t.pts;
    dFactors.push({ label: 'Temperature ' + input.temperature + ' °C outside the ' + profile.optimalTemp[0] + '–' + profile.optimalTemp[1] + ' °C comfort band for ' + cropLabel(input.crop), impact: Math.round(t.pts), dir: 'up' });
    if (high) { pest += t.pts * 0.7; pFactors.push({ label: 'Heat stress favours sap-feeding pests (' + profile.pests.slice(0, 2).join(', ') + ')', impact: Math.round(t.pts * 0.7), dir: 'up' }); }
    else { dFactors.push({ label: 'Cool conditions slow plant defence responses', impact: 4, dir: 'up' }); }
  } else {
    dFactors.push({ label: 'Temperature within optimal band for ' + cropLabel(input.crop), impact: 0, dir: 'down' });
  }

  /* ---- Humidity ---- */
  const h = bandDistance(input.humidity, profile.optimalHumidity, 25, 20);
  const hWeighted = h.pts * profile.humidityDiseaseWeight;
  dis += hWeighted;
  if (h.outside) {
    if (input.humidity > profile.optimalHumidity[1]) {
      dFactors.push({ label: 'Humidity ' + input.humidity + '% sustained above the ideal band — moisture on leaf surfaces encourages fungal and bacterial spores', impact: Math.round(hWeighted), dir: 'up' });
      pest += h.pts * 0.4;
      pFactors.push({ label: 'Elevated humidity aids soft-bodied insect multiplication', impact: Math.round(h.pts * 0.4), dir: 'up' });
    } else {
      pest += h.pts * 0.9;
      pFactors.push({ label: 'Dry air (' + input.humidity + '%) encourages mite and whitefly flare-ups', impact: Math.round(h.pts * 0.9), dir: 'up' });
      dFactors.push({ label: 'Humidity below ideal band — plant stress may reduce natural resistance', impact: Math.round(hWeighted * 0.6), dir: 'up' });
    }
  } else {
    dFactors.push({ label: 'Humidity within the optimal band', impact: 0, dir: 'down' });
  }

  /* ---- Rainfall (last 7 days, mm) ---- */
  const r = bandDistance(input.rainfall, [10, 45], 60, 14) ;
  const rWeighted = r.pts * profile.rainDiseaseWeight;
  dis += rWeighted;
  if (r.outside) {
    if (input.rainfall > 45) {
      dFactors.push({ label: 'Heavy rainfall (' + input.rainfall + ' mm/week) — rain splash spreads soil-borne spores onto foliage', impact: Math.round(rWeighted), dir: 'up' });
      pest += r.pts * 0.3;
    } else {
      dFactors.push({ label: 'Very low rainfall (' + input.rainfall + ' mm/week) — drought stress weakens natural defences', impact: Math.round(rWeighted * 0.7), dir: 'up' });
      pest += r.pts * 0.6;
      pFactors.push({ label: 'Dry spell conditions favour locust-type and mite activity', impact: Math.round(r.pts * 0.5), dir: 'up' });
    }
  } else {
    dFactors.push({ label: 'Rainfall in a moderate, typical range for the week', impact: 0, dir: 'down' });
  }

  /* ---- Soil moisture ---- */
  const sm = input.soilMoisture;
  if (sm > 80) {
    const pts = clamp((sm - 80) / 20, 0, 1) * 12;
    dis += pts;
    dFactors.push({ label: 'Waterlogged soil (' + sm + '%) — root oxygen stress and anaerobic pathogens', impact: Math.round(pts), dir: 'up' });
  } else if (sm < 35) {
    const pts = clamp((35 - sm) / 35, 0, 1) * 10;
    dis += pts * 0.8; pest += pts;
    dFactors.push({ label: 'Dry soil (' + sm + '% moisture) limiting plant vigour', impact: Math.round(pts * 0.8), dir: 'up' });
    pFactors.push({ label: 'Dry soil conditions increase red spider mite risk', impact: Math.round(pts), dir: 'up' });
  } else {
    dFactors.push({ label: 'Soil moisture in a healthy range', impact: 0, dir: 'down' });
  }

  /* ---- Irrigation frequency (times/week) ---- */
  const freq = input.irrigationFreq;
  if (input.crop === 'rice') {
    if (freq > 7) { pest += 4; pFactors.push({ label: 'Very frequent irrigation — check for planthopper eggs at water line', impact: 4, dir: 'up' }); }
  } else if (freq > 7) {
    const pts = clamp((freq - 7) / 6, 0, 1) * 12;
    dis += pts;
    dFactors.push({ label: 'Frequent overhead irrigation (' + freq + '×/week) lengthens leaf wetness duration', impact: Math.round(pts), dir: 'up' });
  } else if (freq < 2 && input.crop !== 'rice') {
    const pts = clamp((2 - freq) / 2, 0, 1) * 8;
    dis += pts; pest += pts * 0.5;
    dFactors.push({ label: 'Infrequent irrigation — moisture stress reduces resistance', impact: Math.round(pts), dir: 'up' });
  } else {
    dFactors.push({ label: 'Irrigation schedule is moderate and appropriate', impact: 0, dir: 'down' });
  }

  /* ---- Plant age (canopy density changes microclimate) ---- */
  const age = input.plantAge;
  if (age > 75) {
    dis += 7; pest += 6;
    dFactors.push({ label: 'Mature canopy (day ' + age + ') — dense foliage holds humidity inside the canopy', impact: 7, dir: 'up' });
    pFactors.push({ label: 'Mature growth stage attracts end-of-season pest concentration', impact: 6, dir: 'up' });
  } else if (age < 20) {
    dis += 5;
    dFactors.push({ label: 'Young seedlings (day ' + age + ') have limited defence reserves against damping-off pathogens', impact: 5, dir: 'up' });
  } else {
    dFactors.push({ label: 'Crop at a vegetative stage with good natural resilience', impact: 0, dir: 'down' });
  }

  /* ---- Farmer-reported observations ---- */
  if (obs.id !== 'none') {
    dis += obs.disease; pest += obs.pest;
    if (obs.disease > 5) dFactors.push({ label: 'Farmer reported: ' + obs.label.toLowerCase(), impact: obs.disease, dir: 'up' });
    if (obs.pest > 5) pFactors.push({ label: 'Farmer reported: ' + obs.label.toLowerCase(), impact: obs.pest, dir: 'up' });
  }

  /* ---- Image analysis (transparent simulated inspection) ---- */
  let imageAnalysis = null;
  if (input.imageAttached) {
    imageAnalysis = {
      note: 'Image inspection (simulated): colour histogram and texture cues reviewed. This demonstration cannot diagnose disease from an ordinary photo and does not replace laboratory testing.',
      addsDis: 4, addsPest: 2
    };
    dis += 4; pest += 2;
    dFactors.push({ label: 'Photograph attached — visible-symptom screening added a small uncertainty adjustment (cannot confirm disease from image alone)', impact: 4, dir: 'up' });
  }

  /* ---- Compile ---- */
  const dScore = Math.round(clamp(dis, 2, 98));
  const pScore = Math.round(clamp(pest, 2, 98));
  const dCls = classify(dScore);
  const pCls = classify(pScore);

  return {
    disease: {
      score: dScore, level: dCls.level, badge: dCls.badge,
      factors: dFactors.filter(f => f.impact > 0 || f.dir === 'down'),
      note: profile.diseaseNote,
      imageNote: imageAnalysis ? imageAnalysis.note : null,
      prevention: diseasePrevention(input.crop, dCls.level)
    },
    pest: {
      score: pScore, level: pCls.level, badge: pCls.badge,
      factors: pFactors.length ? pFactors : [{ label: 'No strong pest-promoting signals in the current inputs', impact: 0, dir: 'down' }],
      note: 'Key pest threats for ' + cropLabel(input.crop) + ': ' + profile.pests.join(', ') + '.',
      imageNote: null,
      prevention: pestPrevention(pCls.level)
    }
  };
}

function cropLabel(id) {
  if (typeof cropName === 'function') return cropName(id);
  return id;
}

function diseasePrevention(crop, level) {
  const base = {
    Low: [
      'Continue weekly scouting of 10 plants per field section.',
      'Maintain current irrigation schedule and record rainfall.'
    ],
    Moderate: [
      'Water at the base of plants in the morning to shorten leaf wetness.',
      'Remove and destroy visibly spotted leaves during scouting.',
      'Ensure adequate plant spacing for airflow through the canopy.'
    ],
    High: [
      'Apply preventive biological fungicide labelled for ' + cropName(crop) + ' in your region.',
      'Improve drainage and reduce overhead irrigation immediately.',
      'Send fresh symptomatic samples to your local agricultural extension for confirmation.'
    ],
    Critical: [
      'Contact your local agricultural officer for an on-site diagnosis within 48 hours.',
      'Isolate affected field sections and sanitise tools and footwear between plots.',
      'Remove severely infected plants; do not compost diseased material.'
    ]
  };
  return base[level] || base.Moderate;
}

function pestPrevention(level) {
  const base = {
    Low: [
      'Keep monitoring with sticky traps and evening inspections.',
      'Encourage natural predators with flowering border plants.'
    ],
    Moderate: [
      'Install pheromone or sticky traps at canopy height.',
      'Release or conserve natural predators such as ladybird beetles.',
      'Avoid broad-spectrum sprays that kill beneficial insects.'
    ],
    High: [
      'Apply neem-based or recommended biological pesticide at first signs of feeding.',
      'Hand-pick larvae during early morning inspection where practical.',
      'Rotate to a pest-break crop next season if pressure repeats.'
    ],
    Critical: [
      'Consult your agricultural extension officer for an emergency intervention plan.',
      'Apply a recommended control measure immediately and re-scout in 3 days.',
      'Consider sacrificing heavily infested sections to protect the rest of the field.'
    ]
  };
  return base[level] || base.Moderate;
}
