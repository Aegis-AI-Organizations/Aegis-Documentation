# Scénario de référence MVP (5/5)

Le **scénario de référence** est la preuve de bout en bout qu'Aegis AI
fonctionne : une cible unique vulnérable à l'injection SQL est déployée,
attaquée, prouvée, restituée puis détruite — et cela doit réussir **5 fois de
suite sans aucune intervention manuelle**.

C'est le contrat de la démo MVP et le garde-fou de non-régression de toute la
boucle d'orchestration ([Brain](../Brain/workflows.md),
[Worker-Pentest](../Worker-Pentest/architecture.md),
[Worker-Deployer](../Worker-Deployer/architecture.md)).

## Les sept étapes

1. **Création de la War Room** — le `GraphDrivenPentestWorkflow` du Brain
   provisionne un namespace sandbox isolé (`aegis-war-room-<scan_id>`) avec ses
   propres ResourceQuota, LimitRange et NetworkPolicy.
2. **Déploiement de la cible** — un petit service HTTP volontairement vulnérable
   est injecté dans la sandbox (voir [Cible figée](#cible-figée)).
3. **Attaque SQLi unique sous gVisor** — le worker pentest exécute une seule
   attaque `sqlmap` d'injection SQL contre l'endpoint cible, dans la
   [sandbox gVisor](../Infra/gvisor-sandbox.md).
4. **Preuve structurée** — le finding est émis selon un **contrat de preuve**
   partagé (voir [Contrat de preuve](#contrat-de-preuve)), validé en sortie du
   worker.
5. **Transmission** — Worker → Brain → Dashboard. Le Brain re-valide le schéma
   du finding en entrée, persiste la vulnérabilité et la transmet.
6. **Restitution** — le Dashboard affiche le finding et un **rapport PDF** généré
   qui référence l'injection SQL.
7. **Teardown** — la War Room est détruite, **sans namespace orphelin**.

## Cible figée

La cible est un serveur HTTP Python (bibliothèque standard uniquement) avec une
requête SQL volontairement non sécurisée (`GET /search?q=<injection>`), amorcée
avec un **flag** secret `aegis-flag-1234`. Pour rendre le scénario reproductible
octet pour octet à chaque exécution, son image de base est **épinglée par
digest** (et non par un tag flottant) :

```
python:3.12-alpine@sha256:cacea6413405af7efdaae645a67f890109dc8a3b5f138162491a2e56e87306a8
```

La définition qui fait autorité se trouve dans Infra, dans
`scripts/e2e-local-loop.sh` (`write_topology_artifact`). La référence de
topologie est `topology:aegis-target-sqli`. Ne pas modifier le payload,
l'endpoint, le flag ou le digest de l'image sans mettre à jour le
`docs/fr/scan-reussi.md` d'Infra — ce sont les invariants du scénario 5/5.

## Contrat de preuve

Chaque finding est conforme à un schéma unique partagé (JSON Schema Draft
2020-12), défini une seule fois dans le dépôt Proto
(`schemas/finding.schema.json`) et **vendorisé à l'identique** dans le Worker et
le Brain. Voir les [contrats Proto](../Proto/architecture.md) pour la couche
gRPC/proto.

Le schéma est imposé en deux points, en *fail-closed* :

- **Sortie du Worker** — `finding_schema.validate_report()` lève une erreur avant
  qu'un rapport ne quitte le worker.
- **Entrée du Brain** — l'activité Temporal `validate_findings_schema` exécute le
  validateur **hors** du sandbox du workflow (pour rester déterministe). Les
  violations sont journalisées de façon non bloquante par défaut, et rendues
  bloquantes en mode référence via `FINDINGS_SCHEMA_STRICT=true`.

Cela reflète la politique gVisor : souple au quotidien, stricte en run de
référence pour qu'un 5/5 vert ne puisse pas masquer une rupture de contrat.

## Ce qui compte comme scan réussi

Un run n'est réussi que si **toutes** les preuves ci-dessous sont établies (pas
seulement un statut `COMPLETED`) :

| # | Étape | Preuve |
| --- | --- | --- |
| 1 | Progression du pipeline | Une phase intermédiaire a été observée, puis le statut terminal `COMPLETED`. |
| 2 | Exploitation + analyse | `GET /api/scans/{id}/vulnerabilities` renvoie ≥ 1 enregistrement. |
| 3 | Preuve SQLi | ≥ 1 finding est précisément une injection SQL. |
| 4 | Schéma des findings | Les findings portent les champs cœur du contrat de preuve. |
| 5 | Résultat CrewAI | `crew_report_json.status = COMPLETED` (si CrewAI est exigé). |
| 6 | Rapport / restitution | `GET /api/scans/{id}/report` renvoie HTTP 200 non vide ; le PDF référence la SQLi. |
| 7 | Preuve du flag | `aegis-flag-1234` apparaît dans les findings, les évidences, ou le rapport. |

## Exécution

Un run de référence unique est piloté par `make e2e-local-loop` d'Infra. Pour
prouver la garantie **5/5** (ou 50/50) avec timing par phase, check des
orphelins et rapports machine + humain :

```bash
# dans Aegis-AI-Infra
make run-reference-scenario            # 5 exécutions (défaut)
make run-reference-scenario RUNS=50    # 50 exécutions
```

Le runner (`scripts/run-reference-scenario.sh`) exécute le scénario N fois,
mesure le temps de chaque phase, vérifie via `kubectl` qu'aucun namespace
`aegis-war-room-*` n'est laissé orphelin, et écrit un rapport JSON et un résumé
Markdown sous `reports/reference-scenario/<timestamp>/`. Il sort en erreur si
**une seule** exécution échoue ou laisse un orphelin.

## Pages liées

- [Cycle de vie de bout en bout](./lifecycle.md) — le parcours onboarding-vers-findings.
- [Statut du projet](./project-status.md) — ce qui est câblé vs en cours.
- [Sandbox gVisor](../Infra/gvisor-sandbox.md) — l'isolation dans laquelle tourne l'attaque.
- [Workflows du Brain](../Brain/workflows.md) — l'orchestration Temporal.
- [Contrats Proto](../Proto/architecture.md) — la couche de schéma de preuve partagé.
