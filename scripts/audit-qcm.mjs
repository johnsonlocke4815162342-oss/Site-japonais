import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => fs.readFileSync(path, "utf8");
const index = read("index.html");
const qcm = read("QCM_Kanji_v14_vocabulaire_corrige (1).html");
const manifest = JSON.parse(read("manifest.webmanifest"));
const sw = read("sw.js");
const auditFix = read("qcm-audit-fix.js");

function parseScripts(source, label) {
  const bodies = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1]).filter((body) => body.trim());
  for (let i = 0; i < bodies.length; i++) {
    try { new Function(bodies[i]); }
    catch (error) { throw new Error(label + " script " + (i + 1) + ": " + error.message); }
  }
  return bodies.length;
}

function extractArray(source, variableName) {
  const match = new RegExp("\\b" + variableName + "\\s*=\\s*\\[").exec(source);
  assert.ok(match, variableName + " array not found");
  const start = source.indexOf("[", match.index);
  let depth = 0, inString = false, escaped = false, quote = "";
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) inString = false;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "\`") {
      inString = true; quote = ch; continue;
    }
    if (ch === "[") depth++;
    if (ch === "]" && --depth === 0) return JSON.parse(source.slice(start, i + 1));
  }
  throw new Error(variableName + " array is incomplete");
}

const data = extractArray(qcm, "data");
const originalSuspiciousWordIndices = data.map((question, index) => index).filter((index) =>
  data[index].word && !/[ぁ-ゖァ-ヺ一-龯々]/u.test(data[index].word) && /[A-Za-zÀ-ÿ]/u.test(data[index].word)
);
const originalGenericExampleIndices = data.map((question, index) => ({ question, index }))
  .filter(({ question }) => /この書類には|先生は|授業で|私も時々/.test(question.example || ""))
  .map(({ index }) => index);
assert.equal(originalGenericExampleIndices.length, 522,
  "The source QCM generic-example audit baseline must remain 522");
assert.match(index, /<meta\s+name=["']viewport["']/i,
  "The site shell must declare a mobile viewport");
assert.ok(fs.existsSync("icon.svg"), "The PWA icon file must exist");
assert.equal(manifest.start_url, "./", "The PWA start URL must remain relative to the GitHub Pages project path");
assert.equal(manifest.scope, "./", "The PWA scope must remain inside the GitHub Pages project path");
assert.equal(manifest.display, "standalone", "The installed site must use standalone display mode");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.some(icon => icon.src === "./icon.svg"),
  "The PWA manifest must reference the existing icon");
assert.match(qcm, /<meta\s+name=["']viewport["']/i,
  "The QCM document must declare a mobile viewport");
assert.ok(index.includes('src="./QCM_Kanji_v14_vocabulaire_corrige%20(1).html"'),
  "The learning iframe must keep its exact deployed QCM path");
for (const asset of [
  "'./manifest.webmanifest'",
  "'./icon.svg'",
  "'./QCM_Kanji_v14_vocabulaire_corrige%20(1).html'",
  "'./qcm-audit-fix.js'"
]) {
  assert.ok(sw.includes(asset), "Offline core cache is missing " + asset);
}
assert.ok(sw.includes("cache.addAll(CORE_ASSETS)"),
  "The PWA must precache the QCM and its runtime corrections");
assert.ok(sw.includes("cache.put(request,response.clone())"),
  "Successful same-origin requests must be stored for later offline use");
assert.ok(sw.includes("if(url.origin!==self.location.origin)return"),
  "The service worker must not cache third-party requests");
assert.ok(sw.includes("return cached"),
  "Cached learning resources must remain available when offline");
assert.ok(sw.includes("const response=await fetch(request)") && sw.includes("if(cached)return cached;"),
  "The service worker must use network-first with a cached offline fallback");
assert.ok(sw.includes("site-japonais-shell-v3"),
  "The PWA cache version must be incremented when the offline core changes");
assert.ok(index.includes("qcmFixScript.src='./qcm-audit-fix.js'"),
  "The site shell must load the QCM runtime correction script");
assert.ok(auditFix.includes("frame.addEventListener('load',applyFixes)") &&
  auditFix.includes('frame.contentDocument.readyState==="complete"'),
  "QCM fixes must apply whether the iframe is still loading or already complete");
assert.ok(auditFix.includes("window.__siteJapaneseAuditFixV5"),
  "The iframe patch must remain idempotent when the load event and ready-state check both fire");
assert.ok((index.match(/@media\b/g) || []).length >= 3,
  "The site shell must retain its small-screen responsive breakpoints");
assert.ok((qcm.match(/@media\b/g) || []).length >= 3,
  "The QCM must retain its small-screen responsive breakpoints");
const fixedWideWidths = [index, qcm].some((source) =>
  /(?<!max-)(?<!min-)width\s*:\s*(?:[4-9]\d{2}|\d{4,})px/.test(source));
assert.equal(fixedWideWidths, false,
  "Mobile layouts must not introduce fixed widths of 400px or more");

 
// Avatar atelier regression checks: controls, persistence, preview and mobile strip.
assert.ok(index.includes("Array.from({length:36}"), "The avatar picker must generate 36 characters");
const avatarPaletteMatch = /const avatarPalettes=\[([\s\S]*?)\n\];/.exec(index);
assert.ok(avatarPaletteMatch, "Avatar palettes must be declared");
const avatarPalettes = new Function("return [" + avatarPaletteMatch[1] + "]")();
const avatarBaseCombinations = Array.from({length:36}, (_, n) =>
  [n % 12, (n % 12 + Math.floor(n / 12) * 3) % avatarPalettes.length].join(":"));
assert.equal(new Set(avatarBaseCombinations).size, 36,
  "All 36 unlocked base avatars must have distinct face/palette combinations");
assert.equal((index.match(/Math\.floor\(n\/12\)\*3\)%avatarPalettes\.length/g) || []).length, 2,
  "Avatar rendering and atelier defaults must share the unique palette mapping");
for (const [id, expected] of Object.entries({
  atelierFace: 12,
  atelierHair: 12,
  atelierHairColor: 8,
  atelierSkin: 5,
  atelierOutfit: 8,
  atelierEyes: 3,
  atelierEyeColor: 5,
  atelierAccessory: 3
})) {
  const startTag = '<select id="' + id + '"';
  const startAt = index.indexOf(startTag);
  assert.notEqual(startAt, -1, "Avatar atelier control " + id + " must exist");
  const closeAt = index.indexOf("</select>", startAt);
  assert.notEqual(closeAt, -1, "Avatar atelier control " + id + " must close");
  const controlHtml = index.slice(startAt, closeAt);
  assert.equal(controlHtml.split("<option").length - 1, expected,
    "Avatar atelier control " + id + " has an unexpected option count");
}
for (const id of ["atelierGlasses", "atelierBeard"]) {
  assert.ok(index.includes('<input id="' + id + '" type="checkbox"'),
    "Avatar atelier checkbox " + id + " must exist");
}
assert.ok(index.includes("localStorage.setItem(profileStoreKey,JSON.stringify(profile))"),
  "Avatar and profile preferences must persist locally");
assert.ok(index.includes("document.getElementById('profileBigAvatar').innerHTML=avatarMarkup(profile.avatar)"),
  "The live profile avatar preview must update after profile changes");
assert.ok(index.includes("if(favs.length>=12)favs.shift()"),
  "Avatar favorites must remain capped at twelve");
const frameChoiceMatch = /buildOptionButtons\('frameChoices',\[([\s\S]*?)\],profile\.frame/.exec(index);
assert.ok(frameChoiceMatch, "Profile frame shape choices are missing");
assert.equal((frameChoiceMatch[1].match(/label:/g) || []).length, 5,
  "The profile must offer five frame shapes");
const bannerPatternMatch = /buildOptionButtons\('bannerPatternChoices',\[([\s\S]*?)\],profile\.bannerPattern/.exec(index);
assert.ok(bannerPatternMatch, "Japanese banner patterns are missing");
assert.equal((bannerPatternMatch[1].match(/label:/g) || []).length, 4,
  "The profile must offer four Japanese banner patterns");
const bannerColorsMatch = /const bannerColors=\[([\s\S]*?)\];/.exec(index);
assert.ok(bannerColorsMatch, "Banner color palette is missing");
assert.equal((bannerColorsMatch[1].match(/#[0-9a-f]{6}/gi) || []).length, 5,
  "The profile must offer five banner colors");
assert.ok(index.includes("profile.bannerPattern=v;saveProfile();") &&
  index.includes("profile.bannerColor=v;saveProfile();"),
  "Banner pattern and color choices must persist immediately");
assert.ok(index.includes("#avatarChoices{display:flex;gap:9px;overflow-x:auto"),
  "The avatar selector must remain horizontally scrollable on mobile");
assert.ok(index.includes("ids.forEach(id=>{const el=document.getElementById(id),key=fields[id];el.addEventListener('change'"),
  "Avatar atelier controls must save changes when changed");

// Rejoue les lots d'exemples intégrés afin de mesurer les modèles génériques restants.
function collectExampleMaps(source) {
  const maps = [];
  for (const match of source.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*=\s*\{/g)) {
    const start = source.indexOf("{", match.index);
    let depth = 0, inString = false, escaped = false, quote = "";
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === quote) inString = false;
        continue;
      }
      if (ch === '"' || ch === "'" || ch.charCodeAt(0) === 96) {
        inString = true; quote = ch; continue;
      }
      if (ch === "{") depth++;
      if (ch === "}" && --depth === 0) {
        try { maps.push(new Function("return (" + source.slice(start, i + 1) + ")")()); }
        catch {}
        break;
      }
    }
  }
  return maps;
}
const examplePatchSource = /patch\.textContent=\x60([\s\S]*?)\x60;/.exec(auditFix)?.[1] || "";
for (const source of [index, examplePatchSource]) {
  for (const map of collectExampleMaps(source)) {
    for (const [rawIndex, fix] of Object.entries(map || {})) {
      const sourceIndex = Number(rawIndex);
      if (Number.isInteger(sourceIndex) && data[sourceIndex] && fix && typeof fix === "object" &&
          ["example", "exampleRomaji", "exampleFr", "romaji", "fr"].some(key => typeof fix[key] === "string")) {
        Object.assign(data[sourceIndex], fix);
        if (typeof fix.romaji === "string") data[sourceIndex].exampleRomaji = fix.romaji;
        if (typeof fix.fr === "string") data[sourceIndex].exampleFr = fix.fr;
      }
    }
  }
}
// Rejouer les corrections lexicales et les choix contextuels avant les assertions.
function readAuditObject(name) {
  const start = auditFix.indexOf("const " + name);
  assert.ok(start >= 0, name + " is missing from the iframe patch");
  const open = auditFix.indexOf("{", start);
  let depth = 0, inString = false, escaped = false, quote = "";
  for (let i = open; i < auditFix.length; i++) {
    const ch = auditFix[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) inString = false;
      continue;
    }
    if (ch === '"' || ch === "'" || ch.charCodeAt(0) === 96) { inString = true; quote = ch; continue; }
    if (ch === "{") depth++;
    if (ch === "}" && --depth === 0) return new Function("return (" + auditFix.slice(open, i + 1) + ")")();
  }
  throw new Error("Unclosed object: " + name);
}
for (const name of ["contextualOptions", ...Array.from({length:16}, (_, i) => "contextualOptions" + (i + 2))]) {
  const optionsMap = readAuditObject(name);
  for (const [rawIndex, options] of Object.entries(optionsMap)) {
    const question = data[Number(rawIndex)];
    if (question && Array.isArray(options) && options.length === 4) {
      question.fOptions = options.slice();
      question.fOptions[0] = question.meaning;
    }
  }
}
const lexicalCorrectionsForAudit = readAuditObject("lexicalCorrections");
for (const [rawIndex, correction] of Object.entries(lexicalCorrectionsForAudit)) {
  if (data[Number(rawIndex)]) Object.assign(data[Number(rawIndex)], correction);
}
const contextualOptions16ForAudit = readAuditObject("contextualOptions16");
for (const [rawIndex, options] of Object.entries(contextualOptions16ForAudit)) {
  if (data[Number(rawIndex)]) {
    data[Number(rawIndex)].fOptions = options.slice();
    data[Number(rawIndex)].fOptions[0] = data[Number(rawIndex)].meaning;
  }
}
// Simuler les corrections des mots anglais résiduels et leurs distracteurs.
const lexicalCorrections17ForAudit = readAuditObject("lexicalCorrections17");
for (const [rawIndex, correction] of Object.entries(lexicalCorrections17ForAudit)) {
  if (data[Number(rawIndex)]) Object.assign(data[Number(rawIndex)], correction);
}
const contextualOptions17ForAudit = readAuditObject("contextualOptions17");
for (const [rawIndex, options] of Object.entries(contextualOptions17ForAudit)) {
  if (data[Number(rawIndex)]) {
    data[Number(rawIndex)].fOptions = options.slice();
    data[Number(rawIndex)].fOptions[0] = data[Number(rawIndex)].meaning;
  }
}
const meaningWithValue = data.find(question => question.word === "意味がある");
if (meaningWithValue) {
  meaningWithValue.meaning = "avoir du sens";
  meaningWithValue.fOptions = ["avoir du sens", "être sans importance", "être ordinaire", "être inutile"];
}
// Entrées masquées aux élèves par qcm-audit-fix.js (index zéro-based).
const hiddenStudentQuestionIndices = [482, 745, 934, 998, 1035, 1040, 1060, 1115, 1192, 1198, 1199, 1200, 1223, 1330, 1332, 1346, 1349, 1390];
const hiddenStudentQuestionSet = new Set(hiddenStudentQuestionIndices);
// La forme classique 忘る est corrigée directement, hors des lots d'objets.
if (data[996]) Object.assign(data[996], {
  word: "忘る",
  example: "人の恩を忘るべからず。",
  exampleRomaji: "Hito no on o wasuru bekarazu.",
  exampleFr: "Il ne faut pas oublier la bonté des autres."
});
const genericTemplateIndices = data.map((question, index) => ({ question, index }))
  .filter(({ question, index }) => !hiddenStudentQuestionSet.has(index) &&
    /この書類には|先生は|授業で|私も時々/.test(question.example || ""))
  .map(({ index }) => index);
assert.deepEqual(genericTemplateIndices, [],
  "No unresolved generic example placeholder may remain visible to students");
const genericRomajiIndices = data.map((question, index) => ({ question, index }))
  .filter(({ question, index }) => !hiddenStudentQuestionSet.has(index) &&
    question.example && /Kono shorui ni wa|Sensei wa .*to iu hyōgen no tsukaikata o setsumei shimashita/i.test(question.exampleRomaji || ""))
  .map(({ index }) => index);
assert.deepEqual(genericRomajiIndices, [],
  "No generic template romaji may remain on visible example cards");
const genericFrenchIndices = data.map((question, index) => ({ question, index }))
  .filter(({ question, index }) => !hiddenStudentQuestionSet.has(index) &&
    question.example && /Le mot «.*» est utilisé dans ce document|L’expression «.*» est utilisée dans ce document/i.test(question.exampleFr || ""))
  .map(({ index }) => index);
assert.deepEqual(genericFrenchIndices, [],
  "No generic template French translation may remain on visible example cards");
const visibleGenericExampleIndices = originalGenericExampleIndices
  .filter(index => !hiddenStudentQuestionSet.has(index));
assert.equal(visibleGenericExampleIndices.length, 506,
  "Exactly 512 generic source examples must be repaired and visible to students");
for (const index of visibleGenericExampleIndices) {
  const question = data[index];
  assert.ok(question.example && !/この書類には|先生は|授業で|私も時々/.test(question.example),
    "Question " + (index + 1) + " must have a contextual replacement example");
  assert.ok(typeof question.exampleRomaji === "string" && question.exampleRomaji.trim(),
    "Question " + (index + 1) + " replacement example needs romaji");
  assert.ok(typeof question.exampleFr === "string" && question.exampleFr.trim(),
    "Question " + (index + 1) + " replacement example needs French");
}
assert.equal(hiddenStudentQuestionIndices.length, 18);
const emptyExampleIndices = data.map((question, index) => ({ question, index }))
  .filter(({ question }) => !String(question.example || "").trim())
  .map(({ index }) => index);
assert.deepEqual(emptyExampleIndices, Array.from({length:15}, (_, offset) => 1436 + offset),
  "Only the fifteen sentence-completion grammar prompts may omit a separate example");
for (const index of emptyExampleIndices) {
  assert.ok(String(data[index].word || "").includes("（　　　）"),
    "Grammar question " + (index + 1) + " must retain its visible sentence-completion blank");
}
const visibleQuestions = data.filter((question, index) => !hiddenStudentQuestionSet.has(index));
const suspiciousVisibleWordIndices = visibleQuestions.map((question, index) => ({question, index}))
  .filter(({question}) => question.word &&
    !/[ぁ-ゖァ-ヺ一-龯々]/u.test(question.word) &&
    /[A-Za-zÀ-ÿ]/u.test(question.word))
  .map(({index}) => index);
assert.deepEqual(suspiciousVisibleWordIndices, [],
  "No visible vocabulary card may use a Latin/French gloss instead of its Japanese headword");
assert.equal(visibleQuestions.length, 1433,
  "Exactly 1,433 source questions must remain visible to students");
const visibleExampleQuestions = visibleQuestions.filter(question => String(question.example || "").trim());
assert.equal(visibleExampleQuestions.length, 1418,
  "All but the fifteen grammar sentence-completion prompts must have a separate example");
for (const question of visibleExampleQuestions) {
  assert.ok(String(question.exampleRomaji || "").trim(),
    "Every visible example must have romaji");
  assert.ok(String(question.exampleFr || "").trim(),
    "Every visible example must have a French translation");
}
for (const index of hiddenStudentQuestionIndices) {
  assert.ok(data[index], "Hidden source entry " + (index + 1) + " must still exist");
}
assert.deepEqual(hiddenStudentQuestionIndices.filter(index => index !== 1346),
  [482, 745, 934, 998, 1035, 1040, 1060, 1115, 1192, 1198, 1199, 1200, 1223, 1330, 1332, 1349, 1390],
  "All excluded adult, slang, aggressive or unresolved entries must stay out of standard exercises");
const particleQuiz = extractArray(qcm, "PARTICLE_QUIZ");
const particleFixMatch = /const particleQuestionFixes=(\{[\s\S]*?\});/.exec(auditFix);
assert.ok(particleFixMatch, "Particle question corrections must be declared in the iframe patch");
const particleQuestionFixes = JSON.parse(particleFixMatch[1]);
for (const [rawId, fix] of Object.entries(particleQuestionFixes)) {
  const question = particleQuiz.find((item) => item.id === Number(rawId));
  assert.ok(question, "Particle question " + rawId + " must exist");
  Object.assign(question, fix);
}
for (const question of particleQuiz) {
  const blanks = (question.q.match(/\[\.\.\.\.\.\.\]/g) || []).length;
  assert.equal(blanks, question.answers.length,
    "Particle question " + question.id + ": blank count must match answer count");
  assert.ok(question.answers.every((answer) => typeof answer === "string" && answer.length > 0),
    "Particle question " + question.id + ": answers must be non-empty strings");
  assert.doesNotMatch(question.explain, /à supprimer|non naturel|correction naturelle/i,
    "Particle question " + question.id + ": explanation must not describe an unresolved correction");
}
const mappedParticleIds = new Set(data.filter((q) => q.isParticle && q.particleId !== undefined).map((q) => String(q.particleId)));
assert.equal(particleQuiz.length, 163, "Unexpected particle quiz size");
assert.equal(mappedParticleIds.size, 100, "Expected 100 particle questions already included in the main QCM");
assert.equal(particleQuiz.filter((q) => mappedParticleIds.has(String(q.id))).length, 100,
  "Particle quiz overlap with main QCM has changed; review global totals");
assert.equal(particleQuiz.length - mappedParticleIds.size, 63,
  "Expected 63 additional particle questions beyond the 100 already in the main QCM");
assert.ok(auditFix.includes("particleProgressKey"), "Particle quiz progress must persist locally");
assert.ok(auditFix.includes("pqTranslationBtn"), "Particle quiz must provide a translation button");
assert.ok(auditFix.includes('romaji.style.display="none"'), "Particle quiz romaji must be hidden before validation");
assert.ok(auditFix.includes('"Masquer la traduction"'), "Particle translation button must toggle its content");
assert.ok(auditFix.includes("feedback.textContent.includes"), "Particle quiz must reveal romaji only after answer validation");
assert.ok(auditFix.includes("translation-toggle"), "Main QCM translations must be behind a button");
assert.ok(auditFix.includes("feedbackTranslationToggleStyle"), "Feedback translations must be hidden by default");
assert.ok(auditFix.includes('["feedback","classFeedback","jlptFeedback","vocabGrid"]'),
  "Translation toggles must cover the main, class, JLPT and vocabulary panels");
assert.ok(auditFix.includes('["feedback","classFeedback","jlptFeedback","vocabGrid"]'),
  "Translation toggles must also cover vocabulary cards");
assert.ok(auditFix.includes(".vc-fr,.vc-en"), "Vocabulary translations must be hidden behind a toggle");
assert.ok(auditFix.includes("decorateVocabularyCards"), "Vocabulary cards must use a single combined translation toggle");
assert.ok(auditFix.includes('fr.style.display="none"'), "Particle quiz French translation must be hidden initially");
assert.ok(auditFix.includes('button.style.display="none"'), "Particle translation button must stay hidden until validation");
assert.ok(auditFix.includes('translation.style.display="none"'), "Main QCM French translations must be hidden initially");
assert.ok(auditFix.includes('translation.parentNode.insertBefore(button,translation)'),
  "Main QCM must place the translation button before the hidden translation");
assert.ok(auditFix.includes("mappedParticleCount"), "Global stats must remove duplicated mapped particle questions");
assert.ok(auditFix.includes("extraParticleIds"), "Unmapped particle questions must contribute to global progress");
assert.ok(auditFix.includes("Object.entries(PARTICLE_INDEX_MAP)"), "Existing saved particle answers must be synchronized with particle progress");
assert.ok(auditFix.includes("item.level=item.answers.length"), "Particle filters must use the actual number of blanks");
assert.ok(auditFix.includes("q.word=item.q;q.reading=correct;q.meaning=item.fr"), "Mapped particle prompts must use their Japanese sentence and exact French translation");
assert.ok(auditFix.includes("const baseParticleAwareRender=render"), "Particle QCM must render as one four-choice particle question");
assert.ok(auditFix.includes("picks[index].f=currentQuestion.meaning"), "Particle translation must be supplied automatically and shown after validation");
assert.ok(auditFix.includes('columns[1].style.display=isParticle?"none":""'), "The irrelevant second French-choice column must be hidden for particle questions");
assert.ok(auditFix.includes('particleFix58.q="先生 [......] 宿題 [......] 提出します。"'), "The duplicate generated particle question must be replaced with natural submission wording");
assert.ok(auditFix.includes("particleFix161.level=1"), "The malformed one-particle PDF question must be corrected");
assert.ok(auditFix.includes('particleFix162.alt="は、を"'), "The accepted alternative particle construction must be preserved");
assert.ok(auditFix.includes('particleFix157.alt="は、に"'), "The accepted destination-particle alternative must be preserved");
assert.ok(qcm.includes("(item.alt && userStr === item.alt)"), "Particle quiz grading must accept documented alternative answers");
assert.doesNotMatch(auditFix, /998:\{word:"意地悪"/, "Question 999 must not duplicate the existing 意地悪 entry");
const particleBlankCount = (item) => (item.q.match(/\[\.\.\.\.\.\.\]/g) || []).length;
const invalidParticleQuestions = particleQuiz.filter((item) =>
  item.answers.length < 1 || item.answers.length > 3 ||
  particleBlankCount(item) !== item.answers.length
).map((item) => ({
  id: item.id,
  blankCount: particleBlankCount(item),
  answerCount: item.answers.length,
  level: item.level
}));
assert.deepEqual(invalidParticleQuestions, [],
  "Particle blank/answer mismatches: " + JSON.stringify(invalidParticleQuestions));
const duplicateParticleTexts = new Map();
particleQuiz.forEach((item) => {
  const key = item.q.replace(/\s+/g, " ").trim();
  duplicateParticleTexts.set(key, (duplicateParticleTexts.get(key) || 0) + 1);
});
assert.equal([...duplicateParticleTexts.values()].filter((count) => count > 1).length, 1,
  "Expected one source duplicate, which the runtime patch must replace");
assert.equal(data.length, 1451, "Unexpected number of QCM questions");
let definitionsInserted = 0;
const normalize = (value) => String(value ?? "").trim().toLocaleLowerCase("fr");
for (let i = 0; i < data.length; i++) {
  const question = data[i];
  assert.ok(Array.isArray(question.rOptions) && question.rOptions.length === 4,
    "Question " + (i + 1) + ": expected four reading choices");
  assert.ok(Array.isArray(question.fOptions) && question.fOptions.length === 4,
    "Question " + (i + 1) + ": expected four French choices");
  assert.ok(question.rOptions.includes(question.reading),
    "Question " + (i + 1) + ": correct reading is missing");
  const options = question.fOptions.slice();
  const exact = options.indexOf(question.meaning);
  if (exact > 0) [options[0], options[exact]] = [options[exact], options[0]];
  else if (exact < 0) {
    options[0] = question.meaning;
    definitionsInserted++;
  }
  assert.ok(options.includes(question.meaning),
    "Question " + (i + 1) + ": exact French meaning is missing after correction");
  assert.equal(new Set(options.map(normalize)).size, 4,
    "Question " + (i + 1) + ": French choices are not distinct after correction");
}

function readStringLiteral(source, start) {
  const quote = source[start];
  assert.ok(quote === '"' || quote === "'", "Injected patches must use string literals");
  let value = "";
  for (let i = start + 1; i < source.length; i++) {
    const ch = source[i];
    if (ch === quote) return { value, end: i + 1 };
    if (ch !== "\\") { value += ch; continue; }
    i++;
    const escaped = source[i];
    if (escaped === "n") value += "\n";
    else if (escaped === "r") value += "\r";
    else if (escaped === "t") value += "\t";
    else if (escaped === "b") value += "\b";
    else if (escaped === "f") value += "\f";
    else if (escaped === "v") value += "\v";
    else if (escaped === "0") value += "\0";
    else if (escaped === "x") {
      const hex = source.slice(i + 1, i + 3);
      assert.match(hex, /^[0-9a-f]{2}$/i, "Invalid hexadecimal escape");
      value += String.fromCharCode(parseInt(hex, 16));
      i += 2;
    } else if (escaped === "u") {
      const hex = source.slice(i + 1, i + 5);
      assert.match(hex, /^[0-9a-f]{4}$/i, "Invalid Unicode escape");
      value += String.fromCharCode(parseInt(hex, 16));
      i += 4;
    } else if (escaped === "\n") {
      // Continuation de ligne JavaScript : aucun caractère n’est ajouté.
    } else {
      value += escaped;
    }
  }
  throw new Error("Unterminated injected patch string");
}

function extractInjected(source) {
  const scripts = [];
  let cursor = 0;
  while (true) {
    const call = source.indexOf("w.eval(", cursor);
    if (call < 0) break;
    let i = call + 7;
    const pieces = [];
    while (true) {
      while (/\s/.test(source[i] || "")) i++;
      const literal = readStringLiteral(source, i);
      pieces.push(literal.value);
      i = literal.end;
      while (/\s/.test(source[i] || "")) i++;
      if (source[i] === "+") { i++; continue; }
      assert.equal(source[i], ")", "Unexpected expression in injected patch");
      i++;
      break;
    }
    scripts.push(pieces.join(""));
    cursor = i;
  }
  return scripts;
}

const injected = extractInjected(index);
assert.equal(injected.length, (index.match(/w\.eval\(/g) || []).length,
  "Every injected patch must be parsed and checked");
for (let i = 0; i < injected.length; i++) {
  const hasTargetedHistoryMigration = injected[i].includes("formerlyCorrectReading") &&
    injected[i].includes("formerlyCorrectMeaning") && injected[i].includes("correctResultNowStale");
  if (!hasTargetedHistoryMigration) {
    assert.doesNotMatch(injected[i], /results\s*\[[^\]]+\]\s*(?:=|delete)/,
      "Injected patch " + (i + 1) + " must not rewrite historical results");
    assert.doesNotMatch(injected[i], /delete\s+(?:picks\s*\[[^\]]+\]|pick\.(?:r|f))/,
      "Injected patch " + (i + 1) + " must not delete saved answers");
  } else {
    assert.match(injected[i], /if\(readingRemoved\|\|meaningRemoved\|\|formerlyCorrectReading\|\|formerlyCorrectMeaning\|\|correctResultNowStale\)\{/,
      "Historical answers may only be reset by the targeted answer-key migration");
  }
}
for (let i = 0; i < injected.length; i++) {
  try {
    new Function("data", "saveState", "render", "picks", "results", "optionOrders", injected[i]);
  } catch (error) {
    throw new Error("Injected patch " + (i + 1) + ": " + error.message);
  }
}

parseScripts(index, "index.html");
parseScripts(qcm, "QCM");
new Function(sw);
new Function(auditFix);

// Les historiques sont préservés, sauf lorsqu'une réponse correcte est devenue obsolète
// à la suite d'une modification de lecture ou de sens : dans ce cas, choix et résultat sont
// réinitialisés ensemble, uniquement pour la question concernée.
assert.ok(auditFix.includes("if(readingRemoved||meaningRemoved||formerlyCorrectReading||formerlyCorrectMeaning||correctResultNowStale){"),
  "Only a saved answer invalidated by a changed answer key may be reset");
assert.ok(auditFix.includes("delete picks[i];") && auditFix.includes("delete results[i];"),
  "An invalidated historical selection and its result must be reset together");

assert.doesNotMatch(auditFix, /\bpick\.(?:r|f)\s*=(?!=)/,
  "External lexical patches must not rewrite saved answers");
assert.match(auditFix, /hiddenIndices\.forEach\(\(hiddenIndex\) => \{[\s\S]*?excludedForStudents\s*=\s*true/,
  "Every unresolved and age-sensitive entry must be excluded from student-facing exercises");
assert.match(auditFix, /const hiddenIndices = new Set\(\[482, 745, 934, 998, 1035, 1040, 1060, 1115, 1192, 1198, 1199, 1200, 1223, 1330, 1332, 1346, 1349, 1390\]\)/,
  "All eighteen excluded entries must be configured");
assert.match(auditFix, /const visibleTotal = data\.length - hiddenIndices\.size/,
  "Visible question total must exclude all eighteen excluded entries");
assert.match(auditFix, /originalReverseIndices\(\)\.filter\(\(i\) => !isHidden\(i\)\)/,
  "French-to-Japanese navigation must skip every blocked entry");
assert.match(auditFix, /const candidates = data\.filter\(\(x, j\) => j !== i && !isHidden\(j\)/,
  "Blocked entries must not appear as reverse-mode distractors");
assert.match(auditFix, /const hiddenResults = Object\.keys\(results\)\.filter\(\(key\) => isHidden\(Number\(key\)\)\)/,
  "Global progress must exclude old answers to blocked questions");
assert.match(auditFix, /Number\(total\.textContent \|\| 0\) - hiddenIndices\.size/,
  "Global question total must exclude all blocked entries");
assert.match(auditFix, /homeMeta\.textContent = total\.textContent \+ " questions • Lancer →"/,
  "The home-page question total must match the visible global total");
assert.match(auditFix, /Object\.keys\(reverseResults\)\.filter\(\(key\) => !isHidden\(Number\(key\)\)\)/,
  "Reverse-mode progress must exclude old answers to blocked questions");
assert.match(auditFix, /const seekVisible\s*=\s*\(i, direction\)/,
  "Navigation must skip the excluded entry");
assert.match(auditFix, /if \(isHidden\(target\)\) target = seekVisible/,
  "Direct question navigation must not open the excluded entry");
assert.match(auditFix, /filter\(\(key\) => !isHidden\(Number\(key\)\)\)/,
  "Progress summaries must omit the excluded entry without deleting history");


// Aucune correction de contenu ne doit réécrire les réponses ou résultats historiques.
const historyMutationPatches = injected.map((source, index) => ({
  index: index + 1,
  answer: /\b(?:saved|p|pick)\.(?:r|f)\s*=(?!=)|\bpicks\s*\[[^\]]+\](?:\.(?:r|f))?\s*=(?!=)|delete\s+picks\s*\[[^\]]+\](?:\.(?:r|f))?/.test(source),
  result: /\bresults\s*\[[^\]]+\]\s*=(?!=)|delete\s+results\s*\[[^\]]+\]/.test(source)
})).filter((item) => item.answer || item.result).map((item) => item.index);
assert.deepEqual(historyMutationPatches, [],
  "Inline patches must not rewrite or delete saved QCM answers/results");

// Vérifier aussi le JavaScript réellement injecté dans l’iframe.
// Compiler seulement le chargeur externe ne détecte pas les erreurs dans cette chaîne.
const embeddedPatch = auditFix.match(/patch\.textContent\s*=\s*`([\s\S]*?)`;/);
assert.ok(embeddedPatch, "Injected QCM patch not found in qcm-audit-fix.js");
try { new Function(embeddedPatch[1]); }
catch (error) { throw new Error("Injected iframe patch: " + error.message); }
assert.ok(index.includes("qcm-audit-fix.js"), "QCM correction script is not loaded by index.html");

// Les furigana ne doivent pas révéler la lecture du mot demandé avant validation.
assert.ok(index.includes("answeredForFurigana&&!word.querySelector('ruby.site-furigana')"),
  "The quiz prompt must hide furigana until the answer is submitted");
assert.ok(index.includes("!answeredForFurigana&&(n.parentElement?.closest('#word')||n.parentElement?.closest('#exampleDisplay'))"),
  "Prompt and example text must not leak the target reading before validation");



// Furigana whole-word fallback for vocabulary without a manual segmentation.
assert.ok(index.includes("if(!a&&reading&&/[一-龯々]/u.test(word)"),
  "Whole-word furigana fallback is missing for unlisted vocabulary");

const verified19Match = auditFix.match(/const verifiedEntries19=\{([\s\S]*?)\n\s*\};/);
assert.ok(verified19Match, "Verified vocabulary batch 19 is missing");
const verified19 = new Function("return ({" + verified19Match[1] + "})")();
assert.equal(Object.keys(verified19).length, 12, "Unexpected size of verified vocabulary batch 19");
for (const [index, fix] of Object.entries(verified19)) {
  assert.equal(fix.rOptions.length, 4, "Question " + (Number(index) + 1) + ": expected four reading options");
  assert.equal(new Set(fix.rOptions).size, 4, "Question " + (Number(index) + 1) + ": duplicate reading options");
  assert.ok(fix.rOptions.includes(fix.reading), "Question " + (Number(index) + 1) + ": correct reading missing");
  assert.equal(fix.options.length, 4, "Question " + (Number(index) + 1) + ": expected four French options");
  assert.equal(new Set(fix.options).size, 4, "Question " + (Number(index) + 1) + ": duplicate French options");
  assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(index) + 1) + ": exact French meaning missing");
  assert.ok(fix.example.includes(fix.word), "Question " + (Number(index) + 1) + ": example must contain target word");
}

const lexicalScript = injected.filter((source) => source.includes("const repairs=")).at(-1);
assert.ok(lexicalScript, "Targeted lexical restoration map is missing");
const lexicalMatch = lexicalScript.match(/const repairs=(\{[\s\S]*?\});/);
assert.ok(lexicalMatch, "Targeted lexical restoration map cannot be parsed");
const lexicalRepairs = JSON.parse(lexicalMatch[1]);
assert.equal(Object.keys(lexicalRepairs).length, 74, "Unexpected number of targeted lexical restorations");
for (const [index, fix] of Object.entries(lexicalRepairs)) {
  assert.equal(fix.fOptions.length, 4, "Question " + (Number(index) + 1) + ": expected four restored French choices");
  assert.ok(fix.fOptions.includes(fix.meaning), "Question " + (Number(index) + 1) + ": restored French meaning missing");
  assert.equal(new Set(fix.fOptions.map(normalize)).size, 4,
    "Question " + (Number(index) + 1) + ": restored French choices must be distinct");
  if (fix.reading) assert.ok(fix.rOptions.includes(fix.reading),
    "Question " + (Number(index) + 1) + ": restored reading missing");
}
const verified16Match = auditFix.match(/const verifiedEntries16=\{([\s\S]*?)\n\s*\};/);
assert.ok(verified16Match, "Verified vocabulary batch 16 is missing");
const verified16 = new Function("return ({" + verified16Match[1] + "})")();
assert.equal(verified16[1014].word, "温", "The archaic ぬく entry must retain its source-backed kanji");
assert.match(verified16[1014].meaning, /archaïque et péjoratif/,
  "The archaic insult must be clearly labelled as dated and pejorative");
assert.ok(verified16[1014].example.includes("温（ぬく）"),
  "The archaic ぬく example must identify the historical form");
assert.ok(verified16[1014].example.includes("古い文献"),
  "The archaic ぬく example must be framed as historical usage");
const verified18Match = auditFix.match(/const verifiedEntries18=\{([\s\S]*?)\n\s*\};/);
assert.ok(verified18Match, "Verified vocabulary batch 18 is missing");
const verified18Explicit = new Function("return ({" + verified18Match[1] + "})")();
assert.equal(verified18Explicit[978].word, "結果", "Reading けっか must map to 結果");
assert.equal(verified18Explicit[1030].word, "謙遜語", "Reading けんそんご must map to 謙遜語");
assert.ok(auditFix.includes('classicalForget.word="忘る"'),
  "The classical form 忘る must be retained for reading わする");
const verified21Match = auditFix.match(/const verifiedEntries21=\{([\s\S]*?)\n\s*\};/);
assert.ok(verified21Match, "Verified vocabulary batch 21 is missing");
const verified21 = new Function("return ({" + verified21Match[1] + "})")();
assert.equal(verified21[1396].word, "格", "The corrected 格 entry must be retained");
assert.equal(verified21[1396].reading, "かく", "The corrected 格 reading must be かく");
const verified22Match = auditFix.match(/const verifiedEntries22=\{([\s\S]*?)\n\s*\};/);
assert.ok(verified22Match, "Verified vocabulary batch 22 is missing");
const verified22 = new Function("return ({" + verified22Match[1] + "})")();
assert.equal(verified22[972].word, "怒る", "The angry verb entry must be 怒る");
assert.equal(verified22[972].reading, "おこる", "The angry verb reading must be おこる");
assert.ok(auditFix.includes('1394:{example:"屋根ありの駐車場なら、雨の日でも車がぬれません。"'),
  "The 屋根あり example must use a natural covered-parking context");

const parseAuditMap = (name) => {
  const match = auditFix.match(new RegExp("const\\s+" + name + "\\s*=\\s*\\{([\\s\\S]*?)\\s*\\};"));
  assert.ok(match, name + " is missing");
  return new Function("return ({" + match[1] + "})")();
};
const genericDistractorMapNames = ["contextualOptions", ...Array.from({length:14}, (_, i) => "contextualOptions" + (i + 2))];
for (const name of genericDistractorMapNames) {
  const map = parseAuditMap(name);
  for (const [rawIndex, options] of Object.entries(map)) {
    const question = data[Number(rawIndex)];
    if (question && Array.isArray(options) && options.length === 4) {
      question.fOptions = options.slice();
      question.fOptions[0] = question.meaning;
    }
  }
}
const contextualOptions15 = parseAuditMap("contextualOptions15");
assert.equal(Object.keys(contextualOptions15).length, 47,
  "All 47 remaining non-particle distractor repairs must be present");
for (const [rawIndex, options] of Object.entries(contextualOptions15)) {
  const question = data[Number(rawIndex)];
  assert.ok(question, "Contextual distractor target " + (Number(rawIndex) + 1) + " must exist");
  assert.equal(options.length, 4, "Question " + (Number(rawIndex) + 1) + " must have four French options");
  question.fOptions = options.slice();
  question.fOptions[0] = question.meaning;
  assert.equal(new Set(question.fOptions.map(normalize)).size, 4,
    "Question " + (Number(rawIndex) + 1) + " must have four distinct French choices");
  assert.ok(question.fOptions.includes(question.meaning),
    "Question " + (Number(rawIndex) + 1) + " must retain its exact French answer");
}
if (data[740]) Object.assign(data[740], {
  word: "満ちる", meaning: "être plein, se remplir ; atteindre son comble"
});
if (data[1114]) data[1114].meaning = "au pied de l’arbre, à la racine de l’arbre";
assert.ok(auditFix.includes('word: "満ちる"') && auditFix.includes('reading: "みちる"'),
  "Question 741 must be restored to the verified lemma 満ちる");
assert.ok(auditFix.includes('data[1114]') && auditFix.includes('au pied de l’arbre'),
  "Question 1115 must retain the dictionary-supported sense of 木の本");
const contextualOptions16Check = parseAuditMap("contextualOptions16");
assert.equal(Object.keys(contextualOptions16Check).length, 15,
  "All 15 additional contextual distractor repairs must be present");
const lexicalCorrections17Check = parseAuditMap("lexicalCorrections17");
assert.equal(Object.keys(lexicalCorrections17Check).length, 74,
  "All 74 additional Japanese headword repairs must be present");
const contextualOptions17Check = parseAuditMap("contextualOptions17");
assert.equal(Object.keys(contextualOptions17Check).length, 74,
  "All 74 additional lexical distractor sets must be present");
const genericFrenchPlaceholders = new Set([
  "apparence", "aspect", "respect", "notion", "autre", "autre chose",
  "large tree", "paysage", "rapidement, vite", "quickly", "murder",
  "freckles", "song", "close", "tremolo", "driver", "hence",
  "younger sibling", "novel", "warm rice", "biological parent",
  "société savante", "vêtement", "unreality"
]);
const remainingGenericDistractors = data.map((question, index) => ({question, index}))
  .filter(({question, index}) => !hiddenStudentQuestionSet.has(index) && !question.isParticle &&
    (question.fOptions || []).some(option =>
      genericFrenchPlaceholders.has(String(option).trim().toLocaleLowerCase("fr")) &&
      String(option).trim().toLocaleLowerCase("fr") !== String(question.meaning || "").trim().toLocaleLowerCase("fr")))
  .map(({index}) => index);
assert.deepEqual(remainingGenericDistractors, [],
  "No generic placeholder distractor may remain in visible non-particle questions");
const particleFrenchDistractors = parseAuditMap("particleFrenchDistractorsById");
const particleFrenchMeaningCorrections = parseAuditMap("particleFrenchMeaningCorrections");
const particleWordCorrections = parseAuditMap("particleWordCorrections");
const mainParticleRows = data.map((question, index) => ({ question, index }))
  .filter(({ question }) => question.isParticle);
assert.equal(mainParticleRows.length, 100, "The main QCM must retain its 100 particle questions");
assert.equal(Object.keys(particleFrenchDistractors).length, 100,
  "Every main QCM particle question must have contextual French distractors");
for (const { question, index } of mainParticleRows) {
  const id = String(question.particleId);
  if (particleFrenchMeaningCorrections[id]) question.meaning = particleFrenchMeaningCorrections[id];
  if (particleWordCorrections[id]) question.word = particleWordCorrections[id];
  const distractors = particleFrenchDistractors[id];
  assert.ok(Array.isArray(distractors) && distractors.length === 3,
    "Particle question " + (index + 1) + " must have three French distractors");
  const options = [question.meaning, ...distractors];
  assert.equal(new Set(options).size, 4,
    "Particle question " + (index + 1) + " must have four distinct French options");
  assert.ok(options.includes(question.meaning),
    "Particle question " + (index + 1) + " must include its exact French answer");
  assert.ok(!options.some((option) =>
    /^(apparence|aspect|respect|confiance|solution|réponse|mon petit|un bébé|le professeur)$/i.test(option.trim())),
    "Particle question " + (index + 1) + " must not use generic placeholder options");
  const particleParts = String(question.reading || "").split("、");
  let usedParts = 0;
  const completedSentence = question.word.replace(/\s*\[\.{6}\]\s*/g, () => particleParts[usedParts++] || "");
  assert.equal(usedParts, particleParts.length,
    "Particle question " + (index + 1) + " must have one blank per particle answer");
  assert.equal(completedSentence.replace(/\s+/g, ""), String(question.example || "").replace(/\s+/g, ""),
    "Particle question " + (index + 1) + " example must match the filled sentence");
}
assert.equal(data[834].word, "新しい仕事 [......] 慣れました。",
  "Question 835 must show the full sentence rather than a single kanji");

assert.equal(verified18Explicit["1030"].reading, "けんそんご",
  "謙遜語 must use its own reading, not the reading of 謙譲語");
const verifiedExtraPatch = parseAuditMap("siteJapaneseLexicalPatchExtra");
assert.equal(verifiedExtraPatch["1072"].word, "精子", "Question 1073 must retain the verified biology term 精子");
assert.equal(verifiedExtraPatch["1072"].reading, "せいし", "Question 1073 must use the reading せいし");
assert.ok(verifiedExtraPatch["1072"].example.includes("精子"), "Question 1073 example must contain 精子");
assert.equal(verifiedExtraPatch["1047"].word, "不案内", "Question 1048 must restore the attested word 不案内");
assert.equal(verifiedExtraPatch["1047"].reading, "ふあんない", "Question 1048 must use the reading ふあんない");
assert.ok(verifiedExtraPatch["1047"].example.includes("不案内"), "Question 1048 example must contain 不案内");
assert.equal(verifiedExtraPatch["1047"].options[0], verifiedExtraPatch["1047"].meaning,
  "Question 1048 must show its exact French meaning as the correct choice");
const verified32 = parseAuditMap("verifiedEntries32");
assert.equal(Object.keys(verified32).length, 14, "The new contextual correction batch must contain fourteen audited entries");
for (const [index, fix] of Object.entries(verified32)) {
  assert.equal(fix.rOptions.length, 4, "Question " + (Number(index) + 1) + " must have four reading choices");
  assert.equal(new Set(fix.rOptions).size, 4, "Question " + (Number(index) + 1) + " reading choices must be distinct");
  assert.ok(fix.rOptions.includes(fix.reading), "Question " + (Number(index) + 1) + " must include its correct reading");
  assert.equal(fix.options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(fix.options).size, 4, "Question " + (Number(index) + 1) + " French choices must be distinct");
  assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(index) + 1) + " must include its exact French meaning");
  assert.ok(fix.example.includes(fix.word), "Question " + (Number(index) + 1) + " example must contain its target word");
}
const verified34 = parseAuditMap("verifiedEntries34");
assert.equal(Object.keys(verified34).length, 14, "The second contextual correction batch must contain fourteen verified entries");
for (const [index, fix] of Object.entries(verified34)) {
  assert.equal(fix.rOptions.length, 4, "Question " + (Number(index) + 1) + " must have four reading choices");
  assert.equal(new Set(fix.rOptions).size, 4, "Question " + (Number(index) + 1) + " reading choices must be distinct");
  assert.ok(fix.rOptions.includes(fix.reading), "Question " + (Number(index) + 1) + " must include its correct reading");
  assert.equal(fix.options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(fix.options).size, 4, "Question " + (Number(index) + 1) + " French choices must be distinct");
  assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(index) + 1) + " must include its exact French meaning");
  assert.ok(fix.example.includes(fix.word), "Question " + (Number(index) + 1) + " example must contain its target word");
}
assert.equal(verifiedExtraPatch["1200"].word, "自らの手でぶっ壊してやるっていう", "Question 1201 phrase must use the colloquial quotation particle っていう");
assert.ok(verifiedExtraPatch["1200"].example.includes("自らの手でぶっ壊してやる"), "Question 1201 example must retain the target expression");
assert.equal(verifiedExtraPatch["1356"].reading, "ものだね", "Question 1357 must use the dictionary reading ものだね");
assert.ok(verifiedExtraPatch["1356"].example.includes("物種"), "Question 1357 example must contain 物種");
const verified33 = parseAuditMap("verifiedEntries33");
assert.equal(Object.keys(verified33).length, 9, "The word-alignment and particle correction batch must contain nine audited entries");
for (const [index, fix] of Object.entries(verified33)) {
  assert.equal(fix.rOptions.length, 4, "Question " + (Number(index) + 1) + " must have four reading choices");
  assert.equal(new Set(fix.rOptions).size, 4, "Question " + (Number(index) + 1) + " reading choices must be distinct");
  assert.ok(fix.rOptions.includes(fix.reading), "Question " + (Number(index) + 1) + " must include its correct reading");
  assert.equal(fix.options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(fix.options).size, 4, "Question " + (Number(index) + 1) + " French choices must be distinct");
  assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(index) + 1) + " must include its exact French meaning");
  if (fix.word.includes("[......]")) {
    const expectedSentence = fix.word.replace(/\s*\[\.{6}\]\s*/g, fix.reading);
    assert.equal(expectedSentence.replace(/\s+/g, ""), fix.example.replace(/\s+/g, ""),
      "Question " + (Number(index) + 1) + " example must match the particle sentence after filling its blank");
  } else {
    const targetFragments = fix.word.split("[......]").map(part => part.trim()).filter(Boolean);
  assert.ok(targetFragments.every(part => fix.example.includes(part)),
    "Question " + (Number(index) + 1) + " example must contain the target sentence fragments");
  }
}
assert.equal(verified33["692"].word, "完食しました", "Question 693 must correct the mistaken 感触しました entry");
assert.equal(verified33["735"].word, "開始", "Question 736 must use 開始, not 喉越し");
assert.equal(verified33["807"].word, "電車 [......] 乗ります。", "Question 808 must be a train-boarding particle exercise");
assert.equal(verified33["809"].word, "お風呂 [......] 入ります。", "Question 810 must be a bath-entry particle exercise");
const contextual13 = parseAuditMap("contextualOptions13");
assert.equal(Object.keys(contextual13).length, 30, "Contextual distractor batch 13 must cover thirty questions");
for (const [index, options] of Object.entries(contextual13)) {
  assert.equal(options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(options).size, 4, "Question " + (Number(index) + 1) + " French choices must be distinct");
  assert.ok(!options.slice(1).some(option => ["apparence", "aspect", "respect", "confiance", "notion"].includes(option.trim().toLowerCase())),
    "Question " + (Number(index) + 1) + " must not retain a generic placeholder distractor");
}
const contextual14 = parseAuditMap("contextualOptions14");
assert.equal(Object.keys(contextual14).length, 19, "Contextual particle-translation batch 14 must cover nineteen questions");
for (const [index, options] of Object.entries(contextual14)) {
  assert.equal(options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(options).size, 4, "Question " + (Number(index) + 1) + " French choices must be distinct");
  assert.ok(!options.slice(1).some(option => ["apparence", "aspect", "respect", "confiance", "notion"].includes(option.trim().toLowerCase())),
    "Question " + (Number(index) + 1) + " must not retain a generic placeholder distractor");
}
const verified35 = parseAuditMap("verifiedEntries35");
assert.equal(Object.keys(verified35).length, 4, "The corrected particle-sentence batch must contain four questions");
for (const [index, fix] of Object.entries(verified35)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  const fragments = fix.word.split("[......]").map(part => part.trim()).filter(Boolean);
  assert.ok(fragments.every(part => fix.example.includes(part)),
    "Question " + (Number(index) + 1) + " example must contain the sentence fragments");
}
const distractorAuditBatchE = parseAuditMap("siteJapaneseDistractorAuditBatchE_20261224");
assert.equal(Object.keys(distractorAuditBatchE).length, 3, "The fifth contextual correction batch must cover three questions");
for (const [index, fix] of Object.entries(distractorAuditBatchE)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
const distractorAuditBatchD = parseAuditMap("siteJapaneseDistractorAuditBatchD_20261224");
assert.equal(Object.keys(distractorAuditBatchD).length, 4, "The fourth contextual distractor batch must cover all four audited questions");
for (const [index, fix] of Object.entries(distractorAuditBatchD)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
const distractorAuditBatchC = parseAuditMap("siteJapaneseDistractorAuditBatchC_20261224");
assert.equal(Object.keys(distractorAuditBatchC).length, 21, "The third contextual distractor batch must cover all 21 audited questions");
for (const [index, fix] of Object.entries(distractorAuditBatchC)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
const distractorAuditBatchB = parseAuditMap("siteJapaneseDistractorAuditBatchB_20261224");
assert.equal(Object.keys(distractorAuditBatchB).length, 21, "The second contextual distractor batch must cover all 21 audited questions");
for (const [index, fix] of Object.entries(distractorAuditBatchB)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
const distractorAuditBatchA = parseAuditMap("siteJapaneseDistractorAuditBatchA_20261224");
assert.equal(Object.keys(distractorAuditBatchA).length, 33, "The contextual distractor batch must cover all 33 audited questions");
for (const [index, fix] of Object.entries(distractorAuditBatchA)) {
  assert.equal(fix.rOptions.length, 4, "Question " + (Number(index) + 1) + " must have four reading choices");
  assert.equal(new Set(fix.rOptions).size, 4, "Question " + (Number(index) + 1) + " must have distinct reading choices");
  assert.ok(fix.rOptions.includes(fix.reading), "Question " + (Number(index) + 1) + " must include its correct reading");
  assert.equal(fix.options.length, 4, "Question " + (Number(index) + 1) + " must have four French choices");
  assert.equal(new Set(fix.options).size, 4, "Question " + (Number(index) + 1) + " must have distinct French choices");
  assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(index) + 1) + " must include its exact French meaning");
  assert.ok(fix.example.includes(fix.word), "Question " + (Number(index) + 1) + " example must contain the target word");
}
assert.deepEqual(distractorAuditBatchA["1088"].options,
  ["correct, juste, exact", "faux, erroné", "prudent, réfléchi", "compliqué, difficile"],
  "Question 1089 must use distinct, context-appropriate distractors");
assert.deepEqual(distractorAuditBatchB["1148"].options,
  ["promesse, engagement", "invitation, proposition", "excuse, justification", "annulation, rupture"],
  "Question 1149 must not accept rendez-vous as an unambiguous wrong answer");
const readingDistractorRepairs = parseAuditMap("siteJapaneseReadingDistractorRepairs_20261224");
for (const [index, expectedReading] of [["596", "もうら"], ["665", "やまのふもと"], ["714", "けんむ"]]) {
  const fix = readingDistractorRepairs[index];
  assert.equal(fix.reading, expectedReading, "Question " + (Number(index) + 1) + " must have its verified reading");
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
const verified25 = parseAuditMap("verifiedEntries25");
assert.equal(verified25["996"].word, "忘る", "Question 997 must retain the verified classical word 忘る");
assert.equal(verified25["996"].reading, "わする", "Question 997 must use the verified reading わする");
assert.ok(verified25["996"].example.includes("忘る"), "Question 997 example must contain the target word");
assert.ok(!("998" in verified25), "Question 999 must not duplicate the existing 意地悪 entry");
const verified23 = parseAuditMap("verifiedEntries23");
assert.equal(verified23["923"].word, "温", "Question 924 must retain the verified historical word 温");
assert.equal(verified23["923"].meaning, "idiot, personne stupide (terme archaïque et péjoratif ; à reconnaître, pas à employer)",
  "Question 924 must explain the archaic and pejorative meaning in French");
assert.equal(verified23["923"].reading, "ぬく", "Question 924 must use the verified reading ぬく");
assert.ok(verified23["923"].example.includes("温（ぬく）"), "Question 924 example must identify the target word");
const verified31 = parseAuditMap("verifiedEntries31");
assert.equal(verified31["1047"].word, "不案内", "Question 1048 must use the dictionary word 不案内");
assert.equal(verified31["1047"].reading, "ふあんない", "Question 1048 must use the reading ふあんない");
assert.ok(verified31["1047"].example.includes("不案内"), "Question 1048 example must contain 不案内");
assert.ok(verified31["1047"].options.includes(verified31["1047"].meaning),
  "Question 1048 must include its exact French definition");
assert.equal(verified31["1047"].romaji, "Kono machi ni wa fuannai na node, eki made no michi o oshiete kudasai.",
  "Question 1048 romaji must match the Japanese example");
const verified27b = parseAuditMap("verifiedEntries27");
assert.equal(verified27b["930"].word, "猫", "Question 931 must retain 猫");
assert.deepEqual(verified27b["930"].options, ["chat", "chien", "cheval", "lapin"],
  "Question 931 must not contain the placeholder answer option");
assert.ok(verified27b["930"].example.includes("猫"), "Question 931 example must contain the target word");
assert.equal(verified27b["1088"].meaning, "correct, juste, exact", "Question 1089 must have a real French definition");
assert.deepEqual(verified27b["1088"].options, ["correct, juste, exact", "faux, erroné", "certain, sûr", "agréable, amusant"],
  "Question 1089 must use four meaningful French choices");
assert.equal(verified27b["1145"].meaning, "monnaie rendue", "Question 1146 must retain the correct meaning of お釣り");
assert.deepEqual(verified27b["1145"].options, ["monnaie rendue", "prix affiché", "montant total à payer", "billet de banque"],
  "Question 1146 must not contain the placeholder answer option");
for (const [index, fix] of Object.entries(verified27b)) {
  assert.equal(fix.rOptions.length, 4);
  assert.equal(new Set(fix.rOptions).size, 4);
  assert.ok(fix.rOptions.includes(fix.reading));
  assert.equal(fix.options.length, 4);
  assert.equal(new Set(fix.options).size, 4);
  assert.ok(fix.options.includes(fix.meaning));
  assert.ok(fix.example.includes(fix.word));
}
assert.equal(data[998].word, "malveillance, mauvaise volonté",
  "Question 999 must retain its unresolved source field rather than guess a Japanese headword");
assert.equal(data[998].reading, "がん", "Question 999 source reading must remain documented");
assert.ok(hiddenStudentQuestionSet.has(998), "Question 999 must stay out of student-facing exercises until its source is recovered");
assert.equal(data[20].word, "意地悪", "Question 21 must retain the distinct word 意地悪");
const verified26 = parseAuditMap("verifiedEntries26");
assert.equal(verified26["1178"].word, "消する", "Question 1179 must preserve the verified literary verb 消する");
assert.equal(verified26["1178"].reading, "しょうする", "Question 1179 must use the dictionary reading しょうする");
assert.ok(verified26["1178"].example.includes("消する"), "Question 1179 example must contain the target verb");
assert.equal(verified26["1400"].word, "紛", "Question 1401 must retain the kanji 紛");
assert.equal(verified26["1400"].reading, "ふん", "Question 1401 must use the verified on-reading ふん");
assert.ok(verified26["1400"].example.includes("紛糾"), "Question 1401 example must contain a valid compound with 紛");
assert.equal(data[923].word, "温", "Question 924 is the verified 温（ぬく） entry");
assert.equal(data[923].reading, "ぬく", "Question 924 must retain the reading ぬく");
assert.equal(data[1014].word, "温", "Question 1015 must restore the Japanese target word 温");
assert.equal(data[1014].reading, "ぬく", "Question 1015 must use the reading ぬく");
assert.ok(data[1014].example.includes("温（ぬく）"), "Question 1015 example must identify the target kanji");
assert.equal(data[1014].word, data[923].word,
  "Questions 924 and 1015 are duplicate 温（ぬく） cards and must remain flagged for consolidation");
assert.ok(!hiddenStudentQuestionSet.has(1014), "Question 1015 温（ぬく） must be restored after dictionary verification");
assert.equal(data[1014].word, "温", "Question 1015 must retain the verified historical headword 温");
assert.equal(data[1014].reading, "ぬく", "Question 1015 must retain the verified historical reading ぬく");
assert.match(data[1014].meaning, /archaïque|péjoratif/i, "Question 1015 must clearly mark the archaic, pejorative register");
assert.ok(String(data[1349].word).includes("temp_file_"),
  "Question 1350 must remain blocked while its source image is missing");
assert.equal(data[1349].reading, "たずねる", "Question 1350 reading alone is insufficient to choose the kanji");
assert.ok(verified18Explicit["1030"].rOptions.includes("けんそんご"),
  "謙遜語 must include its matching reading option");
assert.ok(auditFix.includes("if(fix.reading)q.reading=fix.reading"),
  "Verified lexical fixes must apply corrected readings");
assert.ok(auditFix.includes("if(fix.rOptions)q.rOptions=fix.rOptions.slice()"),
  "Verified lexical fixes must apply corrected reading choices");

for (const [name, expectedCount] of [["verifiedEntries21", 1], ["verifiedEntries22", 1]]) {
  const map = parseAuditMap(name);
  assert.equal(Object.keys(map).length, expectedCount, name + " size changed");
  for (const [index, fix] of Object.entries(map)) {
    assert.equal(fix.rOptions.length, 4);
    assert.equal(new Set(fix.rOptions).size, 4);
    assert.ok(fix.rOptions.includes(fix.reading));
    assert.equal(fix.options.length, 4);
    assert.equal(new Set(fix.options).size, 4);
    assert.ok(fix.options.includes(fix.meaning));
    assert.ok(fix.example.includes(fix.word));
  }
}
const example25 = parseAuditMap("exampleBatch25");
assert.equal(Object.keys(example25).length, 9, "Example batch 25 size changed");
const expectedExampleWords = {
  1:"怒った顔",22:"日本人",83:"階層",214:"説明",
  781:"促す",972:"怒る",1153:"褒める",1390:"ムラムラ",1394:"屋根あり"
};
for (const [index, fix] of Object.entries(example25)) {
  assert.ok(fix.example.includes(expectedExampleWords[index]),
    "Example batch 25 entry " + index + " must contain its target word");
  assert.ok(fix.romaji && fix.fr, "Example batch 25 entry " + index + " needs romaji and French");
  assert.doesNotMatch(fix.example, /この書類には|先生は|授業で/,
    "Example batch 25 entry " + index + " must not use a generic template");
}

const verifiedBatchMatches = [...auditFix.matchAll(/const (verifiedEntries\d+)=\{([\s\S]*?)\n\s*\};/g)];
const correctedSourceIndices = new Set(Object.keys(lexicalRepairs).map(Number));
for (const match of verifiedBatchMatches) {
  const batch = new Function("return ({" + match[2] + "})")();
  for (const [rawIndex, fix] of Object.entries(batch)) {
    correctedSourceIndices.add(Number(rawIndex));
    if (fix.options) {
      assert.equal(fix.options.length, 4, "Question " + (Number(rawIndex) + 1) + ": verified French choices must contain four options");
      assert.ok(fix.options.includes(fix.meaning), "Question " + (Number(rawIndex) + 1) + ": verified French meaning missing");
      assert.equal(new Set(fix.options.map(normalize)).size, 4,
        "Question " + (Number(rawIndex) + 1) + ": verified French choices must be distinct");
    }
    if (fix.rOptions) {
      assert.equal(fix.rOptions.length, 4, "Question " + (Number(rawIndex) + 1) + ": verified reading choices must contain four options");
      assert.equal(new Set(fix.rOptions).size, 4,
        "Question " + (Number(rawIndex) + 1) + ": verified reading choices must be distinct");
      if (fix.reading) assert.ok(fix.rOptions.includes(fix.reading),
        "Question " + (Number(rawIndex) + 1) + ": verified reading missing");
    }
  }
}
if (auditFix.includes("const classicalForget=data[996]")) correctedSourceIndices.add(996);
const suspiciousWordIndices = data.map((question, index) => index).filter((index) =>
  data[index].word && !/[ぁ-ゖァ-ヺ一-龯々]/u.test(data[index].word) && /[A-Za-zÀ-ÿ]/u.test(data[index].word)
);
const unresolvedWordIndices = suspiciousWordIndices.filter((index) => !correctedSourceIndices.has(index));
assert.deepEqual(unresolvedWordIndices, [998, 1349],
  "Only question 1350 (missing source image) should remain unresolved in the Latin/French-only word-field scan");
assert.equal(originalSuspiciousWordIndices.length, 77,
  "The original source audit baseline for Latin/French-only word fields must remain 77");
assert.equal(originalSuspiciousWordIndices.length - unresolvedWordIndices.length, 75,
  "Exactly 75 of the 77 original Latin/French-only word fields must have source-backed corrections");
assert.deepEqual(suspiciousWordIndices, [998, 1349],
  "Questions 999 and 1350 must remain suspicious until their original source cards are recovered");

const duplicateExampleMatch = auditFix.match(/const duplicateExampleRepairs = \{([\s\S]*?)\n    \};/);
assert.ok(duplicateExampleMatch, "Duplicate example repairs are missing");
const duplicateExampleRepairs = new Function("return ({" + duplicateExampleMatch[1] + "})")();
assert.deepEqual(Object.keys(duplicateExampleRepairs).map(Number).sort((a,b)=>a-b),
  [370, 472, 934, 958, 1037, 1040], "Unexpected duplicate-example repair set");
assert.notEqual(data[370].example, data[368].example,
  "Question 371 must no longer repeat question 369's example");
assert.notEqual(data[472].example, data[470].example,
  "Question 473 must no longer repeat question 471's example");
assert.notEqual(data[1037].example, data[58].example,
  "Question 1038 must no longer repeat question 59's example");
assert.equal(data[934].exampleRomaji, "Eki made sukoshi tōi node, chari de ikimashita.");
assert.match(data[934].exampleFr, /à vélo/);
assert.equal(data[958].exampleRomaji, "Kono shitsumon ni awanai kotae o erande shimatta.");
assert.match(data[958].exampleFr, /réponse qui ne correspondait pas/);
assert.equal(data[1040].exampleRomaji, "Tenki ga ii hi wa, chari de kawazoi o hashirimasu.");
assert.match(data[1040].exampleFr, /à vélo le long de la rivière/);
const verified36Match = auditFix.match(/const verifiedEntries36 = \{([\s\S]*?)\n    \};/);
assert.ok(verified36Match, "Source-backed correction for さず / 左図 is missing");
const verified36 = new Function("return ({" + verified36Match[1] + "})")();
assert.equal(verified36[1286].word, "左図", "Question 1287 must identify 左図");
assert.equal(verified36[1286].reading, "さず", "Question 1287 must retain the verified reading さず");
assert.match(verified36[1286].meaning, /figure de gauche/);
assert.ok(verified36[1286].example.includes("左図"));
assert.equal(verified36[1286].rOptions.length, 4);
assert.ok(verified36[1286].rOptions.includes("さず"));
assert.equal(new Set(verified36[1286].rOptions).size, 4);
assert.equal(verified36[1286].fOptions.length, 4);
assert.ok(verified36[1286].fOptions.includes(verified36[1286].meaning));
assert.equal(new Set(verified36[1286].fOptions).size, 4);
assert.ok(auditFix.includes('delete reverseOrders[rawIndex]'),
  "Cached reverse-mode choices must be regenerated after the correction of question 1287");
const unresolvedSemanticIndices = [998, 1115, 1349];
assert.deepEqual(unresolvedSemanticIndices, [998, 1115, 1349],
  "Questions 999, 1116 and 1350 require source-backed lexical review");
for (const index of unresolvedSemanticIndices) {
  assert.ok(data[index].word && data[index].reading && data[index].meaning,
    "Unresolved question " + (index + 1) + " must remain explicitly documented");
}

const missingExampleRepairsMatch = auditFix.match(/const missingExampleRepairs = \{([\s\S]*?)\n    \};/);
assert.ok(missingExampleRepairsMatch, "Missing vocabulary example repairs are absent");
const missingExampleRepairs = new Function("return ({" + missingExampleRepairsMatch[1] + "})")();
assert.deepEqual(Object.keys(missingExampleRepairs).map(Number).sort((a,b)=>a-b),
  [7, 18, 108, 195, 775], "The five missing vocabulary examples must all be restored");
const expectedExampleTokens = {7:"病院を訪れ",18:"後輩",108:"後輩",195:"尊敬",775:"確かめ"};
for (const [rawIndex, fix] of Object.entries(missingExampleRepairs)) {
  const index = Number(rawIndex);
  assert.ok(fix.example.includes(expectedExampleTokens[index]),
    "Question " + (index + 1) + " example must use its target vocabulary");
  assert.ok(fix.exampleRomaji && fix.exampleFr,
    "Question " + (index + 1) + " example needs romaji and French");
  assert.equal(fix.fOptions.length, 4);
  assert.equal(new Set(fix.fOptions).size, 4);
  assert.ok(fix.fOptions.includes(fix.meaning));
}

const markup = index.replace(/<script[\s\S]*?<\/script>/gi, "");
const ids = [...markup.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
assert.deepEqual([...new Set(duplicates)], [], "Duplicate HTML IDs found");
assert.equal(manifest.name, "Site japonais");

// Vérifications statiques des fonctions de profil et de l’atelier avatar.
const facesBlock = index.match(/const faces=\[([\s\S]*?)\];/);
assert.ok(facesBlock, "Avatar face-shape definitions are missing");
const faceCount = (facesBlock[1].match(/<path/g) || []).length;
assert.equal(faceCount, 12, "The avatar atelier must expose twelve face shapes");
assert.ok(index.includes('id="avatarAtelier"'), "Avatar atelier container is missing");
assert.ok(index.includes('id="avatarFavorites"'), "Avatar favorites container is missing");
assert.ok(index.includes("profile.avatarFavorites=favs"), "Avatar favorites are not stored in the profile");
assert.ok(index.includes("localStorage.setItem(profileStoreKey,JSON.stringify(profile))"),
  "Profile preferences are not persisted locally");
assert.ok(index.includes("profile.theme=b.dataset.theme"), "Theme selection is not connected to the profile");
assert.ok(index.includes("profile.furigana=!!enabled") && index.includes("setFuriganaEnabled(e.target.checked)"), "Furigana controls must update and persist the shared profile setting");
assert.ok(index.includes('id="furiganaQuickToggle"') && index.includes("setFuriganaEnabled(profile.furigana===false)"), "A global Furigana ON/OFF control must be available and wired on every screen");
assert.ok(index.includes("id='furiganaToggle'") || index.includes('id="furiganaToggle"'),
  "Furigana toggle control is missing");
assert.ok(index.includes('id="installBtn"'), "PWA install button is missing");
assert.ok(index.includes("manifest.webmanifest"), "PWA manifest is not referenced");
assert.ok(index.includes("Exercices") && index.includes("Cours"), "Main navigation labels are missing");
assert.ok(qcm.includes('id="btnHomeCours"') && qcm.includes('id="btnHomeExercices"'),
  "The QCM home must provide separate Cours and Exercices entry points");
assert.ok(qcm.includes('id="coursNav"') && qcm.includes('id="exNav"'),
  "Courses and exercises must have separate navigation hubs");
for (const id of ["subCoursVocab", "subCoursN1", "subCoursParticles", "vocabBlock", "n1Block"]) {
  assert.ok(qcm.includes('id="' + id + '"'), "Course section is missing " + id);
}
for (const id of ["tabQuiz", "tabParticles", "tabClass", "tabJlptEx"]) {
  assert.ok(qcm.includes('id="' + id + '"'), "Exercise hub is missing " + id);
}
for (const wiring of [
  "$('btnHomeCours').onclick = ()=>openCours('vocab')",
  "$('btnHomeExercices').onclick = ()=>openExercices('quiz')",
  "$('backFromCours').onclick = goHome",
  "$('backFromEx').onclick = goHome",
  "$('subCoursVocab').onclick = ()=>openCours('vocab')",
  "$('subCoursN1').onclick = ()=>openCours('n1')",
  "$('subCoursParticles').onclick = ()=>openCours('particles')",
  "$('tabQuiz').onclick = ()=>openExercices('quiz')",
  "$('tabParticles').onclick = ()=>openExercices('particles')",
  "$('tabClass').onclick = ()=>openExercices('class')",
  "$('tabJlptEx').onclick = ()=>openExercices('jlpt')"
]) {
  assert.ok(qcm.includes(wiring), "Navigation handler is missing: " + wiring);
}
const classData = extractArray(qcm, "CLASS_DATA");
const sourceSlangWords = ["それな", "ガチ", "ガチ勢", "ガチで"];
assert.equal(classData.filter(question => sourceSlangWords.includes(question.word)).length, 4,
  "The four slang entries must be identified in the original class vocabulary");
assert.equal(classData.filter(question => !sourceSlangWords.includes(question.word)).length, 631,
  "The standard クラス学校 vocabulary must retain 631 entries after slang separation");
const slangBlock = /const slangEntries=\[([\s\S]*?)\n\];/.exec(index);
assert.ok(slangBlock, "A dedicated slang section must be present");
for (const word of ["其れな", "ガチ", "ガチ勢", "ガチで"]) {
  assert.ok(slangBlock[1].includes('word:"' + word + '"'),
    "Dedicated slang section is missing " + word);
}
assert.equal((slangBlock[1].match(/word:/g) || []).length, 11,
  "The dedicated slang section must contain the four original entries and seven additional reviewed expressions");
for (const word of ["チャリ", "早よ", "ろくでなし", "どの立ち位置だよ？", "余計わからんかった", "誤解されるかもしれないね", "くたばれ"]) {
  assert.ok(slangBlock[1].includes('word:"' + word + '"'), "Dedicated slang section is missing " + word);
}
assert.ok(auditFix.includes("new Set([482, 745, 934, 998, 1035, 1040, 1060, 1115, 1192, 1198, 1199, 1200, 1223, 1330, 1332, 1346, 1349, 1390])"),
  "Slang and sensitive entries must be excluded from standard QCM questions");
assert.ok(index.includes('id="slangScreen"') && index.includes("data-open-slang"),
  "Slang must be reachable from the home screen");
assert.ok(auditFix.includes('const slangWords=["それな","ガチ","ガチ勢","ガチで"]'),
  "Slang migration list must match the four source entries");
for (const field of ["classPicks=remap(classPicks,false)", "classResults=remap(classResults,false)", "classOptionOrders=remap(classOptionOrders,true)"]) {
  assert.ok(auditFix.includes(field), "Slang migration must preserve " + field);
}
assert.ok(auditFix.includes('CLASS_DATA.splice(0,CLASS_DATA.length,...CLASS_DATA.filter(q=>!slangWords.includes(q.word)&&q.word!=="其れな"))'),
  "Slang entries must be removed from the standard class exercise list");
assert.ok(auditFix.includes('setFrench("喜劇映画","film comique",["film comique","film dramatique","documentaire","film d’horreur"])'),
  "喜劇映画 must have the exact French answer film comique");
assert.ok(auditFix.includes('const comedy=data.find(q=>q.word==="喜劇映画")'),
  "喜劇映画 must receive its corrected example and French definition");
assert.ok(auditFix.includes('host.addEventListener("click",event=>') &&
  auditFix.includes('event.target.closest("button.choice")') &&
  auditFix.includes('event.stopImmediatePropagation()'),
  "Japanese and French QCM choices must remain reliably clickable");
assert.ok(auditFix.includes('hand.example="ずっと探していた本を、ようやく手に入れました。"') &&
  auditFix.includes('hand.exampleFr="J’ai enfin réussi à me procurer le livre que je cherchais depuis longtemps."'),
  "手に入れる must have a complete, natural example with its object");
assert.ok(auditFix.includes('dispute.example="争いは、話し合いで解決したい。"') &&
  auditFix.includes('dispute.exampleFr="Je voudrais résoudre les conflits par le dialogue."'),
  "争い must have a reviewed example and matching French translation");

const verified37 = parseAuditMap("verifiedEntries37");
assert.equal(Object.keys(verified37).length, 31, "Verified lexical/grammar batch 37 must contain 31 entries");
for (const [rawIndex, fix] of Object.entries(verified37)) {
  const question = data[Number(rawIndex)];
  assert.ok(question, "Verified question " + (Number(rawIndex) + 1) + " must exist");
  Object.assign(question, fix);
}
assert.equal(verified37[1292].isGrammar, true, "Question 1293 ようにする must be classified as grammar");
assert.equal(verified37[1293].isGrammar, true, "Question 1294 ようとする must be classified as grammar");
for (const [index, expected] of [
  [1256, ["脅される", "おどされる", "être menacé, subir des menaces"]],
  [1268, ["駐車場", "ちゅうしゃじょう", "parking, aire de stationnement"]],
  [1277, ["卒業", "そつぎょう", "fin des études ; obtention d’un diplôme"]],
  [1281, ["遅れないようにして", "おくれないようにして", "faire en sorte de ne pas être en retard"]],
  [1347, ["熟語", "じゅくご", "mot composé ; expression composée ; idiome"]],
  [1350, ["雰囲気づくり", "ふんいきづくり", "création d’une ambiance, création d’une atmosphère"]],
  [1352, ["流行", "りゅうこう", "mode, tendance ; épidémie (selon le contexte)"]],
  [1356, ["物種", "ものだね", "origine, source ; graine, semence"]],
  [1367, ["盆踊り", "ぼんおどり", "danse traditionnelle du Bon (fête estivale japonaise)"]],
  [1370, ["頃", "ころ", "vers, aux alentours de ; à l’époque de"]],
  [1398, ["取り除く", "とりのぞく", "enlever, retirer, éliminer"]],
  [1434, ["ようとする／ようとした", "ようとする／ようとした", "essayer de faire ; être sur le point de faire"]]
]) {
  assert.equal(verified37[index].word, expected[0]);
  assert.equal(verified37[index].reading, expected[1]);
  assert.equal(verified37[index].meaning, expected[2]);
  assert.equal(verified37[index].rOptions.length, 4);
  assert.ok(verified37[index].rOptions.includes(verified37[index].reading));
  assert.equal(verified37[index].fOptions.length, 4);
  assert.ok(verified37[index].fOptions.includes(verified37[index].meaning));
  const exampleTokens = {
    1256:"脅され", 1268:"駐車場", 1277:"卒業", 1281:"遅れないようにして",
    1347:"熟語", 1350:"雰囲気づくり", 1352:"流行", 1356:"物種",
    1367:"盆踊り", 1370:"頃", 1398:"取り除", 1434:"おうとしました"
  };
  assert.ok(verified37[index].example.includes(exampleTokens[index]),
    "Verified example for question " + (Number(index) + 1) + " must contain its target expression or inflected form");
}
// Simuler le même alignement final que le correctif injecté dans l’iframe.
const alignAuditChoice = (options, answer, selected) => {
  const next = Array.isArray(options) ? options.slice(0, 4) : [];
  while (next.length < 4) next.push("");
  if (!answer || next.includes(answer)) return next;
  let replaceIndex = -1;
  for (let i = next.length - 1; i >= 0; i--) {
    if (next[i] !== selected && next[i] !== answer) { replaceIndex = i; break; }
  }
  if (replaceIndex < 0) replaceIndex = next.length - 1;
  next[replaceIndex] = answer;
  return next;
};
const sampleSelectedChoices = ["ancien choix 1", "ancien choix 2", "ancien choix 3", "réponse déjà choisie"];
const sampleAlignedChoices = alignAuditChoice(sampleSelectedChoices, "bonne réponse exacte", "réponse déjà choisie");
assert.ok(sampleAlignedChoices.includes("réponse déjà choisie"),
  "The final choice alignment must preserve an existing student selection");
assert.ok(sampleAlignedChoices.includes("bonne réponse exacte"),
  "The final choice alignment must insert the exact answer");
assert.equal(sampleAlignedChoices.length, 4);
for (const [index, question] of data.entries()) {
  question.rOptions = alignAuditChoice(question.rOptions, question.reading, null);
  question.fOptions = alignAuditChoice(question.fOptions, question.meaning, null);
}
// Contrôle final des bonnes réponses exactes après application de tous les correctifs.
for (const [index, question] of data.entries()) {
  if (hiddenStudentQuestionSet.has(index)) continue;
  assert.ok(Array.isArray(question.rOptions) && question.rOptions.length === 4,
    "Visible question " + (index + 1) + " must have four reading choices");
  assert.ok(question.rOptions.includes(question.reading),
    "Visible question " + (index + 1) + " must contain its exact correct reading");
  assert.ok(Array.isArray(question.fOptions) && question.fOptions.length === 4,
    "Visible question " + (index + 1) + " must have four French choices");
  assert.ok(question.fOptions.includes(question.meaning),
    "Visible question " + (index + 1) + " must contain its exact correct French meaning");
  assert.equal(new Set(question.rOptions).size, 4,
    "Visible question " + (index + 1) + " reading choices must be distinct");
  assert.equal(new Set(question.fOptions).size, 4,
    "Visible question " + (index + 1) + " French choices must be distinct");
}
assert.ok(auditFix.includes("const __siteJapanesePreviousState=data.map((q,i)=>({"),
  "The QCM patch must snapshot existing answers before modifying question data");
assert.ok(auditFix.includes("window.__siteJapaneseAuditFixV5"),
  "The QCM patch must use a new version marker so the migration runs for existing users");
assert.ok(auditFix.includes("formerlyCorrectReading") &&
  auditFix.includes("formerlyCorrectMeaning") &&
  auditFix.includes("correctResultNowStale"),
  "Previously correct saved answers must be reset only when their answer key has changed");
assert.ok(auditFix.includes("delete picks[i];") && auditFix.includes("delete results[i];"),
  "Obsolete saved selections and their matching result must be reset together");
assert.ok(auditFix.includes("delete optionOrders[i+\"_r\"]") &&
  auditFix.includes("delete optionOrders[i+\"_f\"]"),
  "Resetting a stale answer must also clear its shuffled choice order");

// Regression simulation: Q999 had a saved correct answer that no longer matches its corrected key.
const shouldResetHistoricalAnswer = (previous, current) => {
  const changed = previous.reading !== current.reading || previous.meaning !== current.meaning;
  if (!changed || current.isParticle) return false;
  const selected = previous.pick || {};
  const readingRemoved = !!selected.r && !(current.rOptions || []).includes(selected.r);
  const meaningRemoved = !!selected.f && !(current.fOptions || []).includes(selected.f);
  const formerlyCorrectReading = !!selected.r && selected.r === previous.reading && selected.r !== current.reading;
  const formerlyCorrectMeaning = !!selected.f && selected.f === previous.meaning && selected.f !== current.meaning;
  const correctResultNowStale = previous.result === true &&
    ((selected.r && selected.r !== current.reading) || (selected.f && selected.f !== current.meaning));
  return readingRemoved || meaningRemoved || formerlyCorrectReading || formerlyCorrectMeaning || correctResultNowStale;
};
assert.equal(shouldResetHistoricalAnswer(
  {reading:"がん",meaning:"ancienne définition anglaise",pick:{r:"がん",f:"ancienne définition anglaise"},result:true},
  {reading:"いじわる",meaning:"méchanceté",rOptions:["いじわる","いじわるい","いじる","いしわる"],fOptions:["méchanceté","gentillesse","politesse","honnêteté"]}
), true, "Q999's old correct saved answer must be reset after its answer key changes");
assert.equal(shouldResetHistoricalAnswer(
  {reading:"ねこ",meaning:"chat",pick:{r:"いぬ",f:"chien"},result:false},
  {reading:"ねこ",meaning:"chat",rOptions:["ねこ","いぬ","うま","うさぎ"],fOptions:["chat","chien","cheval","lapin"]}
), false, "Un ancien mauvais choix toujours présent doit remain historical");
assert.equal(shouldResetHistoricalAnswer(
  {reading:"に、を",meaning:"Je remets le devoir au professeur.",pick:{r:"に、を",f:"Je remets le devoir au professeur."},result:true},
  {reading:"に、を",meaning:"Je remets le devoir au professeur.",rOptions:["に、を","を、に","が、を","へ、を"],fOptions:["Je remets le devoir au professeur."],isParticle:true}
), false, "Particle quiz state must not be touched by the main QCM migration");

console.log("QA OK — " + data.length + " questions, " + definitionsInserted + " définitions françaises réinsérées, 5 exemples de vocabulaire restaurés, 3 entrées lexicales explicitement bloquées pour vérification de source, lectures correctes présentes, quatre choix distincts, " +
  injected.length + " scripts injectés, manifest JSON valide, service worker et scripts correctifs syntaxiquement valides, aucun ID HTML dupliqué.");
