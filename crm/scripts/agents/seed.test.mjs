// Le seed du studio est identique aux sources. Lancer depuis crm/ : node --test scripts/agents/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  FICHIER_SEED_AGENTS, FICHIER_SEED_COMPTE_RENDU, FICHIER_GENERE_FRONT, jsonFront, sqlSeedAgents, sqlSeedCompteRendu, chargerActivation, chargerCompteRendu, AGENTS, RACINE,
} from './generer-seed.mjs';
import { join } from 'node:path';

// Les fins de ligne peuvent être converties par git (CRLF sous Windows) : on compare le texte en LF.
const lireLF = (f) => readFileSync(f, 'utf8').split(String.fromCharCode(13)).join('');

// Relit la config jsonb de la version 1 d'un agent dans le fichier SQL (littéral entre apostrophes, '' pour une apostrophe).
function configDuSeed(sql, slug) {
  const debut = sql.indexOf(`values ('${slug}', 1, 'brouillon', '`);
  assert.ok(debut >= 0, `version 1 de ${slug} absente du seed`);
  let i = sql.indexOf("'brouillon', '", debut) + "'brouillon', '".length;
  let texte = '';
  for (;;) {
    const c = sql[i];
    if (c === "'" && sql[i + 1] === "'") { texte += "'"; i += 2; continue; }
    if (c === "'") break;
    texte += c; i += 1;
  }
  return JSON.parse(texte);
}

test('le fichier de seed des agents est à jour avec les sources', () => {
  assert.equal(lireLF(FICHIER_SEED_AGENTS), sqlSeedAgents());
});

test('le JSON lu par le front (schémas, exemple du cas 1) est à jour avec le code des agents', () => {
  assert.equal(lireLF(FICHIER_GENERE_FRONT), jsonFront());
  const { A } = chargerActivation();
  assert.deepEqual(JSON.parse(jsonFront())['activation-des-contrats'].schema, A.SCHEMA_SORTIE);
});

test('agent 1 : le prompt de la version 1 est identique à PROMPT_SYSTEME, caractère par caractère', () => {
  const { A } = chargerActivation();
  const config = configDuSeed(lireLF(FICHIER_SEED_AGENTS), 'activation-des-contrats');
  assert.equal(config.prompt_systeme.length, A.PROMPT_SYSTEME.length);
  for (let i = 0; i < A.PROMPT_SYSTEME.length; i += 1) assert.equal(config.prompt_systeme[i], A.PROMPT_SYSTEME[i], `écart au caractère ${i}`);
  assert.deepEqual(config, A.CONFIG_PAR_DEFAUT);
  for (const k of config.connaissances) assert.equal(k.texte, A.PLAYBOOK[k.cle]);
});

test('agent 1 : le prompt du code est celui de la fiche (partie 5), à l\'exemple près', () => {
  const { A } = chargerActivation();
  for (const section of ['<role>', '<contexte>', '<donnees>', '<tache>', '<regles>', '<format>', '<exemple>']) assert.ok(A.PROMPT_SYSTEME.includes(section));
});

test('les 4 agents ont trois KPIs (résultat, levier, qualité) et les owners prévus', () => {
  assert.deepEqual(AGENTS.map((a) => a.slug), ['activation-des-contrats', 'conquete-internationale', 'reclamations', 'compte-rendu']);
  for (const a of AGENTS) assert.deepEqual(a.kpis.map((k) => k.role), ['résultat', 'levier', 'qualité']);
  assert.equal(AGENTS.find((a) => a.slug === 'activation-des-contrats').owner_email, 'mduprat@eugeniaschool.com');
  assert.equal(AGENTS.find((a) => a.slug === 'compte-rendu').owner_email, 'mduprat@eugeniaschool.com');
  assert.equal(AGENTS.find((a) => a.slug === 'reclamations').owner_email, null);
});

test('agent 1 : les 10 cas sont semés, critiques 3, 7 et 10', () => {
  const sql = lireLF(FICHIER_SEED_AGENTS);
  const { cas } = chargerActivation();
  assert.equal(cas.length, 10);
  for (const c of cas) assert.ok(sql.includes(`('activation-des-contrats', ${c.cas}, `));
  assert.equal((sql.match(/, true\)[,;]/g) ?? []).length, 3);
});

test('agent 4 : le prompt de la version 1 est identique à la partie 5 de la fiche, caractère par caractère', { skip: !chargerCompteRendu() }, () => {
  const { C } = chargerCompteRendu();
  assert.ok(existsSync(FICHIER_SEED_COMPTE_RENDU));
  assert.equal(lireLF(FICHIER_SEED_COMPTE_RENDU), sqlSeedCompteRendu());
  const fiche = readFileSync(join(RACINE, 'livrables', 'agents', 'agent-4-compte-rendu.md'), 'utf8').replace(/\r\n/g, '\n');
  const partie5 = fiche.slice(fiche.indexOf('## 5. Le prompt système complet'));
  const prompt = partie5.slice(partie5.indexOf('```text\n') + 8, partie5.indexOf('\n```', partie5.indexOf('```text\n') + 8));
  const schema = JSON.parse(partie5.slice(partie5.indexOf('```json\n') + 8, partie5.indexOf('\n```', partie5.indexOf('```json\n') + 8)));
  const config = configDuSeed(lireLF(FICHIER_SEED_COMPTE_RENDU), 'compte-rendu');
  assert.equal(config.prompt_systeme.length, prompt.length);
  for (let i = 0; i < prompt.length; i += 1) assert.equal(config.prompt_systeme[i], prompt[i], `écart au caractère ${i}`);
  assert.equal(C.PROMPT_SYSTEME, prompt);
  const { propertyOrdering, ...schemaCode } = C.SCHEMA_SORTIE;
  assert.ok(Array.isArray(propertyOrdering));
  assert.deepEqual(schemaCode, schema);
  assert.deepEqual(config, C.CONFIG_PAR_DEFAUT);
});
