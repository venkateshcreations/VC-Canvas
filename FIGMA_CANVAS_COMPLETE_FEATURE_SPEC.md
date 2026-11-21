# Figma Canvas — Complete Feature & Behaviour Reference
## Implementation specification for Google Antigravity

**Reference product:** Figma Design (official Figma Learn / Help Center documentation)  
**Purpose:** Use Figma's documented canvas and design-editor capabilities as the product reference when implementing or auditing a separate design editor.  
**Important:** This is a capability and behaviour specification, not a claim that every feature is available on every Figma plan, platform, or product surface. Figma changes over time. Verify plan gates, current UI labels, and newly released features against the linked official documentation before treating them as immutable requirements.

---

## 0. Instructions to the implementation agent

1. Treat **Figma Design** as the reference product. Do not substitute FigCraft or assume the existing application's feature set is the source of truth.
2. First inspect the current repository, runtime, rendering engine, data model, and every existing interaction. Do not rewrite working features without evidence.
3. Build a feature inventory with one status per item: `Implemented`, `Partial`, `Broken`, `Missing`, `Not applicable`, or `Needs verification`.
4. For each feature, compare both the visible UI and its underlying behaviour. A toolbar button that merely looks correct is not an implementation.
5. Implement in dependency order: document model → scene graph/layers → geometry/rendering → selection/manipulation → layout → styling → components → prototype → persistence/export → collaboration/performance.
6. Preserve existing user data and file compatibility. Add migrations when the document schema changes.
7. Do not claim pixel-perfect or 100% Figma parity unless the acceptance tests in this document pass. Record intentional differences and unsupported features.
8. Keep feature behaviour deterministic. All geometry, transforms, layout calculations, hit-testing, snapping, and export must use a consistent coordinate model.
9. Use real pointer/keyboard events, not mock interactions. Every visible control must work, have a disabled state when unavailable, and provide appropriate feedback.
10. Add automated tests for every feature family and regression tests for every repaired defect.

---

# 1. Editor shell and workspace

## 1.1 Application workspace
- [ ] Design file/editor workspace with a persistent canvas.
- [ ] Top toolbar with contextual tool groups.
- [ ] Left sidebar with Pages, Layers, and Assets/library navigation.
- [ ] Right properties sidebar with contextual Design and Prototype controls.
- [ ] Canvas workspace between sidebars.
- [ ] Sidebar collapse/expand and width resizing.
- [ ] Context-sensitive panels based on current selection and mode.
- [ ] File title, save/sync state, and document-level actions.
- [ ] View/mode switching, including design and prototype preview; developer inspection mode if in scope.
- [ ] Empty-state, loading, error, permission, and offline states.
- [ ] Tooltips, accessible names, keyboard focus, and shortcut hints.
- [ ] Menus, popovers, dialogs, searchable dropdowns, and property editors.
- [ ] Responsive behaviour for supported viewport sizes.

## 1.2 Canvas navigation
- [ ] Pan canvas with Hand tool.
- [ ] Temporarily activate Hand tool using Space while another tool is active.
- [ ] Zoom in/out using supported shortcuts, controls, and pointer gestures.
- [ ] Zoom around pointer position rather than arbitrary canvas origin.
- [ ] Zoom to selection, zoom to fit, zoom to 100%, and zoom to page/content.
- [ ] Maintain stable world coordinates while zooming and panning.
- [ ] Cursor changes according to active tool and interaction state.
- [ ] Touchpad pinch / trackpad gestures where supported.
- [ ] Scroll-wheel and modifier-key zoom behaviour.
- [ ] Canvas background and viewport clipping.
- [ ] Multiple top-level frames distributed across an effectively large canvas.
- [ ] Smooth navigation at high zoom levels and large document sizes.
- [ ] Restore viewport position and zoom when reopening a document.
- [ ] Prevent accidental object selection while panning.
- [ ] Handle zoom limits and extremely large/small documents safely.

## 1.3 Canvas overlays and guides
- [ ] Selection outlines and corner/edge handles.
- [ ] Hover outlines and layer highlighting.
- [ ] Smart alignment guides and distance measurements.
- [ ] Rulers and guide lines where supported.
- [ ] Layout grids and frame guides.
- [ ] Pixel grid at high zoom levels where applicable.
- [ ] Measurement feedback between selected and nearby objects.
- [ ] Temporary interaction overlays must not become document layers.
- [ ] Overlay stacking, clipping, and pointer-event rules.

---

# 2. Tools and creation workflows

## 2.1 Move, Hand, and Scale
- [ ] Move tool: select, move, and manipulate objects.
- [ ] Hand tool: pan without selecting objects.
- [ ] Scale tool: scale objects and layers, including their contents and applicable properties.
- [ ] Temporary Hand activation with Space.
- [ ] Tool switching without losing the current selection.
- [ ] Tool cursor and active-state indication.
- [ ] Escape cancels active drawing/manipulation where appropriate.

## 2.2 Region tools
- [ ] Frame tool.
- [ ] Section tool for organizing canvas content.
- [ ] Slice tool for defining export regions.
- [ ] Preset frame sizes for common device/screen formats.
- [ ] Custom frame dimensions.
- [ ] Drag-to-create and click-to-create behaviour where appropriate.
- [ ] Frame nesting and parent/child relationships.
- [ ] Section selection, movement, naming, and organization.
- [ ] Slice bounds, selection, and export configuration.

## 2.3 Shape tools
- [ ] Rectangle.
- [ ] Line.
- [ ] Arrow.
- [ ] Ellipse.
- [ ] Polygon.
- [ ] Star.
- [ ] Customizable polygon side count and star parameters where supported.
- [ ] Shift modifier for constrained proportions (square, circle, regular shape).
- [ ] Alt/Option modifier to draw from the center.
- [ ] Shift + Alt/Option combination.
- [ ] Numeric dimensions and position after creation.
- [ ] Corner radius controls for applicable shapes.
- [ ] Per-corner radius controls where supported.
- [ ] Shape-specific property editing.
- [ ] Convert or edit shape geometry as vectors where supported.

## 2.4 Pen, pencil, and vector drawing
- [ ] Pen tool with click-to-create points.
- [ ] Click-drag to create Bézier handles and curves.
- [ ] Open and closed paths.
- [ ] Escape to finish an open path.
- [ ] Vector edit mode.
- [ ] Add, remove, and move vector points.
- [ ] Adjust Bézier handles independently or symmetrically.
- [ ] Convert point types: corner, smooth, mirrored/asymmetric as supported.
- [ ] Join and close paths.
- [ ] Split paths and remove segments.
- [ ] Multiple connected branches / vector networks.
- [ ] Pencil/freehand drawing.
- [ ] Edit pencil-created vector paths.
- [ ] Stroke-to-vector conversion where supported.
- [ ] Simplify path and offset path where supported.
- [ ] Shape Builder: merge, extract, and subtract regions.
- [ ] Boolean operations: Union, Subtract, Intersect, Exclude.
- [ ] Boolean groups remain editable/non-destructive.
- [ ] Flatten layers when an explicitly destructive operation is requested.
- [ ] Correct winding, fill rules, joins, caps, and path closure.
- [ ] High-precision point placement and hit targets at all zoom levels.

## 2.5 Text tool
- [ ] Click to create auto-resizing text.
- [ ] Click-drag to create fixed-dimension text box.
- [ ] Enter/exit text-editing mode.
- [ ] Text caret, selection, range formatting, and keyboard editing.
- [ ] Font family and font style/weight selection.
- [ ] Font size.
- [ ] Line height.
- [ ] Letter spacing.
- [ ] Paragraph and text alignment.
- [ ] Vertical text alignment.
- [ ] Text resizing modes and wrapping.
- [ ] Text styles.
- [ ] Text fill, stroke, and effects.
- [ ] OpenType features supported by the selected font.
- [ ] Ligatures, stylistic alternates, character variants, kerning, and numeral options when available in the font.
- [ ] Variable font axes when supported by the font.
- [ ] Mixed formatting within one text layer.
- [ ] Font loading, missing-font warnings, fallback handling, and layout stability.
- [ ] Accurate text measurement and line breaking.
- [ ] Text overflow and clipping behaviour.
- [ ] Convert text to vector paths where supported.

## 2.6 Image and media layers
- [ ] Place/import image assets.
- [ ] Drag-and-drop image placement.
- [ ] Replace image while preserving target layer geometry.
- [ ] Image fill modes: fit, fill/crop, tile where supported.
- [ ] Reposition image within its image-fill viewport.
- [ ] Crop and adjust crop bounds.
- [ ] Image opacity and blend mode.
- [ ] Multiple image fills on one layer where supported.
- [ ] Supported image formats and transparent image handling.
- [ ] High-resolution image rendering and downsampling.
- [ ] Missing/unsupported asset states.
- [ ] Video/media layers in prototype preview if supported by the target product scope.

---

# 3. Selection and object manipulation

## 3.1 Selection
- [ ] Single click selects topmost eligible object.
- [ ] Click-through / modifier-assisted selection of objects underneath.
- [ ] Shift-click adds/removes objects from selection.
- [ ] Drag marquee selection.
- [ ] Define whether marquee selects fully enclosed or intersecting objects, and match reference behaviour.
- [ ] Select all.
- [ ] Select all matching objects / same type where supported.
- [ ] Select parent and child objects using keyboard navigation.
- [ ] Tab / Shift+Tab sibling traversal where supported.
- [ ] Enter/Return to enter/select child.
- [ ] Shift+Enter to select parent where supported.
- [ ] Escape to exit nested selection or clear selection according to context.
- [ ] Multi-selection bounding box.
- [ ] Selection order and primary selection rules.
- [ ] Selection preservation when opening sidebars or changing modes.
- [ ] Locked and hidden objects excluded from ordinary selection.
- [ ] Select layers from Layers panel and synchronize canvas selection.

## 3.2 Move and transform
- [ ] Drag to move.
- [ ] Numeric X and Y position.
- [ ] Numeric width and height.
- [ ] Rotation field and rotation handle.
- [ ] Resize from edges and corners.
- [ ] Preserve aspect ratio with modifier/lock control.
- [ ] Resize from center with modifier.
- [ ] Flip horizontal and vertical.
- [ ] Transform origin/pivot handling.
- [ ] Multi-selection transform.
- [ ] Group transform and nested transform propagation.
- [ ] Transform with constraints and Auto Layout rules.
- [ ] Negative coordinates and objects outside frames.
- [ ] Fractional coordinates and sub-pixel positioning.
- [ ] Consistent rounding/display precision without corrupting internal geometry.
- [ ] Rotation and resize handles remain usable at different zoom levels.
- [ ] Prevent accidental transform when clicking inside text or controls.

## 3.3 Alignment and distribution
- [ ] Align left, horizontal center, right.
- [ ] Align top, vertical center, bottom.
- [ ] Distribute horizontal and vertical spacing.
- [ ] Equal spacing / tidy-up behaviour where supported.
- [ ] Align relative to selection, key object, parent frame, or canvas as applicable.
- [ ] Smart alignment guides while moving.
- [ ] Distance labels between objects and frame edges.
- [ ] Nudge by default increment.
- [ ] Larger nudge with modifier key.
- [ ] Configure nudge increments if supported.
- [ ] Pixel-accurate placement.

## 3.4 Arrange and organize
- [ ] Bring forward / send backward.
- [ ] Bring to front / send to back.
- [ ] Reorder layers by drag in Layers panel.
- [ ] Reparent by drag/drop in layer tree.
- [ ] Group and ungroup.
- [ ] Frame selection.
- [ ] Rename layers inline.
- [ ] Duplicate.
- [ ] Lock/unlock.
- [ ] Hide/show.
- [ ] Copy/paste properties.
- [ ] Smart Selection for arranging repeated objects where supported.

## 3.5 Snapping and measurement
- [ ] Snap to object edges and centers.
- [ ] Snap to frame edges and centers.
- [ ] Snap to guides and grids.
- [ ] Snap to pixel grid where applicable.
- [ ] Smart guides appear/disappear based on proximity.
- [ ] Snapping tolerance adapts sensibly to zoom.
- [ ] Temporary bypass of snapping with modifier.
- [ ] Measure distance between layers.
- [ ] Show dimensions and spacing during drag.
- [ ] Avoid jitter, oscillation, and conflicting snap targets.

---

# 4. Layer tree and document structure

## 4.1 Layer types and hierarchy
- [ ] Support distinct layer types: frame, section, group, rectangle, line, ellipse, polygon, star, vector, text, image, component, instance, slice, and applicable special layers.
- [ ] Parent, child, and sibling relationships.
- [ ] Nested frames and nested groups.
- [ ] Top-level canvas objects.
- [ ] Layer tree reflects exact z-order.
- [ ] Expand/collapse nested nodes.
- [ ] Indentation and clear hierarchy.
- [ ] Layer-type icons.
- [ ] Inline rename.
- [ ] Search/filter layers if supported.
- [ ] Drag-and-drop reordering and reparenting.
- [ ] Multi-select in layer tree.
- [ ] Context menu per layer type.
- [ ] Visibility and lock toggles.
- [ ] Component/instance indicators.
- [ ] Selection synchronization between canvas and layer tree.

## 4.2 Parent/child behaviour
- [ ] Parent frame controls/clips child content according to clip-content setting.
- [ ] Child movement updates local position correctly.
- [ ] Reparenting preserves world-space position unless user explicitly requests otherwise.
- [ ] Nested transforms compose correctly.
- [ ] Parent resize behaviour follows constraints or Auto Layout.
- [ ] Deleting a parent handles descendants consistently.
- [ ] Ungrouping/releasing parent preserves child geometry.
- [ ] Z-order is scoped correctly within each parent.
- [ ] Hidden/locked parent state affects descendants predictably.

## 4.3 Pages and sections
- [ ] Multiple pages per document.
- [ ] Create, rename, duplicate, reorder, and delete pages.
- [ ] Page switching and page-specific canvas state.
- [ ] Sections to organize related frames and canvas content.
- [ ] Move/resize sections.
- [ ] Section title and visual grouping.
- [ ] Ready-for-development status/annotation if developer handoff is in scope.
- [ ] Cross-page navigation and document integrity.

---

# 5. Right sidebar: properties and appearance

## 5.1 Contextual property inspector
- [ ] Inspector changes based on selected object type.
- [ ] Common position, size, rotation, and alignment controls.
- [ ] Appearance controls.
- [ ] Layout controls.
- [ ] Component controls.
- [ ] Prototype controls.
- [ ] Export controls.
- [ ] Multi-selection shows shared properties and mixed values.
- [ ] Editing a property updates canvas immediately.
- [ ] Canvas changes update inspector immediately.
- [ ] Numeric input supports typing, keyboard increments, validation, and commit/cancel.
- [ ] Units and precision are consistent.
- [ ] Undo/redo captures property edits correctly.

## 5.2 Fills
- [ ] Solid color fill.
- [ ] Linear gradient.
- [ ] Radial gradient.
- [ ] Angular gradient.
- [ ] Diamond gradient where supported.
- [ ] Gradient stop add/remove/reorder.
- [ ] Gradient stop position and opacity.
- [ ] Color picker with HEX/RGB and supported color formats.
- [ ] Eyedropper sampling from canvas.
- [ ] Multiple fills per layer.
- [ ] Fill visibility toggle.
- [ ] Fill opacity.
- [ ] Image fill.
- [ ] Fill blend mode.
- [ ] Copy/paste fill properties.
- [ ] Shared color styles/variables where supported.

## 5.3 Strokes
- [ ] Stroke color and opacity.
- [ ] Stroke width.
- [ ] Inside, center, and outside alignment where supported.
- [ ] Solid and dashed patterns.
- [ ] Dash and gap values.
- [ ] Line caps: butt, round, square where supported.
- [ ] Line joins: miter, bevel, round where supported.
- [ ] Miter limit.
- [ ] Multiple strokes.
- [ ] Stroke visibility.
- [ ] Stroke blend mode.
- [ ] Stroke scaling behaviour.
- [ ] Text stroke.
- [ ] Stroke-to-path conversion where supported.

## 5.4 Effects
- [ ] Drop shadow.
- [ ] Inner shadow.
- [ ] Layer blur.
- [ ] Background blur.
- [ ] Effect color, opacity, X/Y offset, blur, and spread where applicable.
- [ ] Multiple effects per layer.
- [ ] Effect order and visibility.
- [ ] Effect blend modes where supported.
- [ ] Correct clipping and compositing.
- [ ] Live preview while editing effect values.

## 5.5 Opacity, blending, and clipping
- [ ] Layer opacity.
- [ ] Blend modes with correct compositing math.
- [ ] Blend modes on layers, fills, and supported effects.
- [ ] Clip content for frames.
- [ ] Masks and mask groups.
- [ ] Alpha/luminance mask behaviour as supported.
- [ ] Nested masks.
- [ ] Mask order and stacking.
- [ ] Preserve editable source layers for non-destructive operations.
- [ ] Correct rendering across transparency and nested groups.

---

# 6. Frames, constraints, and responsive layout

## 6.1 Frames
- [ ] Frame as a container layer.
- [ ] Nested frames.
- [ ] Frame presets and custom sizes.
- [ ] Frame fill, stroke, effects, and opacity.
- [ ] Clip content on/off.
- [ ] Frame background and layout settings.
- [ ] Frame selection and child selection.
- [ ] Frame resizing with children.
- [ ] Frame duplication and nesting.
- [ ] Frame can participate in Auto Layout.
- [ ] Frame can be a prototype destination or starting point.

## 6.2 Constraints (regular frames)
- [ ] Horizontal constraints: left, right, left & right, center, scale.
- [ ] Vertical constraints: top, bottom, top & bottom, center, scale.
- [ ] Correct child repositioning/resizing when parent frame changes.
- [ ] Constraint preview and clear inspector controls.
- [ ] Constraints apply relative to correct parent.
- [ ] Nested frames preserve local constraint behaviour.
- [ ] Constraints coexist with Auto Layout only according to supported rules.
- [ ] Handle min/max dimensions and edge cases without layout jumps.

## 6.3 Layout grids and guides
- [ ] Grid types supported by the reference: columns, rows, and grid.
- [ ] Count, gutter, margin, alignment, and sizing controls as applicable.
- [ ] Grid color and opacity.
- [ ] Multiple grids per frame.
- [ ] Show/hide grid overlays.
- [ ] Guides and ruler interactions.
- [ ] Guides do not affect exported artwork unless explicitly intended.
- [ ] Grid calculations remain correct at all zoom levels.

## 6.4 Auto Layout
- [ ] Apply Auto Layout to an empty frame.
- [ ] Apply Auto Layout to existing frame content.
- [ ] Apply Auto Layout to selected layers by wrapping them in a parent frame.
- [ ] Horizontal flow.
- [ ] Vertical flow.
- [ ] Grid flow where supported.
- [ ] Wrap for horizontal/vertical flow where supported.
- [ ] Child order determines flow order.
- [ ] Item spacing / gap.
- [ ] Independent horizontal and vertical gap where supported.
- [ ] Padding: top, right, bottom, left.
- [ ] Linked/unlinked padding.
- [ ] Alignment controls.
- [ ] Packed and space-between distribution where supported.
- [ ] Child sizing: fixed, hug contents, fill container.
- [ ] Parent sizing: fixed, hug contents, fill container where applicable.
- [ ] Min/max width and height where supported.
- [ ] Absolute positioning / ignore Auto Layout flow where supported.
- [ ] Nested Auto Layout frames.
- [ ] Auto Layout on components and component sets.
- [ ] Content changes trigger recalculation.
- [ ] Adding/removing/reordering children triggers recalculation.
- [ ] Text changes resize parent/children correctly.
- [ ] Hidden children affect layout according to visibility/layout rules.
- [ ] Grid row/column sizing and spans where supported.
- [ ] Suggest Auto Layout workflow where supported.
- [ ] Preserve intended visual placement when converting an existing design.
- [ ] No oscillating layout, recursive invalidation, or stale measurements.
- [ ] Clear distinction between constraints and Auto Layout resizing rules.

---

# 7. Components, instances, variants, and libraries

## 7.1 Components
- [ ] Create component from selected layers.
- [ ] Main component identity and visual indicator.
- [ ] Create instance from main component.
- [ ] Instances remain linked to main component.
- [ ] Main component edits propagate to instances.
- [ ] Nested components.
- [ ] Component description/documentation metadata.
- [ ] Component naming and organization.
- [ ] Navigate to main component.
- [ ] Detach instance with explicit warning/confirmation where appropriate.
- [ ] Restore/reset instance overrides.
- [ ] Preserve instance geometry and overrides when updating main component.

## 7.2 Instance overrides
- [ ] Text overrides.
- [ ] Fill/stroke/effect overrides where supported.
- [ ] Visibility overrides.
- [ ] Nested instance swaps.
- [ ] Preserve overrides when switching variants where supported.
- [ ] Reset individual override.
- [ ] Reset all overrides.
- [ ] Show which properties are overridden.
- [ ] Define conflict resolution when main component changes a property that an instance overrides.

## 7.3 Variants and component sets
- [ ] Combine related components into a component set.
- [ ] Variant properties and values.
- [ ] Add/remove/rename variant properties.
- [ ] Configure variant values on instances.
- [ ] Default variant.
- [ ] Variant selection via inspector dropdowns.
- [ ] Variant naming conventions and validation.
- [ ] Variant switching preserves compatible overrides.
- [ ] Variant sets support interactive component states where applicable.

## 7.4 Component properties
- [ ] Boolean property for supported layer visibility.
- [ ] Text property for editable text content.
- [ ] Instance swap property.
- [ ] Variant property.
- [ ] Expose properties in right inspector.
- [ ] Property names, descriptions, defaults, and allowed values.
- [ ] Property controls update the instance immediately.
- [ ] Invalid property references are handled safely.
- [ ] Component properties are serializable and survive reload.

## 7.5 Assets and libraries
- [ ] Assets panel.
- [ ] Browse local components and component sets.
- [ ] Search assets.
- [ ] Insert asset as an instance.
- [ ] Organize assets by name/category.
- [ ] Publish/use shared libraries if collaboration/library infrastructure is in scope.
- [ ] Library updates and update notifications.
- [ ] Swap instances between compatible components.
- [ ] Handle missing or unavailable library assets.
- [ ] Reusable styles and variables exposed to the design editor.

---

# 8. Styles, variables, and design tokens

## 8.1 Reusable styles
- [ ] Color styles.
- [ ] Text styles.
- [ ] Effect styles.
- [ ] Grid styles.
- [ ] Apply, update, rename, and delete styles.
- [ ] Update all linked usages.
- [ ] Detach style from a specific layer.
- [ ] Missing-style and deleted-style handling.
- [ ] Style library management if in scope.

## 8.2 Variables
- [ ] Variable types: color, number, string, boolean.
- [ ] Variable collections.
- [ ] Create, rename, edit, duplicate, and delete variables.
- [ ] Apply variables to supported design properties.
- [ ] Variable aliases/references where supported.
- [ ] Variable modes.
- [ ] Default mode.
- [ ] Switch modes on supported objects and pages.
- [ ] Automatic mode inheritance through parent hierarchy where supported.
- [ ] Variable usage search and inspection.
- [ ] Variable descriptions and organization.
- [ ] Import/export variable data where supported.
- [ ] Apply variables to component properties and layouts where supported.
- [ ] Ensure changes propagate to every bound property.
- [ ] Handle missing references, type mismatch, and deleted variables safely.

## 8.3 Advanced prototype variables
- [ ] Set variable action.
- [ ] Modify numeric variables with supported expressions/actions.
- [ ] Change text content using string variables.
- [ ] Toggle visibility using boolean variables.
- [ ] Change dimensions, corner radius, and Auto Layout properties using number variables where supported.
- [ ] Set variable mode.
- [ ] Variables interact with component variants and interactive states.
- [ ] Conditional logic and expressions where supported by the current Figma feature set.

---

# 9. Prototyping and interactive components

## 9.1 Prototype connections
- [ ] Prototype tab in inspector.
- [ ] Create connection by dragging from source object to destination frame/object.
- [ ] Connection visualization and editable connection handles.
- [ ] Starting points / flows.
- [ ] Multiple flows in one file where supported.
- [ ] Rename and configure flows.
- [ ] Starting frame selection.
- [ ] Remove and reconnect interactions.
- [ ] Validate broken destinations and missing links.

## 9.2 Triggers
- [ ] On click / tap.
- [ ] On hover.
- [ ] While hovering where supported.
- [ ] On press / mouse down where supported.
- [ ] On drag.
- [ ] Keyboard trigger.
- [ ] After delay.
- [ ] Trigger-specific configuration and cancellation behaviour.

## 9.3 Actions
- [ ] Navigate to.
- [ ] Back.
- [ ] Open overlay.
- [ ] Close overlay.
- [ ] Swap overlay where supported.
- [ ] Scroll to.
- [ ] Open external link.
- [ ] Set variable.
- [ ] Set variable mode.
- [ ] Conditional actions / branches where supported.
- [ ] Change to component variant.
- [ ] Show/hide layers where supported.
- [ ] Action ordering and multiple actions where supported.

## 9.4 Transitions and animation
- [ ] Instant.
- [ ] Dissolve.
- [ ] Smart Animate.
- [ ] Move in/out.
- [ ] Push.
- [ ] Slide in/out.
- [ ] Match transition types to the current official feature set.
- [ ] Duration.
- [ ] Easing.
- [ ] Direction.
- [ ] Smart Animate matches layers consistently across frames.
- [ ] Interpolate supported properties smoothly.
- [ ] Handle unmatched layers predictably.
- [ ] Animation preview and replay.
- [ ] Avoid flicker, z-order jumps, and incorrect clipping.

## 9.5 Overlays
- [ ] Overlay frame configuration.
- [ ] Positioning: centered/manual/anchored options as supported.
- [ ] Background overlay/scrim.
- [ ] Close when clicking outside.
- [ ] Escape-to-close where appropriate.
- [ ] Overlay stacking and nested overlays.
- [ ] Overlay transition animation.
- [ ] Preserve underlying screen state.
- [ ] Overlay scroll behaviour.

## 9.6 Scrolling and fixed elements
- [ ] No scrolling.
- [ ] Vertical scrolling.
- [ ] Horizontal scrolling.
- [ ] Both-direction scrolling.
- [ ] Content must exceed viewport dimensions to scroll.
- [ ] Fixed elements.
- [ ] Sticky elements.
- [ ] Scroll with parent.
- [ ] Scroll-to interaction.
- [ ] Preserve scroll position across navigation where supported.
- [ ] Nested scrolling and gesture routing.
- [ ] Scroll clipping and boundaries.

## 9.7 Interactive components
- [ ] Component interactions between variants.
- [ ] Hover, pressed, selected, disabled, and other defined states.
- [ ] Change-to-variant action.
- [ ] Interactive state preview.
- [ ] Component interaction and variable state synchronization.
- [ ] Reset/replay component state.

## 9.8 Prototype preview and presentation
- [ ] Preview current flow.
- [ ] Device and model selection where supported.
- [ ] Device orientation.
- [ ] Background color.
- [ ] Starting frame.
- [ ] Full-screen presentation.
- [ ] Click/tap/keyboard interactions work in preview.
- [ ] Scrolling and overlays work in preview.
- [ ] Re-run/restart prototype.
- [ ] Shareable preview if hosting infrastructure is in scope.

---

# 10. Clipboard, history, and editing safety

## 10.1 Clipboard
- [ ] Copy and paste layers.
- [ ] Cut and paste.
- [ ] Duplicate.
- [ ] Copy/paste between pages and documents where supported.
- [ ] Paste in place.
- [ ] Paste into selected container where supported.
- [ ] Copy/paste properties.
- [ ] Copy as PNG/SVG/CSS or other supported formats.
- [ ] Preserve hierarchy, styles, variables, and component links when copying internally.
- [ ] Handle external clipboard content and unsupported formats gracefully.

## 10.2 Undo and redo
- [ ] Undo every document mutation.
- [ ] Redo undone mutations.
- [ ] Correct operation grouping for drag, text edit, and property changes.
- [ ] Undo/redo across multiple selected layers.
- [ ] Undo/redo component and Auto Layout changes.
- [ ] Undo/redo prototype edits.
- [ ] History survives appropriate editor state transitions.
- [ ] No-op operations do not pollute history.
- [ ] Clear history boundaries are defined for document reload/import.

## 10.3 Version history and recovery
- [ ] Autosave.
- [ ] Save state indicator.
- [ ] Recovery after crash/reload.
- [ ] Version history if persistence backend supports it.
- [ ] Restore prior version safely.
- [ ] Conflict handling for concurrent edits.
- [ ] Never silently discard user work.

---

# 11. Export and developer handoff

## 11.1 Export
- [ ] Export selected layer, frame, section, or slice.
- [ ] PNG.
- [ ] JPG.
- [ ] SVG.
- [ ] PDF where supported.
- [ ] Multiple export scales/resolutions.
- [ ] Export suffixes and naming.
- [ ] Export settings per layer.
- [ ] Batch export.
- [ ] Transparent background support.
- [ ] SVG path and text handling.
- [ ] Export crop bounds and clipping.
- [ ] Export previews.
- [ ] Clear errors for unsupported content.
- [ ] Export result matches canvas rendering within defined tolerances.

## 11.2 Developer inspection / handoff (scope-dependent)
- [ ] Inspect selected layer dimensions, position, spacing, fills, strokes, typography, and effects.
- [ ] Inspect component and variant information.
- [ ] Inspect variable references.
- [ ] Download/export assets.
- [ ] Copy generated code snippets where supported.
- [ ] Mark frames/sections Ready for development.
- [ ] Annotations and handoff notes.
- [ ] Compare design revisions.
- [ ] Link design elements to tickets, documentation, or code components if integrations are in scope.

---

# 12. Collaboration and comments (scope-dependent)

- [ ] Multiple users in one document.
- [ ] Presence indicators and collaborator cursors.
- [ ] Live selection visibility.
- [ ] Concurrent edit conflict resolution.
- [ ] Comments anchored to canvas objects/locations.
- [ ] Create, reply, resolve, reopen, and delete comments.
- [ ] Mention/notification workflow if backend supports it.
- [ ] Permission states: view, comment, edit.
- [ ] Read-only behaviour.
- [ ] Safe handling of disconnected/reconnected clients.
- [ ] Consistent document state across clients.

---

# 13. Keyboard shortcuts and micro-interactions

Create a shortcut registry rather than scattering shortcut logic across components.

- [ ] Tool shortcuts (Move, Frame, Shape, Pen, Text, Hand, etc.).
- [ ] Space temporarily activates Hand.
- [ ] Shift+A adds Auto Layout.
- [ ] P activates Pen.
- [ ] T activates Text.
- [ ] Enter/Return and Escape selection/navigation behaviour.
- [ ] Tab and Shift+Tab layer traversal where supported.
- [ ] Shift+Enter parent selection where supported.
- [ ] Duplicate, group, ungroup, lock, hide, rename.
- [ ] Bring forward/back and front/back.
- [ ] Align/distribute commands.
- [ ] Zoom and pan commands.
- [ ] Undo/redo.
- [ ] Copy/cut/paste.
- [ ] Platform-aware Mac/Windows mappings.
- [ ] Shortcuts disabled or redirected while typing in text fields.
- [ ] Prevent browser shortcuts from unexpectedly hijacking editor commands.
- [ ] Shortcut discoverability in menus/tooltips.

## 13.1 Micro-interaction checklist
For every toolbar button, menu item, inspector control, layer row, canvas handle, and dialog:

- [ ] Default state.
- [ ] Hover state.
- [ ] Focus state.
- [ ] Pressed/active state.
- [ ] Selected state.
- [ ] Disabled state.
- [ ] Loading state if asynchronous.
- [ ] Success/error feedback.
- [ ] Tooltip and accessible label.
- [ ] Keyboard activation.
- [ ] Pointer-down, pointer-move, pointer-up lifecycle.
- [ ] Drag threshold and cancellation.
- [ ] Double-click behaviour.
- [ ] Context menu behaviour.
- [ ] Escape/outside-click dismissal.
- [ ] Correct cursor.
- [ ] No stuck pointer capture or stuck modifier state.
- [ ] No accidental click after drag.
- [ ] No stale hover/selection after deleting or hiding an object.

---

# 14. Rendering, geometry, and pixel accuracy

## 14.1 Coordinate architecture
- [ ] Separate world/document coordinates from screen/viewport coordinates.
- [ ] Centralized transform matrix model.
- [ ] Correct parent-to-child transform composition.
- [ ] Correct inverse transform for hit testing.
- [ ] Stable fractional coordinates.
- [ ] Consistent device-pixel-ratio handling.
- [ ] Canvas zoom/pan does not mutate document geometry.
- [ ] Rotation, scaling, and nested transforms compose without drift.

## 14.2 Rendering pipeline
- [ ] Deterministic z-order rendering.
- [ ] Correct fills, gradients, strokes, effects, masks, and blend modes.
- [ ] Text rendering and font metrics.
- [ ] Image sampling and crop rendering.
- [ ] Clipping and nested frame rendering.
- [ ] Anti-aliasing.
- [ ] High-DPI rendering.
- [ ] Render invalidation only for affected regions/layers where feasible.
- [ ] Avoid blurry output after repeated zoom operations.
- [ ] Canvas and exported output use consistent rendering rules.

## 14.3 Hit testing
- [ ] Hit test transformed geometry, not only axis-aligned bounds.
- [ ] Correct selection of rotated objects.
- [ ] Correct hit regions for thin lines and vector paths.
- [ ] Handle overlapping objects and z-order.
- [ ] Separate visual bounds from interaction hit target.
- [ ] Respect clipping, masks, hidden state, and locked state.
- [ ] Hit-test handles independently from object bodies.
- [ ] Hit testing remains accurate at extreme zoom.

---

# 15. Document model, persistence, and data integrity

- [ ] Explicit schema for document, pages, layers, assets, components, variables, styles, and prototypes.
- [ ] Stable unique IDs for every document entity.
- [ ] Parent-child references validated.
- [ ] No circular parent relationships.
- [ ] Z-order stored deterministically.
- [ ] Typed properties rather than unstructured UI-only state.
- [ ] Serialization/deserialization round-trip.
- [ ] Schema versioning and migrations.
- [ ] Autosave and recovery.
- [ ] Asset references and asset lifecycle.
- [ ] Missing asset handling.
- [ ] Preserve precision and avoid repeated rounding.
- [ ] Validate document after import, paste, and load.
- [ ] Graceful handling of malformed/legacy documents.
- [ ] Separate transient editor state from persistent design data.

---

# 16. Performance and reliability

- [ ] Smooth pan/zoom with large documents.
- [ ] Virtualize or cull off-screen rendering where appropriate.
- [ ] Avoid rerendering the entire document for a single property change.
- [ ] Efficient spatial index for selection and hit testing.
- [ ] Efficient layer tree updates.
- [ ] Debounce expensive text/layout recalculations without delaying visible feedback.
- [ ] Avoid recursive Auto Layout recalculation.
- [ ] Batch document mutations.
- [ ] Keep drag interactions responsive.
- [ ] Large vector paths remain editable.
- [ ] Large images do not freeze the editor.
- [ ] Memory cleanup after deleting layers/assets.
- [ ] No event listener leaks.
- [ ] No pointer capture leaks.
- [ ] Error boundaries and recoverable failures.
- [ ] Performance telemetry or profiling hooks in development builds.

---

# 17. Accessibility and usability

- [ ] Keyboard-accessible editor controls.
- [ ] Logical tab order.
- [ ] Visible focus indicators.
- [ ] Accessible labels for icon-only controls.
- [ ] Screen-reader names for layers and properties where practical.
- [ ] Adequate hit targets.
- [ ] High-contrast and theme-aware controls.
- [ ] Do not communicate state by color alone.
- [ ] Respect reduced-motion preference for editor UI animations.
- [ ] Clear confirmation for destructive operations.
- [ ] Clear error messages with recovery guidance.

---

# 18. Required engineering architecture

Antigravity must inspect and choose an architecture appropriate to the existing application, but it must explicitly account for:

1. **Document model:** canonical persistent representation of all design entities.
2. **Scene graph:** hierarchical parent/child structure and z-order.
3. **Geometry engine:** bounds, transforms, paths, intersections, and coordinate conversions.
4. **Renderer:** canvas/SVG/WebGL or hybrid rendering strategy, justified by requirements.
5. **Interaction engine:** pointer, keyboard, gestures, selection, drag, resize, rotate, and hit testing.
6. **Layout engine:** constraints, Auto Layout, wrap, grid, and nested layout calculations.
7. **Style engine:** fills, strokes, effects, opacity, blend modes, masks.
8. **Text engine:** font loading, shaping, metrics, editing, wrapping, and export.
9. **Component engine:** main components, instances, variants, properties, overrides, libraries.
10. **Prototype engine:** triggers, actions, variables, transitions, overlays, scrolling, preview.
11. **History engine:** command-based or transaction-based undo/redo.
12. **Persistence engine:** serialization, autosave, recovery, schema migrations.
13. **Asset manager:** image/font/media references, import, replacement, export.
14. **Inspector/UI state:** contextual panels and controls derived from document selection.
15. **Test infrastructure:** unit, integration, visual regression, interaction, and performance tests.

Do not let UI components become the source of truth for document geometry or layout. The document model and domain engines must own those rules.

---

# 19. Acceptance tests — mandatory examples

## Canvas and transforms
- [ ] Create a frame, rectangle, ellipse, text, and vector path.
- [ ] Move, resize, rotate, flip, and duplicate each object.
- [ ] Zoom and pan repeatedly; object world coordinates remain unchanged.
- [ ] Select overlapping objects and verify correct z-order and hit testing.
- [ ] Move an object into a nested frame and verify local/world coordinates.

## Layers
- [ ] Rename, hide, lock, reorder, group, ungroup, and reparent layers.
- [ ] Select a child from canvas and confirm layer tree synchronization.
- [ ] Delete a parent and verify defined descendant behaviour.
- [ ] Undo and redo every operation.

## Auto Layout
- [ ] Build a vertical stack with padding and gap.
- [ ] Change child text; parent dimensions update correctly.
- [ ] Add/remove/reorder children; layout updates correctly.
- [ ] Test horizontal, vertical, wrap, and grid flows where implemented.
- [ ] Nest Auto Layout frames and resize parent.
- [ ] Verify fixed, hug, fill, min/max, and absolute-position behaviours where supported.

## Components
- [ ] Create a main component and multiple instances.
- [ ] Edit main component; instances update.
- [ ] Override text and visibility; verify override persistence.
- [ ] Create variants and switch between them.
- [ ] Test boolean, text, instance-swap, and variant properties.
- [ ] Reset overrides and detach instance.

## Visual styling
- [ ] Apply solid and gradient fills.
- [ ] Add multiple strokes and effects.
- [ ] Test blend modes, masks, opacity, and nested clipping.
- [ ] Compare canvas output with exported output.

## Prototype
- [ ] Connect two frames and create a starting flow.
- [ ] Test click, hover, press, keyboard, and delay triggers where supported.
- [ ] Test navigation, overlay, back, external link, and scroll-to actions.
- [ ] Test instant, dissolve, and Smart Animate.
- [ ] Test vertical/horizontal/both scrolling and fixed/sticky layers.
- [ ] Test variable updates and component state changes.

## Persistence and reliability
- [ ] Save, reload, and compare document structure and visuals.
- [ ] Simulate interrupted save and recover without data loss.
- [ ] Test schema migration from prior document versions.
- [ ] Test large documents and many nested layers.
- [ ] Run undo/redo after reload according to defined history policy.

---

# 20. Implementation priority

Use these phases. Do not attempt every advanced feature in one unverified code-generation pass.

### Phase 0 — Audit and baseline
- Repository and dependency audit.
- Existing feature inventory.
- Reproduction steps for every broken/misbehaving feature.
- Architecture and data-model assessment.
- Screenshot and interaction baseline.

### Phase 1 — Canvas foundation
- Document model and scene graph.
- Canvas coordinate system.
- Pan/zoom.
- Rendering and hit testing.
- Selection and transforms.
- Layer tree.
- Undo/redo and persistence.

### Phase 2 — Core design tools
- Frames, sections, slices.
- Shapes and vector editing.
- Text.
- Images.
- Fills, strokes, effects, opacity, masks, blend modes.
- Alignment, snapping, measurement, grids, constraints.

### Phase 3 — Responsive layout
- Auto Layout horizontal/vertical.
- Padding, gap, alignment, sizing.
- Wrap and nested layout.
- Grid Auto Layout where supported.
- Suggest Auto Layout only after core layout is stable.

### Phase 4 — Design systems
- Components and instances.
- Overrides.
- Variants and component properties.
- Styles, variables, modes, and libraries.

### Phase 5 — Prototyping
- Connections, flows, triggers, actions.
- Transitions and Smart Animate.
- Overlays.
- Scroll and fixed/sticky behaviour.
- Interactive components and variables.
- Preview/presentation.

### Phase 6 — Export and handoff
- Export formats/scales.
- Slices and batch export.
- Developer inspection and annotations if in scope.

### Phase 7 — Hardening
- Accessibility.
- Performance.
- Collaboration if in scope.
- Visual regression.
- Cross-platform shortcuts.
- Recovery and data integrity.
- Full acceptance suite.

---

# 21. Definition of done

A feature is **not complete** merely because its control exists.

For each feature, all of the following must be true:

- The control is discoverable and correctly named.
- The correct object types support it.
- Pointer and keyboard interactions work.
- The document model changes correctly.
- The canvas updates immediately and accurately.
- The inspector reflects the new state.
- Nested objects and multi-selection behave correctly.
- Undo/redo works.
- Save/reload preserves the result.
- Export/prototype output reflects the result where applicable.
- Edge cases and invalid states are handled.
- Automated tests pass.
- No existing feature regresses.

Maintain a live `FEATURE_PARITY_MATRIX.md` with columns:

| Feature | Figma reference | Current status | Reproduction steps | Root cause | Implementation plan | Tests | Completion |
|---|---|---|---|---|---|---|---|

Use evidence, not assumptions, to mark completion.

---

# 22. Official Figma references

The following Figma Learn / Help Center pages are the source references used to build this checklist. These pages describe documented capabilities; they do not guarantee every feature is available on every plan or in every Figma product.

## Canvas, tools, layers, frames
- [Access design tools from the toolbar](https://help.figma.com/hc/en-us/articles/360041064174-Access-design-tools-from-the-toolbar)
- [Frames in Figma Design](https://help.figma.com/hc/en-us/articles/360041539473-Frames-in-Figma-Design)
- [Create designs — official feature index](https://help.figma.com/hc/en-us/sections/4403912808599-Create-designs)
- [Shape tools](https://help.figma.com/hc/en-us/articles/360040450133-Shape-tools)

## Auto Layout, constraints, variables
- [Guide to Auto Layout](https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout-in-Figma)
- [Toggle on Auto Layout](https://help.figma.com/hc/en-us/articles/5731482952599-Toggle-on-auto-layout-in-designs)
- [Guide to variables](https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma)
- [Modes for variables](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)
- [Use variables in prototypes](https://help.figma.com/hc/en-us/articles/14506587589399-Use-variables-in-prototypes)

## Components and text
- [Guide to components](https://help.figma.com/hc/en-us/articles/360038662654-Guide-to-components-in-Figma)
- [Create and use variants](https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants)
- [Edit instances with component properties](https://help.figma.com/hc/en-us/articles/8883757553943-Edit-instances-with-component-properties)
- [Guide to text in Figma Design](https://help.figma.com/hc/en-us/articles/360039956434-Guide-to-text-in-Figma-Design)
- [Explore text properties](https://help.figma.com/hc/en-us/articles/360039956634-Explore-text-properties)
- [Use OpenType features](https://help.figma.com/hc/en-us/articles/4913951097367-Use-OpenType-features)

## Vector, geometry, appearance
- [Vector networks](https://help.figma.com/hc/en-us/articles/360040450213-Vector-networks)
- [Shape Builder tool](https://help.figma.com/hc/en-us/articles/31616004109847-Create-custom-shapes-with-the-shape-builder-tool)
- [Boolean operations](https://help.figma.com/hc/en-us/articles/360039957534-Boolean-operations)
- [Apply blend modes](https://help.figma.com/hc/en-us/articles/360040667874-Apply-blend-modes-to-layers-fills-and-effects)
- [Layer properties in the right sidebar](https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar)

## Prototyping
- [Guide to prototyping](https://help.figma.com/hc/en-us/articles/360040314193-Guide-to-prototyping-in-Figma)
- [Prototype animations](https://help.figma.com/hc/en-us/articles/360040522373-Prototype-animations)
- [Scroll and overflow behaviour](https://help.figma.com/hc/en-us/articles/360039818734-Prototype-scroll-and-overflow-behavior)
- [Create overlays](https://help.figma.com/hc/en-us/articles/360039818254-Create-overlays-in-your-prototypes)
- [Preserve scroll position](https://help.figma.com/hc/en-us/articles/360051747774-Preserve-scroll-position)

## Developer handoff
- [Guide to Dev Mode](https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode-in-Figma)

---

## Final instruction to Google Antigravity

Use this document as the **Figma reference capability checklist**. Begin with a repository audit and a feature-parity matrix. Then implement the missing or broken behaviours in dependency order, with small verified changes and automated tests. Do not merely reproduce Figma's visual appearance: reproduce the underlying interaction rules, geometry, layout calculations, layer semantics, state changes, and persistence behaviour that make the editor reliable.
