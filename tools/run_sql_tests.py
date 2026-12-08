#!/usr/bin/env python3
"""Test du CRM sur un vrai Postgres : schéma, données d'exemple, puis toutes les requêtes des KPIs.

  PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres python3 tools/run_sql_tests.py

Crée une base temporaire « naboo_test », vérifie que 2025 donne 4 000 clients et 17 millions d'euros,
lance chaque requête de references/crm/kpi-queries.md (date figée au 7 décembre 2026), puis supprime la base.
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = os.path.join(ROOT, ".claude", "skills", "naboo")
DB = "naboo_test"


def psql(*args, db="postgres", stdin=None):
    return subprocess.run(["psql", "-v", "ON_ERROR_STOP=1", "-X", "-q", "-d", db, *args],
                          input=stdin, capture_output=True, text=True)


def main():
    psql("-c", f"drop database if exists {DB};")
    r = psql("-c", f"create database {DB};")
    if r.returncode:
        print("Impossible de créer la base :", r.stderr)
        sys.exit(1)
    try:
        r = psql("-f", os.path.join(SKILL, "assets", "schema.sql"), db=DB)
        if r.returncode:
            print("Schéma : erreur\n", r.stderr)
            sys.exit(1)
        seed = subprocess.run([sys.executable, os.path.join(SKILL, "scripts", "seed_data.py")], capture_output=True, text=True).stdout
        r = psql(db=DB, stdin=seed)
        if r.returncode:
            print("Données d'exemple : erreur\n", r.stderr[-1500:])
            sys.exit(1)
        r = psql("-t", "-A", "-c", "select count(distinct group_id), round(sum(revenue)) from events "
                 "where status = 'livré' and extract(year from event_date) = 2025;", db=DB)
        clients, ca = r.stdout.strip().split("|")
        ok_totals = int(clients) == 4000 and abs(int(ca) - 17_000_000) <= 10
        print(f"2025 : {clients} clients, {ca} euros de chiffre d'affaires -> {'conforme' if ok_totals else 'NON CONFORME'}")
        text = open(os.path.join(SKILL, "references", "crm", "kpi-queries.md"), encoding="utf-8").read()
        queries = re.findall(r"## (\d+)\. ([^\n]*)\n.*?```sql\n(.*?)```", text, re.S)
        failed = 0
        for num, title, q in queries:
            r = psql("-c", q.replace("current_date", "date '2026-12-07'"), db=DB)
            status = "ok" if r.returncode == 0 else "ERREUR " + r.stderr.strip()
            failed += r.returncode != 0
            print(f"Requête {num:>2} ({title}) : {status}")
        print(f"\n{len(queries) - failed} requêtes sur {len(queries)} sans erreur.")
        sys.exit(0 if failed == 0 and ok_totals else 1)
    finally:
        psql("-c", f"drop database if exists {DB};")


if __name__ == "__main__":
    main()
