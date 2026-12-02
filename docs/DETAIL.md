# Asset Studio (dsh-ppt-asset-studio)

Turn one prompt into **PPT material sets or a full deck**. Preview in the right sidebar and export SVG, PNG, GIF, poster or editable `.pptx`.

## What it does

- **Material sets**: cover / section / content / data / closing, reproducible from `seed + style + palette + copy`.
- **Eight vector style kits**: ink, classic, fresh, watercolor, pop, comic, kids, data-flow.
- **Photo layer**: Pexafy (9 sources) / Pixabay with quality gates and palette-aware ranking; refuses untrustworthy subjects.
- **2.5D vector scenes**: describe nodes only; local isometric projection and four-stage materials produce cover / stack / hub / flow / city scenes.
- **Diagram layer**: mind map, org chart, flowchart, architecture, ER, UML, class, Gantt, wireframe, network, swimlane — with editable `.drawio` / `.xmind` output and PPT insertion.
- **Design knowledge base**: 232 chunks / ~71k tokens of judgment cards, five hard gates and stage cards.
- **Full deck**: `auto` goes from brief to PNG pages plus one editable pptx and a delivery note.

## Install

```bash
dsh plugin --profile desktop add dsh-ppt-asset-studio
```

## Quick start

Ask in chat, or call:

```json
{ "action": "auto", "brief": "Cybersecurity posture report for a closing review, 16 pages, deep green, data-heavy", "count": 8 }
```

## Outputs

Everything lands in `.asset-studio/` in the workspace, and previews in the sidebar.

## Boundaries

- Vector output is illustration, not photography; use the photo layer for real scenes.
- Pixabay free keys only issue a 1280px tier; Pexafy free tier is 5000 calls/month at 2400px.
- XMind files can be written and read back; GUI auto-launch is not verified on this machine.
- Text removal is reliable for small areas, not dense text pages.
- Requires Chrome/Edge for rasterization and Python + python-pptx for PPTX.

## License

MIT. Third-party images keep their source licenses (Pexafy / Pixabay / Pexels / Unsplash); credits are preserved on export.
