---
name: item-ids
description: Give plan, roadmap and history items stable hidden IDs, and cite items by number plus ID. Use when adding, moving, finishing, renumbering or referencing items in a project whose AGENTS.md or CLAUDE.md says it uses item IDs, or when asked to introduce item IDs in a project.
---

# Item IDs

Numbered items in planning docs (plan steps, tasks, roadmap items, history entries) get renumbered, moved and finished, so references by number ("PLAN 1.6", "step 2") drift. Each item therefore also carries a hidden, permanent ID. Humans read and cite the numbers; agents match by ID and repair numbers that drifted.

## Format

The ID is `#` plus four characters from `abcdefghjkmnpqrstuvwxyz23456789` (no look-alikes 0, 1, i, l, o), with at least one letter and one digit, e.g. `#k3f9`. It is written as a Markdown link whose text is a single zero-width space (U+200B):

```text
[​](#k3f9)
```

The brackets hold an invisible character. The link renders as nothing, while the ID stays plain ASCII.

Why this form (tested in the Claude desktop app's Markdown viewer, 2026-11-24): an empty link `[](#k3f9)`, an HTML comment `<!-- #k3f9 -->` and the entity `[&#8203;](#k3f9)` were shown as text; a plain space `[ ](#k3f9)` was hidden but adds a trailing hyphen to heading link addresses. GitHub-style heading anchors drop the zero-width space, so headings keep their links.

Why random: a hash of the item's text would change whenever the text is edited, and a counter (J1, J2, …) collides when two agents add items at the same time. Four characters give 923,521 values; checking the repository before use rules out collisions.

## Create

1. Generate the whole token (prints it with the zero-width space included):

   ```text
   node -e "const a='abcdefghjkmnpqrstuvwxyz23456789';let s;do{s=[...crypto.getRandomValues(new Uint8Array(4))].map(b=>a[b%a.length]).join('')}while(!/\d/.test(s)||!/[a-z]/.test(s));console.log('[​](#'+s+')')"
   ```

2. Check that `git grep -F "(#k3f9)"` (with the new ID) finds nothing; otherwise generate again.
3. Paste the token at the very end of the item's line: after the text of a heading (no space before it), after the last character of a list or checklist item.

One ID per item: each heading-level step, each task or checklist line, each history entry. Sub-bullets, evidence lines and prose get none.

## Reference

A reference keeps its visible number and adds the target's ID right after it, with no space:

```text
PLAN 1.6[​](#3ahz)
Roadmap 8.4–8.6[​](#a2b3)[​](#c4d5)[​](#e6f7)
```

A range cites every item in it. An ID at the end of an item's own line defines that item; an ID anywhere else in a line is a reference.

## Lifecycle

- Never change or reuse an ID, even after the item is gone.
- Renumbering: change the visible numbers, then search each moved item's ID and correct the numbers in its references.
- Finishing: an item that moves to the history file keeps its ID. A history entry that finishes several items ends with all their IDs. A finished task that stays ticked inside an open step appears in both files with the same ID; that is the only allowed repeat.
- Splitting: the part that keeps the original goal keeps the ID; new parts get new IDs. Merging: the merged item ends with all IDs.

## Search

Search by the ASCII part, `(#k3f9)`; the zero-width space is easy to drop when typing. Do not retype IDs by hand: copy the whole token or generate it.

## Check after editing

- Removing every `[​](#xxxx)` token gives the same visible text as before the edit, apart from intended wording changes.
- No ID is defined twice in one file; every referenced ID is defined somewhere.
- Heading links (a table of contents) still resolve.

## Adopt in a project

1. Add to the project's AGENTS.md (or CLAUDE.md): which files use item IDs (e.g. PLAN.md, ROADMAP.md, HISTORY.md) and that agents follow this skill.
2. Backfill with a script, not by hand: append a new token to every item line, give history entries the IDs of the plan items they finished, and add the target's ID after each existing number reference. Read files with `\r?\n` line splitting and write back the original line endings.
3. Run the checks above and look at one file in the user's Markdown viewer before committing.

Inline scripts passed to `node -e` from Git Bash can lose backslashes in regular expressions; put checking scripts in a file.
