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

function extractData(source) {
  const match = /\bdata\s*=\s*\[/.exec(source);
  assert.ok(match, "QCM data array not found");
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
  throw new Error("QCM data array is incomplete");
}

const data = extractData(qcm);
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
  assert.doesNotMatch(injected[i], /results\s*\[[^\]]+\]\s*(?:=|delete)/,
    "Injected patch " + (i + 1) + " must not rewrite historical results");
  assert.doesNotMatch(injected[i], /delete\s+(?:picks\s*\[[^\]]+\]|pick\.(?:r|f))/,
    "Injected patch " + (i + 1) + " must not delete saved answers");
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

// Les corrections de contenu ne doivent jamais réécrire ou effacer les réponses
// et résultats déjà enregistrés par les élèves.
assert.doesNotMatch(auditFix, /results\s*\[[^\]]+\]\s*(?:=|delete)/,
  "Historical QCM results must not be rewritten by content patches");
assert.doesNotMatch(auditFix, /delete\s+(?:picks\s*\[[^\]]+\]|pick\.(?:r|f))/,
  "Historical QCM answers must not be deleted by content patches");

assert.doesNotMatch(auditFix, /\bpick\.(?:r|f)\s*=(?!=)/,
  "External lexical patches must not rewrite saved answers");

// Only two explicit inline migrations may touch saved answers/results:
// canonical wording for 意味がある and the known wrong がん answer for 意地悪.
const historyMutationPatches = injected.map((source, index) => ({
  index: index + 1,
  answer: /\b(?:saved|p|pick)\.(?:r|f)\s*=(?!=)|\bpicks\s*\[[^\]]+\]\s*(?:=|delete)|delete\s+picks\s*\[/.test(source),
  result: /\bresults\s*\[[^\]]+\]\s*=(?!=)|delete\s+results\s*\[/.test(source)
})).filter((item) => item.answer || item.result).map((item) => item.index);
assert.deepEqual(historyMutationPatches, [1, 5],
  "Unexpected inline patch modifies saved QCM answers/results");
assert.match(injected[0], /saved\.f===oldMeaning\)saved\.f=q\.meaning/,
  "Meaning migration must only update the exact old saved definition");
assert.doesNotMatch(injected[0], /results\[meaningIndex\]===true&&saved/,
  "Meaning migration must not overwrite an unrelated saved answer");
assert.match(injected[4], /i===998&&p&&p\.r==='がん'&&results\[i\]===true\)results\[i\]=false/,
  "The 意地悪 correction must keep the known wrong historical reading incorrect");


// Vérifier aussi le JavaScript réellement injecté dans l’iframe.
// Compiler seulement le chargeur externe ne détecte pas les erreurs dans cette chaîne.
const embeddedPatch = auditFix.match(/patch\.textContent\s*=\s*`([\s\S]*?)`;/);
assert.ok(embeddedPatch, "Injected QCM patch not found in qcm-audit-fix.js");
try { new Function(embeddedPatch[1]); }
catch (error) { throw new Error("Injected iframe patch: " + error.message); }
assert.ok(index.includes("qcm-audit-fix.js"), "QCM correction script is not loaded by index.html");

const markup = index.replace(/<script[\s\S]*?<\/script>/gi, "");
const ids = [...markup.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
assert.deepEqual([...new Set(duplicates)], [], "Duplicate HTML IDs found");
assert.equal(manifest.name, "Site japonais");

console.log("QA OK — " + data.length + " questions, " + definitionsInserted + " définitions françaises réinsérées, lectures correctes présentes, quatre choix distincts, " +
  injected.length + " scripts injectés, manifest JSON valide, service worker et scripts correctifs syntaxiquement valides, aucun ID HTML dupliqué.");
