# Template consolidation · 1 January 2027 PKT

The [design ledger](template-audit.csv) lists every design ID, gallery decision, selector, default runtime, additional runtimes observed for recipes, recipe count, objective and controls. I instantiated the 300 defaults and 1,091 recipe configurations using the TypeScript World constructor and checked dispatch against the systems in packages/collection. In 48 designs, at least one recipe selected a different system than the default. The ledger records the runtime classes reached by those configurations only. A zero recipe count means the design has no row in review.json.

## Results

The previous gallery had 16 families covering 123 designs plus 177 standalone entries. The new gallery has 28 families covering 155 designs plus 145 standalone entries. That gives 173 gallery choices. Existing families retain their variant order because seeded generation depends on it.

| New family ID | Shared action | What changes |
|---|---|---|
| capture_fields | Two collectors compete for impacts | Additional repelling poles |
| escape_gates | Exit through a moving gap | Repeated openings or a closing shutter |
| descent_race | First marble to descend wins | Single or double gates, ramps or bumpers |
| contact_teams | Convert opponents on contact | One-way infection or cyclic dominance |
| light_paths | Trace rays along optical paths | Ellipse, dish or prism |
| curve_tracer | Build a curve from phased samples | Equation and contour |
| track_race | Compare progress to a finish | Laps, ascent or sprint |
| follow_gold | Track a marked object until reveal | Cups or moving lights |
| visual_comparison | Compare an apparent difference with the reveal | Brightness, tilt or scale |
| pattern_illusion | Overlay lines to create apparent motion | Rings or grids |
| particle_resonance | Multiply particles on orbital crossings | Spiral or paired centers |
| machine_return | Recirculate and multiply until full | Screw chutes or cone |

The gallery selector resolves to a concrete ID before saving. The grouped list and pinned variant commands are in [AGENTS.md](../AGENTS.md). Edited speed, pull, gravity, gap, rows, radius, bounce and count can carry across designs exposing the same control. Counts above the destination body limit reset to its default. A value equal to the source default is treated as untouched.

## Boundaries

A common drawing class alone is weak evidence for consolidation. For example, the Course solver also runs an hourglass and a multiplier. Their success depends on collection or population rather than finish order. A repulsor clears shields while the dual collectors compete for a score. Nested shells break on escape while rotating gates count exits. Keep these objectives independently discoverable.

The two course gate designs now derive layout, boundaries and scoring from the same lane count. The gravity duel uses one collector layout for field polarity, scoring and labels. Other new families reuse existing solver branches through the variant selector. This is a functional and structural audit. There is no claim of optimal template count, reduced CPU time or an exhaustive search for duplicate source code.

## Checks

All 147 targeted preflights covering the new groups and adjacent solver branches passed. Their stored report fields matched the preceding audit after excluding elapsed time and build fingerprint. The gallery test switched designs, customized and undid changes in five families. The backend tests checked unique coverage, replay of generated groups, cross-family rejection and all reviewed recipe configurations. This pass did not render every recipe.

All 35 five-frame JPEG strips from the focused run matched their previous files byte for byte. The compact CLI returned 173 entries. The pinned descent_race / duel command produced a 10-second 270 × 480 H.264 video at 24 fps with audio, no QA warnings and a right-lane win at 7.375 seconds.

The active checkout passed 11 Vitest cases across families and endings, three targeted backend tests and one Playwright workflow. Production build and TypeScript checks passed.
