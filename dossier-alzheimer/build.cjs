const fs = require('fs');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, ImageRun, PageBreak, Footer, PageNumber, LevelFormat, TabStopType, TabStopPosition, LineRuleType } = d;

const PAGES = fs.existsSync('pages.json') ? JSON.parse(fs.readFileSync('pages.json')) : {};
const FONT = 'Times New Roman';
const LINE = { line: 360, lineRule: LineRuleType.AUTO }; // interligne 1,5
const BLUE = '1F3A68', TINT = 'EAF0F8', GREY = 'F2F2F2';
const typo = s => s.replace(/'/g, '\u2019').replace(/ ([:;?!»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');

function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0, m;
  text = typo(text);
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, o.run || {}), alignment: o.align || AlignmentType.JUSTIFIED,
  spacing: { ...LINE, after: o.after ?? 160, before: o.before ?? 0 }, indent: o.indent, ...o.extra });

const W = 9026; // largeur utile A4 avec marges 2,5 cm ≈ 9070
const border = { style: BorderStyle.SINGLE, size: 4, color: 'A6A6A6' };
const borders = { top: border, bottom: border, left: border, right: border };
function table(headers, rows, widths) {
  const sum = widths.reduce((a, b) => a + b, 0);
  const mk = (t, head, w) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders,
    shading: head ? { fill: BLUE, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ spacing: { line: 260, lineRule: LineRuleType.AUTO, after: 0 },
      children: runs(t, head ? { bold: true, color: 'FFFFFF', size: 21, font: FONT } : { size: 21, font: FONT }) })],
  });
  return new Table({
    width: { size: sum, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: headers.map((h, i) => mk(h, true, widths[i])) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => {
        const cell = mk(c, false, widths[i]);
        return cell; }) }))],
  });
}
const caption = t => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 240 },
  children: [new TextRun({ text: typo(t), italics: true, size: 20, color: '404040' })] });
const capBefore = t => new Paragraph({ alignment: AlignmentType.LEFT, keepNext: true, spacing: { before: 120, after: 80 },
  children: [new TextRun({ text: typo(t), bold: true, size: 21, color: BLUE })] });

const TABLES = {
  facteurs: () => [capBefore('Tableau 1 – Les principaux facteurs de risque de la maladie d\'Alzheimer'), table(
    ['Facteur', 'Explication', 'Modifiable ?'],
    [['**L\'âge**', 'Principal facteur de risque. Le vieillissement favorise les processus neurodégénératifs, mais vieillir ne signifie pas développer la maladie.', 'Non'],
     ['**La génétique**', 'La variante ε4 du gène APOE augmente le risque. Il existe aussi de rares formes familiales héréditaires liées à des mutations.', 'Non'],
     ['**Cardiovasculaire et métabolique**', 'Hypertension, diabète, obésité, excès de cholestérol : ils altèrent la santé des vaisseaux et le fonctionnement cérébral.', 'Oui'],
     ['**Le mode de vie**', 'Sédentarité, tabac, excès d\'alcool, alimentation déséquilibrée. À l\'inverse, l\'activité physique régulière est protectrice.', 'Oui'],
     ['**Social et sensoriel**', 'Isolement social, dépression, perte auditive, troubles visuels non corrigés.', 'En partie']],
    [2100, 5626, 1300]), caption('Source : d\'après Assurance Maladie (2025) et Livingston et al. (2024)')],
  stades: () => [capBefore('Tableau 2 – Les trois stades de la maladie d\'Alzheimer'), table(
    ['Stade', 'Ce qui caractérise la personne', 'Autonomie', 'Enjeux pour l\'APA'],
    [['**Léger** (MMSE ≥ 20)', 'Oublis récents, manque du mot, difficultés pour les tâches complexes (budget, démarches).', 'Conservée pour la plupart des gestes du quotidien', 'Installer une habitude d\'activité, travail en groupe, endurance et force'],
     ['**Modéré** (MMSE 10 à 19)', 'Désorientation, troubles du langage et des gestes, troubles du comportement fréquents.', 'Aide nécessaire pour plusieurs activités', 'Routine stable, consignes simples, marche, équilibre, prévention des chutes'],
     ['**Sévère** (MMSE < 10)', 'Langage très réduit, proches parfois non reconnus, troubles de la marche et de la déglutition.', 'Dépendance pour les actes essentiels', 'Mobilisations, transferts, position assise, plaisir et relation']],
    [1700, 3026, 2000, 2300]), caption('Source : d\'après HAS (2018) et Ministère de la Santé (s.d.) – seuils indicatifs')],
  pratiques: () => [capBefore('Tableau 3 – Comparaison des trois pratiques étudiées'), table(
    ['Pratique', 'Capacités sollicitées', 'Atouts pour la maladie', 'Adaptations à prévoir'],
    [['**Tango**', 'Marche, équilibre, transferts de poids, changements de direction', 'Guidage par un partenaire, musique, pas de chorégraphie à retenir', 'Partenaire formé, rythme lent, sol non glissant, pauses'],
     ['**Danse en général**', 'Endurance, coordination, mémoire de séquences', 'Mémoire musicale préservée, plaisir, lien social', 'Pas simples et répétés, possibilité de danse assise'],
     ['**Arts martiaux** (tai-chi, karaté adapté)', 'Équilibre, force des jambes, concentration, mémoire de séquences', 'Mouvements lents et contrôlés, réduction des chutes', 'Pas de contact ni de chute, enchaînements courts, appui possible sur une chaise']],
    [1700, 2500, 2500, 2326]), caption('Réalisation personnelle')],
  seance: () => [capBefore('Tableau 4 – Exemple de séance d\'APA (stade léger à modéré, environ 45 minutes, en groupe)'), table(
    ['Temps', 'Contenu', 'Objectif'],
    [['10 min', 'Accueil, rappel du prénom de chacun, échauffement en musique (marche sur place, mobilisations articulaires)', 'Repères, préparation à l\'effort'],
     ['10 min', 'Renforcement : levers de chaise, montées sur la pointe des pieds, élastiques', 'Force des membres inférieurs'],
     ['15 min', 'Pas de tango ou enchaînement de tai-chi en musique : marche avant et arrière, transferts de poids, arrêts', 'Équilibre, coordination, mémoire procédurale'],
     ['5 min', 'Jeu en double tâche simple : marcher en nommant des couleurs', 'Attention, marche en double tâche'],
     ['5 min', 'Retour au calme, étirements, échange sur le ressenti', 'Récupération, lien social']],
    [1100, 5226, 2700]), caption('Réalisation personnelle')],
};

function fig(file, cap) {
  const img = fs.readFileSync(file);
  // dimensions PNG
  const w = img.readUInt32BE(16), h = img.readUInt32BE(20);
  const tw = 560, th = Math.round(tw * h / w);
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 },
    children: [new ImageRun({ type: 'png', data: img, transformation: { width: tw, height: th } })] }), caption(cap)];
}

// --- contenu
const md = fs.readFileSync('contenu.md', 'utf8').split('\n');
const body = [];
const toc = [];
let firstH1 = true;
let para = [];
for (const raw of md) {
  const l = raw.trimEnd();
  if (!l) continue;
  if (l.startsWith('# ')) {
    const t = l.slice(2);
    if (!firstH1) body.push(new Paragraph({ children: [new PageBreak()] }));
    firstH1 = false;
    body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(typo(t))] }));
    toc.push([1, t]);
  } else if (l.startsWith('## ')) {
    body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(typo(l.slice(3)))] })); toc.push([2, l.slice(3)]);
  } else if (l.startsWith('### ')) {
    body.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(typo(l.slice(4)))] })); toc.push([3, l.slice(4)]);
  } else if (l.startsWith('- ')) {
    body.push(new Paragraph({ numbering: { reference: 'puces', level: 0 }, alignment: AlignmentType.JUSTIFIED,
      spacing: { ...LINE, after: 60 }, children: runs(l.slice(2)) }));
  } else if (l.startsWith('> ')) {
    const t = l.slice(2);
    const m = t.match(/^([^:]+ : |[^?]+\? )/);
    const ch = [];
    if (m && m[0].length < 40) { ch.push(new TextRun({ text: typo(m[0]), bold: true, color: BLUE })); ch.push(...runs(t.slice(m[0].length))); }
    else ch.push(...runs(t, { bold: true, color: BLUE }));
    body.push(new Paragraph({ children: ch, alignment: AlignmentType.JUSTIFIED, spacing: { ...LINE, before: 120, after: 200 },
      shading: { fill: TINT, type: ShadingType.CLEAR, color: 'auto' },
      border: { left: { style: BorderStyle.SINGLE, size: 24, color: BLUE, space: 8 } }, indent: { left: 200, right: 200 } }));
  } else if (l.startsWith('!table:')) {
    body.push(...TABLES[l.slice(7)]());
  } else if (l.startsWith('!fig:')) {
    const [f, c] = l.slice(5).split('|'); body.push(...fig(f, c));
  } else {
    body.push(P(l, { extra: { indent: { firstLine: 0 } } }));
  }
}

// --- bibliographie
const biblio = fs.readFileSync('biblio.txt', 'utf8').split('\n').filter(Boolean);
body.push(new Paragraph({ children: [new PageBreak()] }));
body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Bibliographie')] }));
toc.push([1, 'Bibliographie']);
for (const b of biblio) {
  if (b.startsWith('## ')) { body.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(typo(b.slice(3)))] })); continue; }
  body.push(new Paragraph({ children: runs(b, { size: 22 }), alignment: AlignmentType.LEFT,
    spacing: { line: 276, lineRule: LineRuleType.AUTO, after: 120 }, indent: { left: 567, hanging: 567 } }));
}

// --- page de garde
const C = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 80, before: o.before ?? 0 },
  children: [new TextRun({ text: typo(t), size: o.size ?? 24, bold: o.bold, color: o.color, italics: o.it, font: FONT })] });
const rule = () => new Paragraph({ spacing: { before: 120, after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 1 } }, children: [] });
const garde = [
  C('Université de Caen Normandie', { size: 26, bold: true, color: BLUE }),
  C('UFR STAPS – Licence 2 STAPS, parcours Activité Physique Adaptée et Santé (APAS)', { size: 22 }),
  C('UE Identification des publics spécifiques – Enseignant : G. Quarck', { size: 22, after: 1800 }),
  rule(),
  C('LA MALADIE D\'ALZHEIMER', { size: 44, bold: true, color: BLUE, before: 120, after: 160 }),
  C('Caractéristiques, prise en charge et effets de l\'activité physique adaptée', { size: 28, it: true, after: 120 }),
  rule(),
  C('Dossier réalisé en binôme', { size: 24, before: 1800, after: 120 }),
  C('[NOM Prénom 1] – n° étudiant [à compléter]', { size: 24, bold: true }),
  C('[NOM Prénom 2] – n° étudiant [à compléter]', { size: 24, bold: true, after: 1600 }),
  C('Année universitaire 2026-2027', { size: 22 }),
  new Paragraph({ children: [new PageBreak()] }),
];

// --- sommaire statique (numéros de page issus d'un premier rendu)
const somm = [new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Sommaire')] })];
for (const [lvl, t] of toc) {
  const pg = PAGES[t] ?? '00';
  somm.push(new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: 9026, leader: 'dot' }],
    indent: { left: (lvl - 1) * 400 }, spacing: { after: lvl === 1 ? 80 : 30, before: lvl === 1 ? 120 : 0 },
    children: [new TextRun({ text: typo(t), bold: lvl === 1, size: lvl === 3 ? 21 : 23 }), new TextRun({ text: '\t' + pg, bold: lvl === 1, size: lvl === 3 ? 21 : 23 })],
  }));
}
somm.push(new Paragraph({ children: [new PageBreak()] }));

const doc = new Document({
  creator: 'Binôme L2 APAS', title: 'La maladie d\'Alzheimer',
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 32, bold: true, color: BLUE },
        paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: BLUE, space: 4 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 27, bold: true, color: BLUE }, paragraph: { spacing: { before: 300, after: 140 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true, italics: true, color: '333333' }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: 'puces', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 567, hanging: 283 } } } }] }] },
  sections: [{
    properties: { titlePage: true, page: { margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
        new TextRun({ text: 'La maladie d\u2019Alzheimer – L2 APAS     ', size: 18, color: '808080' }),
        new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children: [...garde, ...somm, ...body],
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync('Dossier_Alzheimer_L2APAS.docx', b); console.log('ok', toc.length); });
