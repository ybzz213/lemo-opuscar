const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, ImageRun, PageBreak, Footer, Header, PageNumber, LevelFormat, TabStopType, LineRuleType,
  VerticalAlign, NumberFormat } = require('docx');

const PAGES = fs.existsSync('pages.json') ? JSON.parse(fs.readFileSync('pages.json')) : {};
const FONT = 'Calibri';
const LINE = { line: 360, lineRule: LineRuleType.AUTO }; // interligne 1,5
const TLINE = { line: 264, lineRule: LineRuleType.AUTO };
const W = 9070;
const NAVY = '1F3A68';
const PART = { // couleur principale, teinte claire, teinte moyenne
  0: ['1F3A68', 'EDF1F7', 'C9D4E6'],
  1: ['2E5A9C', 'EAF1FB', 'C7D8F0'],
  2: ['17806D', 'E6F4F1', 'BFE3DA'],
  3: ['C8691C', 'FCF0E3', 'F3D3B2'],
};
const GREEN = ['2E8B57', 'E8F5EE'], ORANGE = ['C8691C', 'FCF0E3'], GREY = ['595959', 'F3F3F3'];
let cur = PART[0];

const typo = s => s.replace(/'/g, '\u2019').replace(/ ([:;?!»%])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
function runs(text, base = {}) {
  const out = []; const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\{g\})/g; let last = 0, m;
  text = typo(text);
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t === '{g}') { out.push(new TextRun({ text: '*', ...base, bold: true, superScript: true, color: cur[0] })); last = m.index + t.length; continue; }
    out.push(t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), ...base, bold: true }) : new TextRun({ text: t.slice(1, -1), ...base, italics: true }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, o.run || {}), alignment: o.align || AlignmentType.JUSTIFIED,
  spacing: { ...(o.tight ? TLINE : LINE), after: o.after ?? 140, before: o.before ?? 0 }, keepNext: o.keepNext, indent: o.indent });
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: none, bottom: none, left: none, right: none };
const line = (c, s = 4) => ({ style: BorderStyle.SINGLE, size: s, color: c });
const cellP = (t, o = {}) => new Paragraph({ alignment: o.align || AlignmentType.LEFT, spacing: { ...(o.line || TLINE), after: o.after ?? 0, before: o.before ?? 0 },
  children: runs(t, { size: o.size ?? 21, color: o.color, bold: o.bold, font: FONT }) });

// ---------- composants
function table(num, title, headers, rows, widths, source, opt = {}) {
  const [c, light] = cur;
  const sum = widths.reduce((a, b) => a + b, 0);
  const b = { top: line('FFFFFF', 4), bottom: line(cur[2], 4), left: line('FFFFFF', 4), right: line('FFFFFF', 4) };
  const head = new TableRow({ tableHeader: true, children: headers.map((h, i) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA }, borders: b, shading: { fill: c, type: ShadingType.CLEAR, color: 'auto' },
    margins: { top: 80, bottom: 80, left: 110, right: 110 }, verticalAlign: VerticalAlign.CENTER,
    children: [cellP(h, { bold: true, color: 'FFFFFF' })] })) });
  const body = rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((t, i) => {
    let fill = ri % 2 ? light : 'FFFFFF';
    let color, bold;
    if (i === 0) bold = true;
    if (opt.firstColFill) { fill = opt.firstColFill[ri] && i === 0 ? opt.firstColFill[ri] : fill; }
    if (opt.tag && i === opt.tag) { color = /^Oui/.test(t) ? GREEN[0] : /^Non/.test(t) ? 'B03A2E' : ORANGE[0]; bold = true; }
    return new TableCell({ width: { size: widths[i], type: WidthType.DXA }, borders: b, shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
      margins: { top: 70, bottom: 70, left: 110, right: 110 }, verticalAlign: VerticalAlign.CENTER,
      children: t.split(' / ').map(x => cellP(x, { color: (opt.firstColWhite && i === 0) ? 'FFFFFF' : color, bold })) });
  }) }));
  const out = [capTop(`Tableau ${num} – ${title}`), new Table({ width: { size: sum, type: WidthType.DXA }, columnWidths: widths, rows: [head, ...body] })];
  out.push(capBottom(source));
  return out;
}
const capTop = t => new Paragraph({ keepNext: true, spacing: { before: 160, after: 80 },
  children: [new TextRun({ text: typo(t), bold: true, size: 21, color: cur[0] })] });
const capBottom = t => new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 60, after: 240 },
  children: [new TextRun({ text: typo(t), italics: true, size: 18, color: '7F7F7F' })] });

function box(label, text, [c, light], opt = {}) {
  const children = [];
  if (label) children.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: typo(label).toUpperCase(), bold: true, size: 19, color: c, characterSpacing: 20 })] }));
  const texts = Array.isArray(text) ? text : [text];
  texts.forEach(t => children.push(new Paragraph({ alignment: opt.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED, spacing: { ...LINE, after: 0 },
    children: runs(t, { size: opt.size ?? 23, color: opt.color, bold: opt.bold, italics: opt.italics }) })));
  return [new Paragraph({ spacing: { before: 80, after: 0 }, children: [] }), new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({
    width: { size: W, type: WidthType.DXA }, shading: { fill: light, type: ShadingType.CLEAR, color: 'auto' },
    borders: { top: opt.full ? line(c, 12) : none, bottom: opt.full ? line(c, 12) : none, right: opt.full ? line(c, 12) : none, left: line(c, 36) },
    margins: { top: 140, bottom: 140, left: 220, right: 220 }, children })] })] }), new Paragraph({ spacing: { after: 160 }, children: [] })];
}

function stats(items) {
  const n = items.length, w = Math.floor(W / n);
  const cells = items.map(([big, small, src]) => new TableCell({
    width: { size: w, type: WidthType.DXA }, shading: { fill: cur[1], type: ShadingType.CLEAR, color: 'auto' },
    borders: { top: line(cur[0], 24), bottom: none, left: line('FFFFFF', 24), right: line('FFFFFF', 24) },
    margins: { top: 140, bottom: 140, left: 120, right: 120 }, verticalAlign: VerticalAlign.TOP,
    children: [cellP(big, { size: 40, bold: true, color: cur[0], align: AlignmentType.CENTER }),
      cellP(small, { size: 20, align: AlignmentType.CENTER, before: 40 }),
      ...(src ? [cellP(src, { size: 16, color: '7F7F7F', align: AlignmentType.CENTER, before: 40 })] : [])] }));
  return [new Paragraph({ spacing: { before: 80 }, children: [] }), new Table({ width: { size: w * n, type: WidthType.DXA }, columnWidths: Array(n).fill(w), rows: [new TableRow({ cantSplit: true, children: cells })] }), new Paragraph({ spacing: { after: 200 }, children: [] })];
}

function cards(items) {
  const w = Math.floor(W / 2), rows = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(new TableRow({ cantSplit: true, children: [0, 1].map(k => {
      const it = items[i + k];
      return new TableCell({ width: { size: w, type: WidthType.DXA },
        shading: { fill: it ? cur[1] : 'FFFFFF', type: ShadingType.CLEAR, color: 'auto' },
        borders: { top: it ? line(cur[0], 18) : none, bottom: line('FFFFFF', 30), left: line('FFFFFF', 30), right: line('FFFFFF', 30) },
        margins: { top: 120, bottom: 140, left: 180, right: 180 },
        children: it ? [cellP(it[0], { size: 23, bold: true, color: cur[0], after: 60 }), ...it[1].map(t => new Paragraph({
          numbering: { reference: 'cartes', level: 0 }, spacing: { ...TLINE, after: 30 }, children: runs(t, { size: 21 }) }))]
          : [new Paragraph({ children: [] })] });
    }) }));
  }
  return [new Paragraph({ spacing: { before: 60 }, children: [] }), new Table({ width: { size: w * 2, type: WidthType.DXA }, columnWidths: [w, w], rows }), new Paragraph({ spacing: { after: 160 }, children: [] })];
}

function steps(items) {
  const rows = items.map(([t, d], i) => new TableRow({ cantSplit: true, children: [
    new TableCell({ width: { size: 700, type: WidthType.DXA }, shading: { fill: cur[0], type: ShadingType.CLEAR, color: 'auto' },
      borders: { top: line('FFFFFF', 24), bottom: line('FFFFFF', 24), left: none, right: none }, verticalAlign: VerticalAlign.CENTER,
      children: [cellP(String(i + 1), { size: 32, bold: true, color: 'FFFFFF', align: AlignmentType.CENTER })] }),
    new TableCell({ width: { size: W - 700, type: WidthType.DXA }, shading: { fill: cur[1], type: ShadingType.CLEAR, color: 'auto' },
      borders: { top: line('FFFFFF', 24), bottom: line('FFFFFF', 24), left: none, right: none }, margins: { top: 90, bottom: 90, left: 200, right: 200 },
      children: [cellP(t, { size: 22, bold: true, color: cur[0] }), cellP(d, { size: 21, before: 30 })] }),
  ] }));
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [700, W - 700], rows }), new Paragraph({ spacing: { after: 160 }, children: [] })];
}

function fig(file, cap, width = 520) {
  const img = fs.readFileSync(file);
  const w = img.readUInt32BE(16), h = img.readUInt32BE(20);
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 0 },
    children: [new ImageRun({ type: 'png', data: img, transformation: { width, height: Math.round(width * h / w) } })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 240 }, children: [new TextRun({ text: typo(cap), italics: true, size: 19, color: '595959' })] })];
}

function banner(text, pbb) {
  const m = text.match(/^Partie (I+) – (.*)$/);
  const kicker = m ? `PARTIE ${m[1]}` : null, title = m ? m[2] : text;
  const ch = [];
  if (kicker) ch.push(new TextRun({ text: kicker, bold: true, size: 22, color: 'FFFFFF', characterSpacing: 60 }), new TextRun({ text: '', break: 1 }));
  ch.push(new TextRun({ text: typo(title), bold: true, size: 34, color: 'FFFFFF' }));
  return new Paragraph({ heading: HeadingLevel.HEADING_1, children: ch, shading: { fill: cur[0], type: ShadingType.CLEAR, color: 'auto' },
    border: { top: line(cur[0], 24), bottom: line(cur[0], 24), left: line(cur[0], 24), right: line(cur[0], 24) },
    spacing: { before: 0, after: 320, line: 300, lineRule: LineRuleType.AUTO }, indent: { left: 120, right: 120 }, pageBreakBefore: !!pbb });
}
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: typo(t), color: cur[0] })],
  border: { bottom: line(cur[2], 8) } });
const h3 = t => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [
  new TextRun({ text: '▌ ', color: cur[0] }), new TextRun({ text: typo(t) })] });

// ---------- données
const D = {
  tables: {
    normal: () => table(1, 'Vieillissement normal ou maladie d\'Alzheimer ?', ['Vieillissement normal', 'Maladie d\'Alzheimer'],
      [['Oublier un nom, puis s\'en souvenir plus tard', 'Oublier un événement récent en entier, sans souvenir ultérieur'],
       ['Égarer ses clés de temps en temps', 'Ranger des objets à des endroits inhabituels, de façon répétée'],
       ['Chercher un mot occasionnellement', 'Manque du mot fréquent, phrases qui s\'appauvrissent'],
       ['Autonomie conservée', 'Retentissement progressif sur la vie quotidienne']], [4535, 4535], 'D\'après Inserm (2025) et France Alzheimer (s.d.)'),
    facteurs: () => table(2, 'Les principaux facteurs de risque', ['Facteur', 'Explication', 'Modifiable ?'],
      [['L\'âge', 'Principal facteur de risque. Le vieillissement favorise les processus neurodégénératifs, mais vieillir ne signifie pas développer la maladie.', 'Non'],
       ['La génétique', 'La variante ε4 du gène APOE{g} augmente le risque. De rares formes familiales sont liées à des mutations héréditaires.', 'Non'],
       ['Cardiovasculaire et métabolique', 'Hypertension, diabète, obésité, excès de cholestérol : ils altèrent les vaisseaux et le fonctionnement cérébral.', 'Oui'],
       ['Le mode de vie', 'Sédentarité, tabac, excès d\'alcool, alimentation déséquilibrée. L\'activité physique régulière est protectrice.', 'Oui'],
       ['Social et sensoriel', 'Isolement social, dépression, perte auditive, troubles visuels non corrigés.', 'En partie']],
      [2300, 5470, 1300], 'D\'après Assurance Maladie (2025) et Livingston et al. (2024)', { tag: 2 }),
    clinique: () => table(3, 'Les manifestations cliniques de la maladie', ['Fonction', 'Terme médical', 'Ce que l\'on observe', 'Exemple concret'],
      [['Mémoire', 'Amnésie', 'Les nouvelles informations ne sont plus enregistrées ; les souvenirs anciens résistent plus longtemps', 'Oublie la visite de la veille, répète la même question'],
       ['Langage', 'Aphasie', 'Manque du mot, puis difficultés de compréhension', 'Dit « le truc » pour désigner une fourchette'],
       ['Gestes', 'Apraxie', 'Difficulté à réaliser des gestes volontaires, malgré une force intacte', 'Ne sait plus enfiler une veste'],
       ['Reconnaissance', 'Agnosie', 'Les objets, puis les visages ne sont plus reconnus', 'Ne reconnaît plus un proche (stade avancé)'],
       ['Orientation', 'Désorientation', 'Dans le temps d\'abord, puis dans l\'espace', 'Se perd sur un trajet habituel'],
       ['Fonctions exécutives', 'Syndrome dysexécutif', 'Difficulté à planifier, organiser, faire deux choses à la fois', 'N\'arrive plus à suivre une recette']],
      [1700, 1650, 3200, 2520], 'D\'après Ministère de la Santé (s.d.) et Inserm (2025)'),
    stades: () => table(4, 'Les trois stades de la maladie', ['Stade', 'Ce qui caractérise la personne', 'Autonomie', 'Enjeux pour l\'APA'],
      [['Léger / MMSE ≥ 20', 'Oublis récents, manque du mot, difficultés pour les tâches complexes (budget, démarches)', 'Conservée pour la plupart des gestes du quotidien', 'Installer une habitude d\'activité, groupe, endurance et force'],
       ['Modéré / MMSE 10 à 19', 'Désorientation, troubles du langage et des gestes, troubles du comportement fréquents', 'Aide nécessaire pour plusieurs activités', 'Routine stable, consignes simples, marche, équilibre, prévention des chutes'],
       ['Sévère / MMSE < 10', 'Langage très réduit, proches parfois non reconnus, troubles de la marche et de la déglutition', 'Dépendance pour les actes essentiels', 'Mobilisations, transferts, position assise, plaisir et relation']],
      [1700, 2970, 2000, 2400], 'D\'après HAS (2018) et Ministère de la Santé (s.d.) – seuils indicatifs',
      { firstColFill: ['7FA3D6', '2E5A9C', '1B355E'], firstColWhite: true }),
    tests: () => table(5, 'Les principaux tests de repérage', ['Test', 'Ce qu\'il évalue', 'Principe'],
      [['MMSE / (Folstein et al., 1975)', 'Fonctionnement cognitif global', 'Questionnaire noté sur 30 : orientation, mémoire, attention, calcul, langage, praxies'],
       ['Test des 5 mots / (Dubois et al., 2002)', 'Mémoire épisodique{g}', 'Apprendre 5 mots puis les rappeler, avec un indice si besoin, pour distinguer un trouble de mémoire d\'un trouble de l\'attention'],
       ['Test de l\'horloge', 'Organisation visuo-spatiale, fonctions exécutives', 'Dessiner une horloge et placer les aiguilles sur une heure donnée'],
       ['Échelle IADL (Lawton)', 'Autonomie dans la vie quotidienne', 'Questions sur le téléphone, les courses, les médicaments, le budget']],
      [2500, 2600, 3970], 'D\'après HAS (2018)'),
    medicaments: () => table(6, 'Les traitements médicamenteux', ['Classe', 'Exemples', 'Action', 'Limites'],
      [['Anticholinestérasiques', 'Donépézil, galantamine, rivastigmine', 'Augmentent l\'acétylcholine{g}, un messager chimique de la mémoire', 'Effet modeste, effets digestifs et cardiaques ; non remboursés depuis 2018'],
       ['Antagoniste NMDA', 'Mémantine', 'Protège les neurones d\'un excès de glutamate', 'Effet modeste ; non remboursée depuis 2018'],
       ['Anticorps anti-amyloïdes', 'Lécanémab', 'Éliminent les plaques amyloïdes', 'Stade précoce seulement, surveillance IRM (œdème, micro-hémorragies), accès limité']],
      [2100, 1900, 2500, 2570], 'D\'après HAS (2016) et van Dyck et al. (2023)'),
    nonmedic: () => table(7, 'Les principales approches non médicamenteuses', ['Intervenant ou approche', 'Objectifs'],
      [['Orthophoniste', 'Maintenir la communication, conseiller l\'entourage sur la façon de parler à la personne'],
       ['Stimulation et réhabilitation cognitives', 'Entretenir les capacités préservées par des exercices et des activités du quotidien'],
       ['Ergothérapeute et psychomotricien (ESA)', 'Adapter le domicile, maintenir les gestes du quotidien ; une quinzaine de séances à domicile sur prescription'],
       ['Masseur-kinésithérapeute', 'Entretenir la marche et l\'équilibre, prévenir les chutes'],
       ['Approches psychosociales', 'Musicothérapie, ateliers de réminiscence : humeur, comportement, lien social'],
       ['Enseignant en APA', 'Capacités physiques, autonomie et plaisir de bouger (partie III)']],
      [3300, 5770], 'D\'après HAS (2018)'),
    etudes: () => table(8, 'Principales études sur l\'activité physique chez les personnes atteintes', ['Étude', 'Population', 'Programme', 'Résultat principal'],
      [['Rolland et al. (2007)', 'Résidents d\'EHPAD atteints de la maladie d\'Alzheimer', '12 mois : marche, force, équilibre, souplesse', 'Déclin de l\'autonomie ralenti'],
       ['Forbes et al. (2015) / revue Cochrane', 'Personnes atteintes de démence', 'Programmes d\'exercice variés', 'Activités de la vie quotidienne améliorées ; effet cognitif non démontré'],
       ['Groot et al. (2016) / méta-analyse', 'Personnes atteintes de démence', 'Exercice d\'endurance et/ou renforcement', 'Effet positif sur la cognition, surtout si programme combiné'],
       ['Hoffmann et al. (2016)', 'Maladie d\'Alzheimer au stade léger', '16 semaines d\'exercice d\'endurance modéré à intense', 'Moins de symptômes neuropsychiatriques'],
       ['Lamb et al. (2018)', 'Démence légère à modérée', '4 mois d\'endurance et de force, modéré à intense', 'Condition physique améliorée, pas d\'effet sur le déclin cognitif']],
      [2100, 2300, 2400, 2270], 'Synthèse personnelle des études citées'),
    pratiques: () => table(9, 'Comparaison des trois pratiques étudiées', ['Pratique', 'Capacités sollicitées', 'Atouts pour la maladie', 'Adaptations à prévoir'],
      [['Tango', 'Marche, équilibre, transferts de poids, changements de direction', 'Guidage par un partenaire, musique, pas de chorégraphie à retenir', 'Partenaire formé, rythme lent, sol non glissant, pauses'],
       ['Danse', 'Endurance, coordination, mémoire de séquences', 'Mémoire musicale préservée, plaisir, lien social', 'Pas simples et répétés, possibilité de danse assise'],
       ['Arts martiaux / (tai-chi, karaté adapté)', 'Équilibre, force des jambes, concentration, mémoire de séquences', 'Mouvements lents et contrôlés, réduction des chutes', 'Pas de contact ni de chute, enchaînements courts, appui sur une chaise']],
      [1900, 2400, 2400, 2370], 'Réalisation personnelle'),
    adaptation: () => table(10, 'Adapter l\'APA selon le stade de la maladie', ['Stade', 'Objectifs', 'Activités', 'Modalités'],
      [['Léger', 'Installer une habitude d\'activité, entretenir la condition physique', 'Marche, renforcement, tango, danse, tai-chi en groupe', 'Séances de 45 à 60 min, consignes simples'],
       ['Modéré', 'Marche, équilibre, prévention des chutes', 'Parcours de marche, transferts, danse simple, enchaînements courts', 'Séances plus courtes, routine stable, démonstration'],
       ['Sévère', 'Préserver la mobilité, le plaisir, la relation', 'Mobilisations, travail assis, transferts, verticalisation{g}, danse assise', 'Individuel, courtes séquences, présence rassurante']],
      [1300, 2600, 2770, 2400], 'Réalisation personnelle', { firstColFill: ['F0B47E', 'C8691C', '8A4512'], firstColWhite: true }),
    seance: () => table(11, 'Exemple de séance d\'APA (stade léger à modéré, environ 45 minutes, en groupe)', ['Temps', 'Contenu', 'Objectif'],
      [['10 min', 'Accueil, rappel du prénom de chacun, échauffement en musique (marche sur place, mobilisations articulaires)', 'Repères, préparation à l\'effort'],
       ['10 min', 'Renforcement : levers de chaise, montées sur la pointe des pieds, élastiques', 'Force des membres inférieurs'],
       ['15 min', 'Pas de tango ou enchaînement de tai-chi en musique : marche avant et arrière, transferts de poids, arrêts', 'Équilibre, coordination, mémoire procédurale'],
       ['5 min', 'Jeu en double tâche : marcher en nommant des couleurs', 'Attention, marche en double tâche'],
       ['5 min', 'Retour au calme, étirements, échange sur le ressenti', 'Récupération, lien social']],
      [1100, 5270, 2700], 'Réalisation personnelle'),
    glossaire: () => table('A1', 'Glossaire', ['Terme', 'Définition'],
      [['Acétylcholine', 'Messager chimique (neurotransmetteur) qui permet aux neurones de communiquer ; il joue un rôle important dans la mémoire et l\'attention.'],
       ['Affection de longue durée (ALD)', 'Maladie grave ou chronique nécessitant un traitement prolongé ; les soins liés sont pris en charge à 100 % par l\'Assurance Maladie.'],
       ['Anosognosie', 'Absence de conscience de ses propres troubles : la personne ne se rend pas compte de ses difficultés.'],
       ['Apathie', 'Diminution de la motivation, de l\'initiative et de l\'intérêt pour les activités.'],
       ['APOE (apolipoprotéine E)', 'Gène qui existe sous plusieurs formes ; la forme ε4 augmente le risque de développer la maladie d\'Alzheimer.'],
       ['APP (protéine précurseur de l\'amyloïde)', 'Protéine de la membrane des neurones ; sa découpe produit les fragments bêta-amyloïdes.'],
       ['BDNF', 'Protéine produite notamment pendant l\'exercice, qui favorise la survie des neurones et la création de nouvelles connexions.'],
       ['Bilan neuropsychologique', 'Série de tests, réalisés par un neuropsychologue, qui évaluent précisément la mémoire, le langage, l\'attention et les fonctions exécutives.'],
       ['Biomarqueur', 'Mesure biologique (dans le sang, le liquide cérébrospinal ou par imagerie) qui signale la présence d\'une maladie.'],
       ['Cohorte', 'Groupe de personnes suivies pendant plusieurs années pour étudier l\'apparition d\'une maladie.'],
       ['Cortex', 'Couche externe du cerveau, siège des fonctions les plus élaborées : langage, raisonnement, perception.'],
       ['Déconditionnement', 'Perte des capacités physiques (force, endurance, équilibre) causée par l\'inactivité.'],
       ['Double tâche', 'Réalisation de deux tâches en même temps, par exemple marcher en parlant.'],
       ['Échelle de Borg', 'Échelle sur laquelle la personne note l\'intensité de l\'effort qu\'elle ressent.'],
       ['Fonctions cognitives', 'Capacités mentales qui permettent de percevoir, mémoriser, raisonner, communiquer et agir.'],
       ['Fonctions exécutives', 'Capacités qui permettent de planifier, d\'organiser, de s\'adapter et de contrôler ses actions.'],
       ['Hippocampe', 'Structure du lobe temporal indispensable à la formation des nouveaux souvenirs.'],
       ['Hyperphosphorylation', 'Ajout excessif de groupements phosphate sur une protéine, qui modifie son fonctionnement.'],
       ['Liquide cérébrospinal', 'Liquide qui entoure le cerveau et la moelle épinière ; il est prélevé par ponction lombaire.'],
       ['Mémoire épisodique', 'Mémoire des événements vécus, situés dans le temps et dans l\'espace.'],
       ['Mémoire procédurale', 'Mémoire des gestes et savoir-faire automatisés : marcher, danser, faire du vélo.'],
       ['Méta-analyse', 'Étude qui regroupe les résultats de plusieurs études sur une même question pour en tirer une conclusion plus solide.'],
       ['Microtubules', 'Petits tubes qui forment le « squelette » du neurone et servent au transport à l\'intérieur de la cellule.'],
       ['MMSE', 'Test de 30 points qui évalue rapidement le fonctionnement cognitif global.'],
       ['Neurodégénérative (maladie)', 'Maladie qui entraîne la destruction progressive des neurones.'],
       ['Neurone', 'Cellule nerveuse qui reçoit et transmet les informations dans le système nerveux.'],
       ['Sarcopénie', 'Perte de masse et de force musculaires liée à l\'âge, accentuée par l\'inactivité.'],
       ['Syndrome aphaso-apraxo-agnosique', 'Association de troubles du langage (aphasie), des gestes (apraxie) et de la reconnaissance (agnosie).'],
       ['Trouble neurocognitif majeur', 'Terme qui remplace « démence » : déclin cognitif assez important pour retentir sur l\'autonomie.'],
       ['Verticalisation', 'Fait d\'aider une personne à passer en position debout et à s\'y maintenir.']],
      [2900, 6170], ''),
    abrev: () => table('A2', 'Liste des abréviations', ['Sigle', 'Signification'],
      [['ALD', 'Affection de longue durée'], ['APA', 'Activité physique adaptée'], ['APP', 'Protéine précurseur de l\'amyloïde'],
       ['BDNF', 'Facteur neurotrophique dérivé du cerveau (Brain-Derived Neurotrophic Factor)'], ['CMRR', 'Centre mémoire de ressources et de recherche'],
       ['EHPAD', 'Établissement d\'hébergement pour personnes âgées dépendantes'], ['ESA', 'Équipe spécialisée Alzheimer'], ['HAS', 'Haute Autorité de Santé'],
       ['IADL', 'Instrumental Activities of Daily Living (activités instrumentales de la vie quotidienne)'], ['IRM', 'Imagerie par résonance magnétique'],
       ['MMSE', 'Mini-Mental State Examination'], ['OMS', 'Organisation mondiale de la Santé'], ['PASA', 'Pôle d\'activités et de soins adaptés'],
       ['SPCD', 'Symptômes psychologiques et comportementaux des démences'], ['SPPB', 'Short Physical Performance Battery'],
       ['TEP', 'Tomographie par émission de positons'], ['TUG', 'Timed Up and Go'], ['UHR', 'Unité d\'hébergement renforcée']],
      [1600, 7470], ''),
    evaltests: () => table('A3', 'Fiche d\'évaluation des capacités physiques', ['Test', 'Ce qu\'il mesure', 'Protocole', 'Repère indicatif'],
      [['Vitesse de marche (4 m)', 'Capacité de marche', 'Marcher 4 m à vitesse habituelle, chronométré', 'Une vitesse < 0,8 m/s signale une fragilité'],
       ['Timed Up and Go / (Podsiadlo et Richardson, 1991)', 'Mobilité, risque de chute', 'Se lever d\'une chaise, marcher 3 m, faire demi-tour, revenir s\'asseoir', 'Un temps élevé (> 13 s environ) signale un risque de chute'],
       ['Appui unipodal / (Vellas et al., 1997)', 'Équilibre statique', 'Tenir sur une jambe, yeux ouverts', '< 5 s : risque de chute accru'],
       ['SPPB / (Guralnik et al., 1994)', 'Performance physique globale', 'Équilibre, vitesse de marche et 5 levers de chaise ; score sur 12', 'Plus le score est bas, plus la limitation est importante'],
       ['Test de marche de 6 minutes', 'Endurance', 'Distance parcourue en 6 minutes', 'À comparer avant et après le programme']],
      [2300, 1900, 2770, 2100], 'Repères indicatifs, à interpréter avec l\'équipe soignante. Consignes à simplifier et à démontrer.'),
  },
  stats: {
    chiffres: [['57 M', 'personnes vivant avec une démence dans le monde', 'OMS, 2025'], ['60 à 70 %', 'des démences dues à la maladie d\'Alzheimer', 'OMS, 2025'],
      ['850 000', 'personnes atteintes en France', 'Assurance Maladie, 2025'], ['45 %', 'des démences théoriquement évitables ou retardables', 'Livingston et al., 2024']],
    oms: [['150 à 300 min', 'd\'activité d\'endurance modérée par semaine', ''], ['2 jours', 'de renforcement musculaire par semaine', ''], ['3 jours', 'd\'exercices d\'équilibre par semaine', '']],
  },
  cards: {
    moteur: [['La marche', ['Vitesse diminuée, pas raccourci', 'Marche irrégulière', 'Nettement aggravée en **double tâche**{g}']],
      ['L\'équilibre et la coordination', ['Contrôle postural dégradé', 'Demi-tours et transferts difficiles (se lever d\'une chaise)', 'Enchaînements de gestes perturbés']],
      ['La force et la condition physique', ['Fonte musculaire (**sarcopénie**{g}) accélérée', 'Baisse de l\'endurance', 'Perte de poids fréquente']],
      ['Le risque de chute', ['Chutes plus fréquentes que chez les personnes âgées sans troubles', 'Fractures, hospitalisations', '**Peur de tomber** et repli sur soi']]],
    psycho: [['Troubles du comportement (SPCD)', ['**Apathie**{g} : perte de motivation, très fréquente', 'Dépression, anxiété, irritabilité', 'Agitation, déambulation, troubles du sommeil']],
      ['Isolement social', ['Gêne liée aux troubles du langage', 'Réduction des sorties et des relations', 'Moins de stimulations, ce qui aggrave les troubles']],
      ['Perte d\'autonomie', ['D\'abord les activités complexes : budget, courses, médicaments', 'Puis les activités de base : toilette, habillage, repas', 'Évaluée par les échelles IADL (Lawton) et ADL (Katz)']],
      ['Les aidants', ['Souvent un conjoint ou un enfant', 'Charge physique et psychologique lourde', 'Risque d\'**épuisement** : l\'aidant doit aussi être accompagné']]],
    accompagnement: [['Soutien aux aidants', ['Formations et groupes de parole', 'Plateformes d\'accompagnement et de répit', 'Accueil de jour, hébergement temporaire']],
      ['Aides à domicile', ['Auxiliaires de vie, portage de repas', 'Financées en partie par l\'allocation personnalisée d\'autonomie']],
      ['Hébergement adapté', ['EHPAD', 'Pôles d\'activités et de soins adaptés (PASA)', 'Unités d\'hébergement renforcées (UHR)']],
      ['Protection juridique', ['Sauvegarde de justice, curatelle, tutelle', 'Quand la personne ne peut plus gérer seule ses affaires']]],
    mecanismes: [['Cœur et vaisseaux', ['Meilleur débit sanguin cérébral', 'Action sur l\'hypertension, le diabète et l\'obésité']],
      ['Neurones', ['Production de **BDNF**{g}, une protéine qui favorise la survie et la plasticité des neurones']],
      ['Hippocampe', ['Un an de marche a augmenté son volume d\'environ 2 % chez des personnes âgées sans démence (Erickson et al., 2011)']],
      ['Humeur et lien social', ['Moins d\'anxiété et de symptômes dépressifs', 'Rupture de l\'isolement grâce à la pratique en groupe']]],
    conseils: [['Communiquer', ['Une seule consigne à la fois, courte', 'Toujours accompagnée d\'une **démonstration**', 'Appeler la personne par son prénom']],
      ['Motiver', ['Utiliser la musique et des repères visuels', 'Valoriser la réussite, éviter l\'échec', 'Proposer des activités qui ont du sens']],
      ['Sécuriser', ['Sol dégagé, chaises stables', 'Contrôler l\'intensité (échelle de Borg{g}, test de la parole)', 'Surveiller la fatigue et l\'hydratation']],
      ['Impliquer', ['Garder une routine : même lieu, même horaire', 'Associer l\'aidant', 'Prolonger la pratique à domicile']]],
  },
  steps: {
    diagnostic: [['Entretien et examen clinique', 'Histoire des troubles, antécédents, traitements en cours, témoignage d\'un proche.'],
      ['Bilan neuropsychologique{g}', 'Réalisé par un neuropsychologue, il précise les fonctions atteintes et celles qui sont préservées.'],
      ['Bilan biologique', 'Recherche de causes curables de troubles cognitifs : troubles thyroïdiens, carence en vitamine B12, troubles métaboliques.'],
      ['Imagerie cérébrale (IRM)', 'Elle montre souvent une atrophie de l\'hippocampe et permet d\'écarter une autre cause (tumeur, accident vasculaire).'],
      ['Biomarqueurs{g}, en cas de doute', 'Dosage dans le liquide cérébrospinal{g} (amyloïde diminuée, Tau augmentée) ou imagerie TEP ; des tests sanguins sont en développement.']],
  },
};

// ---------- corps
const md = fs.readFileSync('contenu.md', 'utf8').split('\n');
const body = [], toc = [];
let first = true;
for (const raw of md) {
  const l = raw.trimEnd(); if (!l) continue;
  if (l.startsWith('# ')) {
    const t = l.slice(2);
    cur = t.startsWith('Partie III') ? PART[3] : t.startsWith('Partie II') ? PART[2] : t.startsWith('Partie I') ? PART[1] : PART[0];
    if (!first) body.push(new Paragraph({ children: [new PageBreak()] }));
    first = false; body.push(banner(t)); toc.push([1, t, cur[0]]);
  } else if (l.startsWith('## ')) { body.push(h2(l.slice(3))); toc.push([2, l.slice(3)]); }
  else if (l.startsWith('### ')) { body.push(h3(l.slice(4))); toc.push([3, l.slice(4)]); }
  else if (l.startsWith('- ')) body.push(new Paragraph({ numbering: { reference: 'puces', level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { ...LINE, after: 40 }, children: runs(l.slice(2)) }));
  else if (l.startsWith('> ')) {
    const [type, text] = l.slice(2).split('|');
    const map = { retenir: ['À retenir', [cur[0], cur[1]]], apa: ['Lien avec l\'activité physique adaptée', GREEN], attention: ['Point de vigilance', ORANGE] };
    body.push(...box(map[type][0], text, map[type][1]));
  }
  else if (l.startsWith('!def:')) { const [t, d] = l.slice(5).split('|'); body.push(...box('Définition – ' + t, d, GREY)); }
  else if (l.startsWith('!problematique:')) body.push(...box('Problématique', l.slice(15), [NAVY, 'EDF1F7'], { full: true, center: true, bold: true, color: NAVY, size: 25 }));
  else if (l.startsWith('!ouverture:')) body.push(...box('Ouverture', l.slice(11), [NAVY, 'EDF1F7']));
  else if (l.startsWith('!transition:')) body.push(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { ...LINE, before: 200, after: 120 },
    border: { top: line(cur[2], 6) }, children: [new TextRun({ text: 'Transition → ', bold: true, color: cur[0] }), ...runs(l.slice(12), { italics: true, color: '404040' })] }));
  else if (l === '!pagebreak') body.push(new Paragraph({ children: [new PageBreak()] }));
  else if (l.startsWith('!table:')) body.push(...D.tables[l.slice(7)]());
  else if (l.startsWith('!stats:')) body.push(...stats(D.stats[l.slice(7)]));
  else if (l.startsWith('!cards:')) body.push(...cards(D.cards[l.slice(7)]));
  else if (l.startsWith('!steps:')) body.push(...steps(D.steps[l.slice(7)]));
  else if (l.startsWith('!fig:')) { const [f, c] = l.slice(5).split('|'); body.push(...fig(f, c, f === 'fig3.png' ? 460 : 520)); }
  else body.push(P(l));
}

// ---------- annexes
cur = PART[0];
const ANNEX = body.length;
body.push(new Paragraph({ children: [new PageBreak()] }), banner('Annexes')); toc.push([1, 'Annexes', NAVY]);
body.push(h2('Annexe 1 – Glossaire')); toc.push([2, 'Annexe 1 – Glossaire']);
body.push(P('Les termes suivis d\'un astérisque (*) dans le texte sont définis ici, par ordre alphabétique.', { tight: true, after: 80 }));
body.push(...D.tables.glossaire());
body.push(h2('Annexe 2 – Liste des abréviations')); toc.push([2, 'Annexe 2 – Liste des abréviations']);
body.push(...D.tables.abrev());
body.push(h2('Annexe 3 – Fiche d\'évaluation des capacités physiques')); toc.push([2, 'Annexe 3 – Fiche d\'évaluation des capacités physiques']);
body.push(...D.tables.evaltests());
body.push(new Paragraph({ spacing: { before: 160 }, keepNext: true, border: { top: { style: BorderStyle.SINGLE, size: 6, color: 'BFBFBF', space: 6 } }, children: [new TextRun({ text: 'Note sur la réalisation du dossier', bold: true, size: 20, color: NAVY })] }));
body.push(new Paragraph({ spacing: { after: 0, line: 276 }, children: [new TextRun({ text: typo("La mise en page de ce dossier (page de garde, couleurs, tableaux, figures, sommaire et mise en forme de la bibliographie) a été réalisée avec l'aide de Claude, un assistant d'intelligence artificielle développé par Anthropic. Claude nous a aussi aidés à structurer le plan, à reformuler certains passages et à proposer des références, que nous avons ensuite relues et vérifiées."), size: 20, italics: true, color: '595959' })] }));

// ---------- bibliographie (placée en début de dossier)
const bb = banner('Bibliographie', true); const biblio = [bb];
biblio.push(P('Références rédigées selon le guide de rédaction bibliographique fourni en cours (d\'après Doc\'INSA) : auteurs en majuscules, trois auteurs au maximum suivis de « et al. », support [en ligne] et date de consultation pour les documents électroniques. Classement par type de source, puis par ordre alphabétique.', { tight: true, after: 160, run: { size: 21, italics: true, color: '595959' } }));
for (const x of fs.readFileSync('biblio.txt', 'utf8').split('\n').filter(Boolean)) {
  if (x.startsWith('## ')) { biblio.push(h3(x.slice(3))); continue; }
  biblio.push(new Paragraph({ children: runs(x, { size: 20 }), spacing: { line: 252, lineRule: LineRuleType.AUTO, after: 70 }, indent: { left: 567, hanging: 567 } }));
}
toc.unshift([1, 'Bibliographie', NAVY]);

// ---------- page de garde
const cover = [
  new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W - 2600, 2600], rows: [new TableRow({ children: [
    new TableCell({ width: { size: W - 2600, type: WidthType.DXA }, borders: noBorders, verticalAlign: VerticalAlign.CENTER, children: [
  new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: 'UNIVERSITÉ DE CAEN NORMANDIE', bold: true, size: 22, color: NAVY, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: 'UFR STAPS – Licence 2, parcours Activité Physique Adaptée et Santé', size: 20, color: '595959' })] }),
  new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: 'UE Identification des publics spécifiques', size: 20, color: '595959' })] }),
    ] }),
    new TableCell({ width: { size: 2600, type: WidthType.DXA }, borders: noBorders, verticalAlign: VerticalAlign.CENTER, children: [
      new Paragraph({ alignment: AlignmentType.RIGHT, children: [new ImageRun({ type: 'png', data: fs.readFileSync('logo_unicaen.png'), transformation: { width: 150, height: Math.round(150 * 508 / 956) } })] }) ] }),
  ] })] }),
  new Paragraph({ spacing: { after: 400 }, children: [] }),
  new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({
    width: { size: W, type: WidthType.DXA }, shading: { fill: NAVY, type: ShadingType.CLEAR, color: 'auto' }, borders: noBorders,
    margins: { top: 500, bottom: 500, left: 400, right: 400 },
    children: [
      new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: 'DOSSIER – PUBLICS SPÉCIFIQUES', size: 20, bold: true, color: 'C7D8F0', characterSpacing: 60 })] }),
      new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: typo('La maladie d\'Alzheimer'), size: 60, bold: true, color: 'FFFFFF' })] }),
      new Paragraph({ border: { top: line('C8691C', 18) }, spacing: { before: 0, after: 0 }, children: [] }),
      new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: typo('Caractéristiques, prise en charge et effets de l\'activité physique adaptée'), size: 28, italics: true, color: 'FFFFFF' })] }),
    ] })] })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1100, after: 1300 },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync('cover.png'), transformation: { width: 560, height: 280 } })] }),
  new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [4535, 4535], rows: [new TableRow({ children: [
    new TableCell({ width: { size: 4535, type: WidthType.DXA }, borders: { ...noBorders, left: line('C8691C', 24) }, margins: { left: 200 },
      children: [cellP('Réalisé par', { size: 19, color: '7F7F7F' }), cellP('**ARBOUZ Yacoub**', { size: 22, before: 40 }), cellP('**BELLEE Sacha**', { size: 22, before: 20 })] }),
    new TableCell({ width: { size: 4535, type: WidthType.DXA }, borders: { ...noBorders, left: line('C8691C', 24) }, margins: { left: 200 },
      children: [cellP('Enseignant', { size: 19, color: '7F7F7F' }), cellP('**G. Quarck**', { size: 22, before: 40 }), cellP('Année universitaire 2026-2027', { size: 22, before: 20 })] }),
  ] })] }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---------- sommaire
cur = PART[0];
const somm = [banner('Sommaire')];
let prevPg = null;
for (const [lvl, t, col] of toc) {
  const pgReal = PAGES[t] ?? '00';
  const same = pgReal === prevPg; prevPg = pgReal;
  const pg = same ? '' : pgReal;
  const size = lvl === 1 ? 24 : lvl === 2 ? 21 : 19;
  const ind = 900 + (same ? 450 : 0);
  const c = lvl === 1 ? col : (lvl === 3 ? '595959' : '262626');
  somm.push(new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: 600 }, { type: TabStopType.LEFT, position: ind }],
    indent: { left: ind, hanging: ind },
    spacing: { after: lvl === 1 ? 40 : 4, before: lvl === 1 ? 140 : 0 },
    children: [new TextRun({ text: '\t' + pg, bold: true, size, color: lvl === 1 ? col : '7F7F7F' }),
      new TextRun({ text: '\t' + typo(t), bold: lvl === 1, size, color: c })] }));
}
somm.push(...box('Lecture', 'Les termes suivis d\'un astérisque (*) sont expliqués dans le glossaire (annexe 1).', [NAVY, 'EDF1F7'], { size: 21 }).slice(0, 2));
fs.writeFileSync('toc.json', JSON.stringify(toc.map(t => t[1])));

const doc = new Document({
  creator: 'Binôme L2 APAS', title: 'La maladie d\'Alzheimer',
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 34, bold: true }, paragraph: { spacing: { before: 0, after: 300 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 320, after: 160 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: '404040' }, paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'puces', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u25A0', alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 567, hanging: 283 } }, run: { color: '7F7F7F', size: 16 } } }] },
    { reference: 'cartes', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 284, hanging: 200 } } } }] },
  ] },
  sections: (() => {
    const hdr = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: line('D9D9D9', 4) },
      children: [new TextRun({ text: typo('La maladie d\'Alzheimer – Dossier L2 APAS'), size: 17, color: '8C8C8C' })] })] });
    const ftr = () => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 20, bold: true, color: NAVY })] })] });
    const margin = { top: 1300, bottom: 1300, left: 1418, right: 1418 };
    const emptyH = new Header({ children: [new Paragraph({ children: [] })] }), emptyF = new Footer({ children: [new Paragraph({ children: [] })] });
    return [
      { properties: { titlePage: true, page: { margin, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } },
        headers: { default: hdr, first: emptyH }, footers: { default: ftr(), first: emptyF }, children: [...cover, ...somm, ...biblio] },
      { properties: { page: { margin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
        headers: { default: hdr }, footers: { default: ftr() }, children: body.slice(0, ANNEX) },
      { properties: { page: { margin, pageNumbers: { formatType: NumberFormat.DECIMAL } } },
        headers: { default: hdr }, footers: { default: ftr() }, children: body.slice(ANNEX + 1) },
    ];
  })(),
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync('Dossier_Alzheimer_L2APAS.docx', b); console.log('ok', toc.length); });
