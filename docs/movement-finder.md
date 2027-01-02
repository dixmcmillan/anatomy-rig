# Movement finder and clip picker

Finding a clip should start from what the person is doing, not from the full list. The finder answers
two questions: "which clip is this exercise?" and "what do you have for this body area or goal?".
The viewer's library and the embeddable picker both use it.

## The finder

`createMovementFinder` lives in `anatomy-rig-viewer/registry`. It needs neither Three.js nor a browser,
so a host can run it on a server or in a worker.

```ts
import { createMovementFinder, fetchMotionManifest } from "anatomy-rig-viewer/registry";

const manifest = await fetchMotionManifest(`${assetBaseUrl}/motions/manifest.json`);
const finder = createMovementFinder(manifest.motions);
const matches = finder.bestMatches({ name: "Goblet Squat", equipment: ["kettlebell"] });
const knee = finder.search("step down", { area: "Knee", difficulty: "foundational" });
```

### Best matches

`bestMatches(request, limit = 3)` returns a short ranked list. Each match has a plain `reason`, a
`confidence` and, where a coach has written one, a `detail` sentence on how it differs from the first.

| Reason | When |
| --- | --- |
| Exact name match | The request is the clip's name, apart from a bracketed qualifier. |
| Closest name match | The clip's own name covers most of the request. |
| Same pattern, easier or harder | Same movement pattern, and a curated link or the difficulty says which way. |
| Same pattern, more knee | Same pattern, loading a different body area most. |
| Same pattern, with a box | Same pattern with other equipment, or "no equipment". |
| Same pattern: pull | No clip has the name, but its words point to one pattern. |
| Shares “press” in the name | Only part of the name matched. `confidence` is `"weak"`, so offer the filters. |

Ranking reads the clip's name, ID, tags, equipment and main muscles, plus its pattern, position and
curated easier, harder and alternative links. Rare words count for more than common ones. The load
in a name counts for less than the movement, so "DB RDL" leads with the barbell Romanian deadlift
before a dumbbell deadlift. Common shorthand is understood: DB, KB, RDL, OHP, chin-up, pulldown, Pallof.

The host can add what it knows. `tags` can name a pattern, a body area or a position, and
`equipment` prefers clips that use what the person has.

### Search and filters

`search(query, filters)` combines text with one choice per filter. It is the same search the viewer's
library runs, so phrases such as "glutes without equipment" work, and text that describes pain returns
a `message` in place of exercises. The result lists each filter with live counts: every `count` is the
number of clips that choice would list, given the text and the other filters.

| Filter | Comes from |
| --- | --- |
| Body area | The curated [catalog](../viewer/src/catalog.ts), plus the motion's `focus`. |
| Equipment | The motion's `equipment`. Bodyweight and floor work appear as "No equipment". |
| Position | The catalog. |
| Goal | The catalog, plus the motion's `category` and its balance and motor control tags. |
| Difficulty | The motion's `difficulty`. |

Equipment and difficulty travel in the manifest. Body area, position and goal need the catalog, which
ships inside the package and covers every library clip. A clip newer than the installed package still
gets a body area and a goal from the manifest, but no position until the package is updated.

Clips tagged `prototype` stay hidden from matches, search and counts.

## The clip picker

`mountMovementPicker` is the picker a host app embeds. It is plain DOM in a shadow root, so host
styles do not leak in. Given an exercise name it shows the three best matches, each with a one-tap
**Use this**. Below, **Not right? Narrow it down** has a search box, filter chips with counts and the
result list. The selected clip plays in a preview, with camera, start phase and speed collapsed under it.

```ts
import { mountMovementPicker } from "anatomy-rig-viewer";

const picker = await mountMovementPicker(container, {
  manifestUrl: `${assetBaseUrl}/motions/manifest.json`, assetBaseUrl,
  exercise: { name: "Goblet Squat", equipment: ["kettlebell"] }, theme: "light",
  onChoose: ({ motionId, cameraPreset, startPhase, startTime, speed }) => save(motionId, cameraPreset, startPhase, speed),
  onClose: () => picker.destroy(),
});
```

![The picker on a desktop, with three best matches beside the preview](movement-finder/picker-desktop-dark.png)

- The choice also arrives as an `anatomy-rig:pick` event on the container, with the same object as `detail`.
- `startPhase` is an index into the clip's phases and `startTime` is where that phase begins.
- On a phone-width screen the picker becomes a full-height sheet with two best matches, and each
  filter's chips stay on one line and scroll sideways. Set `layout` to `"inline"` or `"sheet"` to decide yourself.
- `theme` takes the viewer's presets. To use a host's own colours, see [Match a brand](#match-a-brand).
- `initial` reopens the picker on an earlier choice. `picker.setExercise()` asks about another exercise.
- Rows show `posters/<id>.webp` from the asset base when the bundle was published with posters, and
  hide the image when it is missing. Pass `posters: false` to skip the request.
- `preview: false` leaves out the 3D preview, for example where WebGL is unavailable.

Every control is a button, input or select with a label, in reading order. Controls are at least 44 px
tall. Filter chips report their state and count to a screen reader, and Escape closes the picker when
the host passes `onClose`.

| Phone, dark | Phone, light, narrowed to knee and strength |
| --- | --- |
| ![The picker as a full-height sheet on a phone](movement-finder/picker-phone-dark.png) | ![The picker on a phone in the light theme with two filters applied](movement-finder/picker-phone-light-filtered.png) |

To try it against a local build, run `make viewer-dev` and open `/picker.html?exercise=Goblet%20Squat`.
Add `&theme=light` for the light theme.

### Match a brand

`theme` picks the dark or light defaults. To change a colour, set its custom property on the container
passed to `mountMovementPicker`, or on any element above it. The value inherits into the picker's
shadow root. A property left unset keeps the theme's default.

```css
#clip-picker {
  --arp-accent: #2dd4bf;
  --arp-on-accent: #042f2a;
  --arp-note: #99f6e4;
}
```

| Desktop, dark theme with the three properties above | Phone |
| --- | --- |
| ![The picker with a teal accent on a desktop](movement-finder/picker-brand-desktop.png) | ![The picker with a teal accent on a phone](movement-finder/picker-brand-phone.png) |

| Property | What it colours | Dark | Light |
| --- | --- | --- | --- |
| `--arp-accent` | Primary buttons, selected chips, the selected row's outline, hover borders, the focus ring | `#4f9cf9` | `#2850c8` |
| `--arp-on-accent` | Text on the accent | `#08101c` | `#ffffff` |
| `--arp-note` | The reason under a clip's name | `#9ecbff` | The accent |
| `--arp-bg` | The picker's own background | `#0f131a` | `#f5f6f8` |
| `--arp-panel` | The header, rows, chips, inputs and the preview's frame | `#161c26` | `#ffffff` |
| `--arp-raised` | Secondary buttons, the row under the pointer, the poster tile | `#1f2735` | `#eceff3` |
| `--arp-border` | Every border and divider | `#263042` | `#cfd6e0` |
| `--arp-text` | Main text | `#e6ebf2` | `#1e293b` |
| `--arp-muted` | Labels, counts and other secondary text | `#9aa6ba` | `#556070` |

Every colour in the picker's own interface comes from these nine. The picker does not check contrast,
so pick an `--arp-on-accent` that reads on your accent. Two things stay outside them:

- The 3D preview takes its figure, muscle highlight and floor colours from `theme`. The light theme
  also paints its own pale backdrop behind the figure, and the dark theme shows `--arp-panel`.
- Parts the browser draws, such as an open dropdown list and the scrollbars, follow the host page's
  `color-scheme`.

## The library's guided start

The viewer's library used to open on the full list of more than 640 clips, with the filters behind a
button.

| Before, desktop | Before, phone |
| --- | --- |
| ![The old library opening on the full alphabetical list](movement-finder/library-before-desktop.png) | ![The old library on a phone](movement-finder/library-before-phone.png) |

It now opens on a short start, with search still on top:

- **What are you working on?** shows the eight largest body areas as tiles with clip counts. **More
  areas** shows the rest.
- **Or start from a goal** shows each goal as a chip with its count.
- **Recently opened** lists up to six clips picked on this device. The list stays in the browser's
  local storage and is never sent anywhere.
- **Browse all** shows the full list, as before.

![The guided start on a desktop](movement-finder/guided-start-desktop.png)

One tap on a tile or chip shows the matching clips under a **Narrow it down** block. It offers the
filters not yet chosen, and only the values that would shorten the list. A second tap usually leaves a
list short enough to read.

| One tap: Knee | Two taps: Knee, then Balance |
| --- | --- |
| ![Knee clips with narrowing choices above the list](movement-finder/guided-one-tap-desktop.png) | ![Seven clips with Knee and Balance shown as removable chips](movement-finder/filtered-list-desktop.png) |

Every active filter shows as a chip above the list. Choose a chip to remove that filter, or **Clear
all** to return to the start. On a phone the tiles are larger, and the narrowing chips scroll sideways.

| Phone, guided start | Phone, two filters |
| --- | --- |
| ![The guided start on a phone](movement-finder/guided-start-phone.png) | ![A filtered list on a phone](movement-finder/filtered-list-phone.png) |

The app's panels stay dark in both themes. **Light** changes the figure's backdrop only.

![The guided start with the light theme](movement-finder/guided-start-desktop-light.png)

The start and the narrowing counts use the same `facetsFor` helper as the finder, so the numbers on a
tile always match the list it opens. Studio and Review keep their own lists, and shared links such as
`?motion=<id>&t=<s>&view=<preset>` open their clip as before. A clip opened from a shared link joins
**Recently opened**. The clip the app opens on by default does not.

### Posters

Library rows have no poster images. `make posters` renders `dist/posters/<id>.webp` for the published
asset bundle only, and the viewer's own build does not produce or copy them. The picker shows a poster
beside each row when the asset base has one, and hides it when the file is missing.
