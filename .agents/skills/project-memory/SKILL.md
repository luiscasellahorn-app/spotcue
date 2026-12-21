---
name: project-memory
description: Maintain SpotCue's living project memory (PROJECT_STATE.md, DECISIONS.md, IDEAS_BACKLOG.md) when closing a milestone, recording a design/architecture decision, logging a future idea, or preparing a clean handoff to a fresh chat.
---

# SpotCue Project Memory Protocol

Use this skill whenever:
- A milestone, module overhaul, or visual iteration is completed.
- The user makes a structural UX, visual, or architectural decision worth preserving across chats.
- The user mentions a future idea, reference, or satellite deliverable (Manual, Academic Paper, Website, Stage 2 feature) that should not derail the current task.
- The conversation is getting long and we are preparing a clean handoff to a fresh chat.

## Factual Rigor Rule (Non-Negotiable)

These living documents are the factual backbone for future development, the **User Manual**, and the **Academic Paper**:
- Record **only** facts verified against actual code, `npm run build` output, real screenshots, or real git commits.
- Document unresolved bugs, visual flaws, and open gaps honestly — never use optimistic spin, filler, or unverified claims.
- Never invent metrics, benchmarks, or features not present in the codebase.
- Never promote a UI module to `✅ Estable` or `🔒 Congelado` without real visual verification and explicit user approval.

## Steps

1. **Update `docs/PROJECT_STATE.md`**
   - Update `Última actualización` and the latest verified commit/build note.
   - Update module statuses (`🔒 Congelado`, `✅ Estable`, `🔧 En curso`, `📋 Pendiente`) accurately.
   - Keep **Próximos 3 Pasos Concretos** sharp, actionable, and short (max 3 items).

2. **Record Decisions in `docs/DECISIONS.md`** *(only if a new decision or rule changed)*
   - Append a concise ADR (`ADR-NN`) with **Contexto**, **Decisión**, and **Motivo / Impacto**.
   - If the decision introduces a new visual/UX constraint, also reflect it briefly in `docs/design_rules.md`.

3. **Capture Out-of-Scope Ideas in `docs/IDEAS_BACKLOG.md`** *(when applicable)*
   - Place each new idea in the right bucket (`A. Cierre Etapa 1`, `B. Entregables Satélite`, `C. Etapa 2/3`, `D. Nice-to-Have`, `E. Referencias`).
   - Never start building out-of-scope ideas unprompted.

4. **Commit & Push Memory Updates**
   - Verify `git status` is clean of unintended edits.
   - Commit the doc updates clearly (e.g. `docs: update project state and decisions after <milestone>`) and push to `origin/main`.

5. **If Handing Off to a Fresh Chat**
   - Provide a short, ready-to-copy 3–5 line starter prompt in Spanish that tells the new chat which document to start from (`docs/PROJECT_STATE.md`, `docs/DECISIONS.md`, etc.) and the exact first objective.
