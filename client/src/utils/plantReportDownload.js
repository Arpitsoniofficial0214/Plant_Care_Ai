const ACTIVE_PLANT_KEY = 'plantcare_active_plant_report';

export function saveActivePlantReport(diagnosis) {
  if (!diagnosis) return;
  try {
    sessionStorage.setItem(ACTIVE_PLANT_KEY, JSON.stringify(diagnosis));
  } catch {
    // ignore storage quota errors
  }
}

export function getActivePlantReport() {
  try {
    const raw = sessionStorage.getItem(ACTIVE_PLANT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function sanitizePdfText(str) {
  return String(str || '')
    .replace(/[→]/g, '->')
    .replace(/[–—]/g, '-')
    .replace(/[₹]/g, 'Rs. ')
    .replace(/[•]/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfString(str) {
  return sanitizePdfText(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(text, maxChars = 84) {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? `${w.slice(0, maxChars - 3)}...` : w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generate a real multi-page PDF 1.4 Blob in pure JavaScript and trigger download.
 */
function buildAndDownloadPdf(filename, styledLines) {
  const linesPerPage = 48;
  const pages = [];
  for (let i = 0; i < styledLines.length; i += linesPerPage) {
    pages.push(styledLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) {
    pages.push([{ text: 'No plant details available.', bold: false, size: 11 }]);
  }

  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  // 1: Catalog, 2: Pages placeholder, 3: Regular Font, 4: Bold Font
  addObj('<< /Type /Catalog /Pages 2 0 R >>');
  addObj(''); // placeholder for /Pages
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds = [];
  for (const pageLines of pages) {
    const streamOps = ['BT'];
    let y = 795;
    for (const item of pageLines) {
      const fontRef = item.bold ? '/F2' : '/F1';
      const fontSize = item.size || 10.5;
      streamOps.push(`${fontRef} ${fontSize} Tf`);
      streamOps.push(`1 0 0 1 44 ${y} Tm`);
      streamOps.push(`(${escapePdfString(item.text)}) Tj`);
      y -= item.gap || 15;
    }
    streamOps.push('ET');
    const streamContent = streamOps.join('\n');
    const contentId = addObj(
      `<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream`
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadPlantDiagnosisPdf(diagnosis) {
  if (!diagnosis) return false;

  const recs = diagnosis.recommendations || {};
  const crop =
    diagnosis.detected_crop ||
    String(diagnosis.top_prediction || recs.condition || 'Plant')
      .split('___')[0]
      .split('_(')[0]
      .split(',')[0];
  const condition = recs.display_name || diagnosis.top_prediction || recs.condition || 'Diagnosis';
  const confidence =
    diagnosis.top_confidence_pct !== undefined
      ? `${diagnosis.top_confidence_pct}%`
      : diagnosis.top_confidence !== undefined
        ? `${(diagnosis.top_confidence * 100).toFixed(1)}%`
        : recs.confidence !== undefined
          ? `${(recs.confidence * 100).toFixed(1)}%`
          : 'N/A';

  const lines = [];
  const pushHeading = (title) => {
    lines.push({ text: title, bold: true, size: 13, gap: 20 });
  };
  const pushParagraph = (label, value) => {
    const full = label ? `${label}: ${value}` : value;
    for (const line of wrapLines(full, 82)) {
      lines.push({ text: line, bold: false, size: 10.5, gap: 14 });
    }
  };
  const pushSpacer = () => lines.push({ text: ' ', bold: false, size: 10, gap: 10 });

  pushHeading('PLANTCARE AI - PLANT DETAILS & PATHOLOGY REPORT');
  pushParagraph('Generated On', new Date().toLocaleString());
  pushSpacer();

  pushHeading('1. Plant & Disease Identification');
  pushParagraph('Crop / Plant', crop);
  if (diagnosis.species_info?.scientific_name) {
    pushParagraph('Scientific Name', diagnosis.species_info.scientific_name);
  }
  if (diagnosis.species_info?.family) {
    pushParagraph('Botanical Family', diagnosis.species_info.family);
  }
  pushParagraph('Condition Detected', condition);
  pushParagraph('Health Score', `${diagnosis.health_score ?? recs.health_score ?? 'N/A'} / 100`);
  pushParagraph('Severity Level', diagnosis.severity || recs.severity || 'N/A');
  if (diagnosis.pathogen_type) pushParagraph('Pathogen Type', diagnosis.pathogen_type);
  pushParagraph('Confidence', confidence);
  if (diagnosis.image_name) pushParagraph('Sample File', diagnosis.image_name);
  pushSpacer();

  if (recs.description || recs.causes) {
    pushHeading('2. Pathology Summary');
    if (recs.description) pushParagraph('About Condition', recs.description);
    if (recs.causes) pushParagraph('Causes', recs.causes);
    pushSpacer();
  }

  const cibrc = diagnosis.cibrc_compliance;
  if (cibrc) {
    pushHeading('3. CIBRC Verified Pesticide & Safety Compliance');
    pushParagraph('Recommended Pesticide', cibrc.recommendedPesticide);
    pushParagraph('Active Ingredient', cibrc.activeIngredient);
    pushParagraph('Formulation', cibrc.formulation);
    pushParagraph('Verified Dosage', cibrc.verifiedDosage);
    pushParagraph('Application Method', cibrc.applicationMethod);
    if (cibrc.safety) {
      pushParagraph('Pre-Harvest Interval (PHI)', cibrc.safety.phi);
      pushParagraph('Restricted-Entry Interval (REI)', cibrc.safety.rei);
      pushParagraph('Required PPE', cibrc.safety.ppe);
      pushParagraph('Max Application Limit', cibrc.safety.maxLimit);
    }
    if (cibrc.organicAlternative) {
      pushParagraph(
        'Organic Alternative',
        `${cibrc.organicAlternative.bioAgent} (${cibrc.organicAlternative.rate})`
      );
    }
    pushSpacer();
  }

  if (Array.isArray(recs.recommendations) && recs.recommendations.length > 0) {
    pushHeading('4. Care & Treatment Action Plan');
    for (const item of recs.recommendations) {
      pushParagraph(`[${item.category}]`, item.text);
    }
    pushSpacer();
  }

  if (Array.isArray(diagnosis.commercial_remedies) && diagnosis.commercial_remedies.length > 0) {
    pushHeading('5. Recommended Commercial Remedies (IFFCO / Govt Store)');
    for (const rem of diagnosis.commercial_remedies) {
      pushParagraph(rem.name, `Rs. ${rem.priceInr} (${rem.packSize}) - ${rem.dosage}`);
    }
  }

  const safeCropName = sanitizePdfText(crop).replace(/[^a-zA-Z0-9_-]+/g, '_');
  buildAndDownloadPdf(`Plant_Details_${safeCropName || 'Report'}.pdf`, lines);
  return true;
}

export function downloadSavedPlantPdf(plant) {
  if (!plant) return false;
  const lines = [
    { text: 'PLANTCARE AI - SAVED PLANT DETAILS', bold: true, size: 13, gap: 22 },
    { text: `Plant Name: ${plant.name || 'N/A'}`, bold: true, size: 11, gap: 16 },
    { text: `Species: ${plant.species || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    { text: `Location: ${plant.location || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    {
      text: `Watering Frequency: Every ${plant.wateringFrequencyDays || 7} days`,
      bold: false,
      size: 10.5,
      gap: 15,
    },
    { text: `Sunlight: ${plant.sunlight || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    {
      text: `Last Watered: ${plant.lastWatered ? String(plant.lastWatered).slice(0, 10) : 'Not recorded'}`,
      bold: false,
      size: 10.5,
      gap: 15,
    },
    ...wrapLines(`Notes: ${plant.notes || 'None'}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
  ];

  const safeName = sanitizePdfText(plant.name).replace(/[^a-zA-Z0-9_-]+/g, '_');
  buildAndDownloadPdf(`Plant_${safeName || 'Details'}.pdf`, lines);
  return true;
}

export function downloadSpeciesPdf(sp) {
  if (!sp) return false;
  const lines = [
    { text: `BOTANICAL PLANT GUIDE - ${sp.name}`, bold: true, size: 13, gap: 22 },
    { text: `Scientific Name: ${sp.scientific_name || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    { text: `Family: ${sp.family || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    { text: `Type: ${sp.type || 'N/A'}`, bold: false, size: 10.5, gap: 15 },
    ...wrapLines(`Description: ${sp.description || ''}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
    ...wrapLines(`Sunlight: ${sp.sun_requirements || 'N/A'}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
    ...wrapLines(`Watering: ${sp.water_requirements || 'N/A'}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
    ...wrapLines(`Soil Preference: ${sp.soil_preference || 'N/A'}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
    ...wrapLines(`Common Diseases: ${(sp.common_diseases || []).join(', ')}`, 82).map((t) => ({
      text: t,
      bold: false,
      size: 10.5,
      gap: 14,
    })),
  ];

  const safeName = sanitizePdfText(sp.name).replace(/[^a-zA-Z0-9_-]+/g, '_');
  buildAndDownloadPdf(`Plant_Guide_${safeName || 'Species'}.pdf`, lines);
  return true;
}
