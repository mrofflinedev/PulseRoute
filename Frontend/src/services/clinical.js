export function calculateNews2Score({ bp = '120/80', pulse = '80', spo2 = '98' } = {}) {
  let score = 0;

  const systolic = parseInt(String(bp).split('/')[0], 10);
  if (!Number.isNaN(systolic)) {
    if (systolic <= 90 || systolic >= 220) score += 3;
    else if (systolic <= 100) score += 2;
    else if (systolic <= 110) score += 1;
  }

  const hr = parseInt(String(pulse), 10);
  if (!Number.isNaN(hr)) {
    if (hr <= 40 || hr >= 131) score += 3;
    else if (hr >= 111) score += 2;
    else if (hr <= 50 || hr >= 91) score += 1;
  }

  const ox = parseInt(String(spo2), 10);
  if (!Number.isNaN(ox)) {
    if (ox <= 91) score += 3;
    else if (ox <= 93) score += 2;
    else if (ox <= 95) score += 1;
  }

  if (score >= 7) {
    return { score, level: 'HIGH RISK · RESUSCITATION BAY', bg: '#fee2e2', color: '#dc2626' };
  }
  if (score >= 5) {
    return { score, level: 'MEDIUM RISK · URGENT REVIEW', bg: '#fef3c7', color: '#d97706' };
  }
  return { score, level: 'LOW RISK · STANDARD MONITORING', bg: '#ecfdf5', color: '#059669' };
}

export function getGoldenHourRemaining(createdAtIso) {
  if (!createdAtIso) return { text: '58m remaining', urgent: false };
  const createdMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(createdMs)) return { text: '58m remaining', urgent: false };

  const elapsedMins = Math.floor((Date.now() - createdMs) / 60000);
  const remaining = Math.max(0, 60 - elapsedMins);
  return {
    text: remaining > 0 ? `${remaining}m Golden Hour left` : 'Golden Hour elapsed',
    urgent: remaining <= 20,
  };
}
