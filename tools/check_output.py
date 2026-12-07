#!/usr/bin/env python3
"""Vérifie les réponses de Claude aux demandes de test du skill (tests/cases.json).

  1. Lance chaque demande de tests/cases.json avec Claude, avec le skill naboo.
  2. Colle chaque réponse dans tests/sorties/<id>.md.
  3. python3 tools/check_output.py            (ou : python3 tools/check_output.py tests/sorties/pitch-2-minutes.md)

Règles communes à toutes les réponses : pas d'abréviation de montant (« M€ », « k€ », « Md »), pas de « ≈ ».
Règles propres à chaque cas : les mots ou chiffres attendus, et ceux qui ne doivent pas apparaître.
Compare aussi une réponse avec et sans le skill pour voir ce que le skill apporte.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cases = {c["id"]: c for c in json.load(open(os.path.join(ROOT, "tests", "cases.json"), encoding="utf-8"))["cas"]}
COMMON = [(r"\d\s?M€", "abréviation « M€ »"), (r"\d\s?k€", "abréviation « k€ »"), (r"\d\s?Md\s?[€$]", "abréviation « Md »"), ("≈", "symbole « ≈ »")]


def check(path):
    cid = os.path.splitext(os.path.basename(path))[0]
    if cid not in cases:
        print(f"{path} : aucun cas « {cid} » dans tests/cases.json")
        return False
    c, text = cases[cid], open(path, encoding="utf-8").read()
    problems = []
    for pat, label in COMMON:
        if re.search(pat, text):
            problems.append(label)
    for w in c.get("doit_contenir", []):
        if w.lower() not in text.lower():
            problems.append(f"manque « {w} »")
    for group in c.get("doit_contenir_un_de", []):
        if not any(w.lower() in text.lower() for w in group):
            problems.append(f"manque l'un de {group}")
    for w in c.get("ne_doit_pas_contenir", []):
        if w.lower() in text.lower():
            problems.append(f"contient « {w} »")
    print(f"{'✓' if not problems else '✗'} {cid}" + ("" if not problems else " : " + " ; ".join(problems)))
    return not problems


paths = sys.argv[1:] or sorted(
    os.path.join(ROOT, "tests", "sorties", f) for f in os.listdir(os.path.join(ROOT, "tests", "sorties")) if f.endswith(".md")
) if os.path.isdir(os.path.join(ROOT, "tests", "sorties")) or sys.argv[1:] else []
if not paths:
    print("Aucune réponse à vérifier : colle les réponses de Claude dans tests/sorties/<id>.md")
    sys.exit(0)
ok = sum(check(p) for p in paths)
print(f"\n{ok} réponse(s) conforme(s) sur {len(paths)}.")
sys.exit(0 if ok == len(paths) else 1)
