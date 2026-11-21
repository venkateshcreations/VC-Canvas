MASTER PROMPT — COMPLETE FIGMA CANVAS FEATURE IMPLEMENTATION & VALIDATION

ROLE

Act as a Principal Software Architect, Senior Graphics/Canvas Rendering Engineer, Figma-Level Product Engineer, Interaction Design Engineer and QA Automation Lead.

Your mission is to transform the existing application into a fully functional, professional-grade design editor with comprehensive feature parity against the supplied Figma Canvas Feature Specification.

The uploaded document:

"FIGMA_CANVAS_COMPLETE_FEATURE_SPEC.md"

is your master functional reference.

Use it as the primary requirements document. Do not ignore, simplify, silently skip or arbitrarily remove any listed capability.

1. PRIMARY OBJECTIVE

Implement EVERY feature listed in the uploaded specification.

However, do not blindly rebuild features that already exist.

For every feature:

1. Inspect whether it already exists.
2. Determine whether it actually works.
3. Test its real behaviour.
4. Identify missing functionality, bugs, limitations and inconsistencies.
5. Repair existing implementations wherever possible.
6. Implement missing capabilities.
7. Test the implementation again.
8. Mark the feature complete only after successful verification.

Important distinction:

A feature is not implemented simply because:

- Its toolbar icon exists.
- Its menu item is visible.
- Its property panel exists.
- Clicking it produces a visual response.
- A placeholder or dummy interaction is present.

It must perform its actual intended functionality, update the document model, render correctly, persist correctly and work with related features.

2. PHASE 0 — COMPLETE PROJECT AUDIT

Before modifying any code, inspect the entire existing project.

Analyze:

- Application architecture.
- Framework and dependencies.
- Source-code structure.
- Canvas rendering technology.
- Scene graph and document model.
- Layer hierarchy.
- Selection engine.
- Coordinate and transformation systems.
- Pointer and keyboard event handling.
- Geometry and vector implementation.
- Auto Layout implementation.
- Component and instance architecture.
- Styling and properties engine.
- Prototype engine.
- Persistence and serialization.
- Undo/redo implementation.
- Import/export functionality.
- Existing tests and build configuration.

Do not make assumptions based on filenames or UI appearance. Read the actual implementation.

Generate:

"IMPLEMENTATION_AUDIT.md"

Include:

- Existing architecture.
- Existing feature inventory.
- Working features.
- Partially working features.
- Broken features.
- Missing features.
- Technical limitations.
- Root causes of major issues.
- Recommended implementation architecture.

3. PHASE 1 — FEATURE-BY-FEATURE VERIFICATION

Create:

"FEATURE_PARITY_MATRIX.md"

Use this structure:

ID| Feature| Existing Status| Functional Test| Issues Found| Action| Final Status

Use these statuses:

- IMPLEMENTED — fully working and verified.
- PARTIAL — some behaviour works, but functionality is incomplete.
- BROKEN — feature exists but does not work correctly.
- MISSING — not implemented.
- BLOCKED — requires a documented external dependency.
- VERIFIED — passed all relevant acceptance tests.

Audit every section and every individual checklist item in the uploaded specification.

Do not mark a feature VERIFIED based on code inspection alone. Perform functional testing.

For example:

Auto Layout

- Does it actually calculate child positions?
- Does changing text resize the parent?
- Does Hug Contents work?
- Does Fill Container work?
- Does padding work independently?
- Does wrapping work?
- Does nested Auto Layout work?
- Does resizing the parent recalculate children correctly?
- Does undo restore the previous layout?

Repeat this level of verification for every feature family.

4. PHASE 2 — IMPLEMENTATION ARCHITECTURE

Build or repair the underlying engines where necessary.

Maintain clear separation between:

1. Document Model Engine.
2. Scene Graph / Layer Engine.
3. Canvas Rendering Engine.
4. Geometry and Transformation Engine.
5. Selection and Hit Testing Engine.
6. Interaction and Event Engine.
7. Layout and Auto Layout Engine.
8. Typography and Text Engine.
9. Vector Editing Engine.
10. Styling and Effects Engine.
11. Component and Instance Engine.
12. Variables and Design Tokens Engine.
13. Prototype and Animation Engine.
14. Clipboard Engine.
15. Undo/Redo History Engine.
16. Asset Management Engine.
17. Persistence and Recovery Engine.
18. Export Engine.
19. Collaboration Engine, if applicable.
20. Automated Testing Engine.

Architecture requirements:

- Keep a single source of truth for document data.
- Separate persistent document state from temporary UI state.
- Use stable IDs for document entities.
- Maintain accurate parent/child relationships.
- Use consistent coordinate transformations.
- Preserve fractional geometry precision.
- Implement reliable hit testing.
- Avoid unnecessary full-canvas rerenders.
- Prevent duplicate event listeners.
- Prevent stale state and synchronization problems.
- Support nested objects and large documents.
- Preserve backward compatibility with existing project files.

Do not introduce unnecessary frameworks or dependencies.

5. PHASE 3 — IMPLEMENT ALL FEATURE CATEGORIES

Follow the complete uploaded specification without omitting categories.

Implement and verify:

A. Canvas and Workspace

- Pan, zoom, zoom-to-fit, zoom-to-selection.
- Canvas navigation.
- Guides, grids, rulers and overlays.
- Viewport and coordinate handling.
- Sections, frames and slices.

B. Drawing and Creation Tools

- Rectangle, ellipse, line, arrow, polygon and star.
- Pen and pencil.
- Vector editing.
- Bézier handles and path manipulation.
- Boolean operations.
- Text creation and editing.
- Image placement, replacement and cropping.

C. Selection and Transformation

- Single and multiple selection.
- Marquee selection.
- Nested selection.
- Move, resize, rotate and flip.
- Alignment and distribution.
- Smart guides and snapping.
- Nudge and keyboard interactions.

D. Layers and Hierarchy

- Layer tree.
- Groups and nested frames.
- Reordering and reparenting.
- Visibility and locking.
- Renaming.
- Parent/child relationships.
- Z-index and stacking.

E. Properties and Appearance

- Position and dimensions.
- Fills and gradients.
- Multiple strokes.
- Corner radius.
- Opacity and blend modes.
- Shadows and blur.
- Masks and clipping.
- Text styling and typography.

F. Frames and Responsive Layout

- Frames and constraints.
- Layout grids.
- Auto Layout.
- Horizontal and vertical layouts.
- Padding and spacing.
- Hug Contents.
- Fill Container.
- Fixed dimensions.
- Wrap and grid layouts where supported.
- Nested Auto Layout.
- Absolute positioning.
- Responsive resizing.

G. Components and Design Systems

- Main components.
- Instances.
- Nested components.
- Component sets.
- Variants.
- Component properties.
- Instance overrides.
- Reset and detach.
- Styles.
- Variables.
- Collections and modes.
- Reusable libraries.

H. Prototyping

- Connections and flows.
- Triggers and actions.
- Overlays.
- Navigation.
- Scrolling.
- Fixed and sticky elements.
- Smart Animate.
- Transitions.
- Interactive components.
- Variable-driven interactions.
- Preview and presentation.

I. Editing and Productivity

- Copy, cut and paste.
- Duplicate.
- Undo and redo.
- Keyboard shortcuts.
- Context menus.
- Multi-selection operations.
- Search and navigation.

J. Export and Developer Handoff

- PNG, JPG, SVG and PDF where supported.
- Multiple resolutions.
- Batch export.
- Slices.
- Asset export.
- Design inspection.
- Dimensions and spacing.
- Typography and style information.

K. Reliability and Advanced Behaviour

- Autosave.
- Document recovery.
- Serialization.
- Schema migrations.
- Large-document performance.
- Accessibility.
- Cross-platform keyboard support.
- Error handling.
- Visual regression testing.

Also implement the micro-interactions and detailed behaviours listed in every corresponding section of the master specification.

6. PHASE 4 — MICRO-INTERACTION VALIDATION

Every control must have appropriate:

- Default state.
- Hover state.
- Active state.
- Pressed state.
- Selected state.
- Disabled state.
- Focus state.
- Loading state when applicable.
- Tooltip.
- Keyboard support.
- Pointer interaction.
- Drag behaviour.
- Contextual feedback.
- Error handling.

Test every interaction, including:

- Single click.
- Double click.
- Right click.
- Pointer down.
- Pointer move.
- Pointer up.
- Drag and drop.
- Modifier keys.
- Keyboard shortcuts.
- Escape cancellation.
- Outside-click dismissal.
- Selection changes.
- Nested interaction behaviour.

Prevent accidental selection, stuck dragging, pointer capture leaks, incorrect focus and unexpected document modifications.

7. PHASE 5 — CROSS-FEATURE INTEGRATION TESTING

This phase is mandatory.

Features must work together, not merely in isolation.

Test scenarios:

1. Create a frame → add Auto Layout → add text → change text → verify resizing.
2. Create a component → create instances → change variants → verify overrides.
3. Create nested frames → apply constraints → resize parent → verify child positions.
4. Create vector shapes → apply Boolean operations → add fills and strokes → export SVG.
5. Add images → crop → apply masks → export PNG.
6. Create prototype connections → add overlays → add transitions → preview.
7. Change variables → verify every linked design property updates.
8. Group objects → apply transforms → ungroup → verify geometry.
9. Copy and paste nested components → verify references and hierarchy.
10. Perform multiple edits → undo → redo → save → reload → verify document integrity.

Add further integration tests wherever the specification requires them.

8. PHASE 6 — AUTOMATED QA AND VISUAL REGRESSION

Use the testing infrastructure already available in the project.

Create automated tests for:

- Document model.
- Geometry.
- Transformations.
- Selection.
- Layer hierarchy.
- Auto Layout.
- Constraints.
- Components.
- Variables.
- Typography.
- Vector operations.
- Styling and effects.
- Prototype interactions.
- Undo/redo.
- Import/export.
- Save and recovery.

Where browser-based testing is appropriate, use real browser interaction automation.

Capture screenshots for important workflows.

Compare:

- Expected object positions.
- Dimensions.
- Spacing.
- Layer hierarchy.
- Text rendering.
- Layout calculations.
- Exported results.

Do not rely exclusively on screenshots. Test the actual underlying document data and interaction results too.

Run existing tests before and after changes.

9. PHASE 7 — FIX, IMPLEMENT AND REPEAT

Use this continuous workflow:

AUDIT
↓
CLASSIFY
↓
REPRODUCE
↓
IDENTIFY ROOT CAUSE
↓
FIX OR IMPLEMENT
↓
RUN FUNCTIONAL TESTS
↓
RUN INTEGRATION TESTS
↓
RUN REGRESSION TESTS
↓
UPDATE FEATURE MATRIX
↓
NEXT FEATURE

If an implementation fails testing, return to root-cause analysis.

Do not move a failed feature into VERIFIED status.

10. NO FEATURE OMISSION POLICY

The objective is to make every capability in the uploaded specification available in the application.

Therefore:

- Do not skip difficult features.
- Do not replace real functionality with UI placeholders.
- Do not silently downgrade advanced behaviour.
- Do not remove working functionality.
- Do not claim that a feature is complete when only its visual controls exist.
- Do not ignore interactions between features.
- Do not mark untested features as verified.
- Do not stop after generating an audit report.
- Do not stop after implementing the basic canvas.
- Do not stop after the first successful build.

If a feature needs additional infrastructure, implement the required infrastructure where feasible.

If a feature genuinely depends on a backend, external service, licensing restriction or unsupported platform capability, document the dependency and provide the most complete working implementation possible without pretending it is fully equivalent.

Maintain a visible list of all outstanding work.

11. EXECUTION MANAGEMENT

Create these project documents:

1. "IMPLEMENTATION_AUDIT.md"
2. "FEATURE_PARITY_MATRIX.md"
3. "ARCHITECTURE.md"
4. "IMPLEMENTATION_ROADMAP.md"
5. "TESTING_REPORT.md"
6. "KNOWN_LIMITATIONS.md"
7. "CHANGELOG.md"

Update these documents throughout implementation.

Work in small, logically grouped changes.

After each phase:

- Run build.
- Run relevant tests.
- Resolve failures.
- Verify existing functionality.
- Update documentation.
- Commit changes if the existing repository workflow supports Git commits.

Never overwrite user work or perform destructive migrations without safeguards.

12. FINAL ACCEPTANCE CRITERIA

The project is complete only when:

1. Every feature in the uploaded specification has been audited.
2. Every implementable feature is implemented.
3. Existing features have been functionally verified.
4. Broken features have been repaired.
5. Missing features have been added.
6. Cross-feature integration tests pass.
7. Undo/redo and persistence work reliably.
8. No critical regressions remain.
9. The application builds and launches successfully.
10. The final feature matrix accurately reflects actual test results.
11. All remaining limitations are explicitly documented.

Provide a final report containing:

- Total features audited.
- Fully implemented and verified.
- Existing features repaired.
- New features implemented.
- Partially implemented.
- Blocked features and reasons.
- Tests executed and results.
- Known limitations.
- Remaining tasks.

Do not report 100% feature parity unless every applicable requirement has passed its acceptance tests.

---

EXECUTION COMMAND

Start immediately.

First, inspect the uploaded "FIGMA_CANVAS_COMPLETE_FEATURE_SPEC.md" and the entire existing project.

Then execute Phase 0 and Phase 1.

Do not stop after producing the audit and roadmap. Continue into implementation, testing, fixing and verification.

Work autonomously through the phases in dependency order. If the available context or execution budget is insufficient, preserve your progress in the project documents and continue from the next unfinished item in subsequent execution sessions.

FINAL GOAL: A complete, reliable, professional-grade Figma-inspired design editor in which every specified canvas feature is genuinely available and functionally verified.