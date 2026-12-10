// Tests du générateur des workflows n8n. Lancer depuis la racine du dépôt : node --test agents/scripts/
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { workflowActivation, workflowCompteRendu, noeudsAtteignables, SORTIE } from './construire-workflows.mjs';

const SECRETS = /AIza[0-9A-Za-z_-]{10,}|sk-[A-Za-z0-9]{10,}|xox[abprs]-|eyJ[A-Za-z0-9_-]{10,}\.|postgres(ql)?:\/\/[^\s"]*:[^\s"]*@/;
const DECLENCHEURS = ['n8n-nodes-base.scheduleTrigger', 'n8n-nodes-base.webhook', 'n8n-nodes-base.formTrigger', 'n8n-nodes-base.stickyNote'];

async function lesWorkflows() {
  const liste = [{ nom: 'activation', wf: workflowActivation(), fichier: 'agent-activation-des-contrats.json',
    fonctions: ['calculerFiche', 'rienAFaire', 'requeteGemini', 'verifierSortie', 'ligneJournal', 'appliquerConfig', 'comparerAuxAttendus'] }];
  const cr = await workflowCompteRendu();
  if (cr) liste.push({ nom: 'compte rendu', wf: cr, fichier: 'agent-compte-rendu.json',
    fonctions: ['retrouverCompte', 'preparerEntree', 'requeteGemini', 'verifierSortie', 'ligneActivite', 'ligneJournal', 'appliquerConfig', 'comparerAuxAttendus'] });
  return liste;
}

test('chaque workflow est un JSON valide, à jour avec le code source', async () => {
  for (const { wf, fichier } of await lesWorkflows()) {
    const chemin = join(SORTIE, fichier);
    assert.ok(existsSync(chemin), `${fichier} absent : lance node agents/scripts/construire-workflows.mjs`);
    const surDisque = JSON.parse(readFileSync(chemin, 'utf8'));
    assert.deepEqual(surDisque, JSON.parse(JSON.stringify(wf)), `${fichier} n'est pas à jour avec le code source`);
  }
});

test('chaque nœud est relié, et chaque lien vise un nœud qui existe', async () => {
  for (const { nom, wf } of await lesWorkflows()) {
    const noms = new Set(wf.nodes.map((n) => n.name));
    assert.equal(noms.size, wf.nodes.length, `${nom} : deux nœuds portent le même nom`);
    const entrants = new Set();
    for (const [de, c] of Object.entries(wf.connections)) {
      assert.ok(noms.has(de), `${nom} : lien depuis un nœud inconnu ${de}`);
      for (const sortie of c.main) for (const l of sortie) { assert.ok(noms.has(l.node), `${nom} : lien vers un nœud inconnu ${l.node}`); entrants.add(l.node); }
    }
    for (const n of wf.nodes) {
      if (DECLENCHEURS.includes(n.type)) continue;
      assert.ok(entrants.has(n.name), `${nom} : le nœud « ${n.name} » n'est relié à rien`);
    }
  }
});

test('chaque nœud Code contient le code de l\'agent et se compile', async () => {
  for (const { nom, wf, fonctions } of await lesWorkflows()) {
    const codes = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.code');
    assert.ok(codes.length >= 4);
    for (const n of codes) {
      assert.doesNotThrow(() => new Function('$input', '$json', '$', `return (async () => {\n${n.parameters.jsCode}\n})`), `${nom} : « ${n.name} » ne compile pas`);
      if (n.parameters.jsCode.includes('function calculerFiche') || n.parameters.jsCode.includes('function retrouverCompte')) {
        for (const f of fonctions) assert.ok(n.parameters.jsCode.includes(`function ${f}(`), `${nom} : « ${n.name} » n'a pas ${f}`);
      }
    }
  }
});

test('aucun secret dans les workflows, credentials référencés par leur nom', async () => {
  for (const { nom, wf } of await lesWorkflows()) {
    const texte = JSON.stringify(wf);
    assert.equal(SECRETS.test(texte), false, `${nom} : un secret semble présent`);
    for (const n of wf.nodes) for (const c of Object.values(n.credentials ?? {})) assert.ok(c.name && c.id.startsWith('a-configurer'), `${nom} : credential mal référencé`);
  }
});

test('l\'entrée « test » n\'atteint aucun nœud Slack, Gmail ou d\'écriture', async () => {
  for (const { nom, wf } of await lesWorkflows()) {
    const webhook = wf.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
    assert.ok(webhook, `${nom} : pas d'entrée test`);
    assert.equal(webhook.parameters.authentication, 'headerAuth');
    const atteints = noeudsAtteignables(wf, webhook.name);
    for (const n of wf.nodes.filter((x) => atteints.has(x.name))) {
      assert.ok(!['n8n-nodes-base.slack', 'n8n-nodes-base.gmail'].includes(n.type), `${nom} : l'entrée test atteint « ${n.name} »`);
      assert.notEqual(n.type, 'n8n-nodes-base.postgres', `${nom} : l'entrée test utilise un nœud Postgres`);
      if (n.type === 'n8n-nodes-base.supabase') assert.equal(n.parameters.operation, 'getAll', `${nom} : l'entrée test écrit dans « ${n.name} »`);
    }
    assert.ok([...atteints].some((x) => wf.nodes.find((n) => n.name === x).type === 'n8n-nodes-base.respondToWebhook'), `${nom} : l'entrée test ne répond pas au studio`);
  }
});

test('la production lit la version publiée en premier, et le journal porte le version_id', async () => {
  for (const { nom, wf } of await lesWorkflows()) {
    const declencheur = wf.nodes.find((n) => n.type === 'n8n-nodes-base.scheduleTrigger');
    const premier = wf.connections[declencheur.name].main[0][0].node;
    const noeud = wf.nodes.find((n) => n.name === premier);
    assert.equal(noeud.type, 'n8n-nodes-base.supabase');
    assert.equal(noeud.parameters.tableId, 'v_config_publiee', `${nom} : le premier nœud ne lit pas la version publiée`);
    assert.ok(wf.nodes.some((n) => n.name === 'Horloge'), `${nom} : pas de nœud Horloge`);
    assert.ok(JSON.stringify(wf).includes('version_id'), `${nom} : version_id absent`);
  }
});

test('nœuds Supabase seulement : aucun nœud Postgres, aucun SQL, Return All sur les listes, écritures en auto-map', async () => {
  for (const { nom, wf } of await lesWorkflows()) {
    assert.equal(wf.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres').length, 0, `${nom} : il reste un nœud Postgres`);
    const parametres = JSON.stringify(wf.nodes.filter((n) => n.type !== 'n8n-nodes-base.code' && n.type !== 'n8n-nodes-base.stickyNote').map((n) => n.parameters));
    assert.doesNotMatch(parametres, /\bselect\b.{0,80}\bfrom\b|\binsert into\b|\bupdate\b \w+ \bset\b/i, `${nom} : du SQL reste dans un nœud`);
    for (const n of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.supabase')) {
      assert.equal(n.credentials.supabaseApi.name, 'Supabase Naboo (API)');
      if (n.parameters.operation === 'getAll' && n.parameters.limit === undefined) assert.equal(n.parameters.returnAll, true, `${nom} : « ${n.name} » sans Return All`);
      if (['create', 'update'].includes(n.parameters.operation)) assert.equal(n.parameters.dataToSend, 'autoMapInputData', `${nom} : « ${n.name} » n'est pas en auto-map`);
    }
  }
});
