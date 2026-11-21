CANVASFORGE STUDIO
MASTER DEVELOPMENT EXECUTION PLAN

Google Antigravity must follow this document throughout the development of CanvasForge Studio.

INITIAL INSTRUCTIONS

Before writing code:

Read 01_MASTER_PROMPT.md completely.
Read 03_PROJECT_REQUIREMENTS.md.
Inspect the existing project directory.
Understand the complete product vision.
Create a technical architecture document.
Create a detailed implementation roadmap.
Identify technical risks.
Select the appropriate technologies.
Create DEVELOPMENT_STATUS.md.
Begin implementation only after establishing the architecture.

IMPORTANT: The project must be developed inside the current CANVASFORGE STUDIO directory. Do not create unrelated projects elsewhere.

PHASE 1 — APPLICATION FOUNDATION

Build:

Windows desktop application.
Professional application shell.
Main menu.
Top toolbar.
Left sidebar.
Right properties panel.
Bottom status bar.
Dark and light themes.
Basic infinite canvas.
Project creation.
Local project saving.
Project opening.
Autosave foundation.

Acceptance criteria: The application launches, creates projects, saves them, and reopens them successfully.

PHASE 2 — CORE CANVAS ENGINE

Build:

Infinite canvas.
Zoom and pan.
Selection.
Multi-selection.
Object dragging.
Resizing.
Rotation.
Snapping.
Alignment guides.
Rulers.
Grid.
Layers.
Grouping.
Ungrouping.
Duplicate.
Clipboard.
Undo and redo.

Acceptance criteria: Users can create, select, manipulate, organize, and save actual design objects.

PHASE 3 — DESIGN TOOLS

Build:

Rectangle.
Ellipse.
Line.
Polygon.
Star.
Arrow.
Pen tool.
Pencil tool.
Bezier curves.
Vector nodes.
Text tool.
Image import.
Image cropping.
Image masking.
SVG support.

Acceptance criteria: Users can create and edit real vector and raster design elements.

PHASE 4 — DESIGN PROPERTIES

Build:

Fill.
Solid colors.
Gradients.
Stroke.
Borders.
Corner radius.
Opacity.
Shadows.
Blur.
Typography.
Text alignment.
Letter spacing.
Line height.
Blend modes.

Acceptance criteria: Every selected object exposes editable contextual properties.

PHASE 5 — AUTO LAYOUT AND RESPONSIVE DESIGN

Build:

Horizontal layouts.
Vertical layouts.
Wrapping.
Gap.
Padding.
Alignment.
Distribution.
Fixed sizing.
Hug contents.
Fill container.
Min/max dimensions.
Responsive constraints.
Device frame presets.

Acceptance criteria: Nested layouts update correctly when their contents or dimensions change.

PHASE 6 — COMPONENTS AND DESIGN SYSTEMS

Build:

Components.
Component instances.
Component variants.
Nested components.
Text properties.
Boolean properties.
Component overrides.
Color tokens.
Typography tokens.
Spacing tokens.
Design libraries.

Acceptance criteria: Editing a component updates its linked instances according to the component override rules.

PHASE 7 — PROTOTYPING

Build:

Frame connections.
Click triggers.
Hover triggers.
Drag triggers.
Navigation.
Overlays.
Transitions.
Animation durations.
Easing.
Interactive components.
Prototype preview.

Acceptance criteria: Users can create and test interactive prototypes within the application.

PHASE 8 — IMPORT AND EXPORT

Build:

PNG export.
JPG export.
WebP export.
SVG export.
PDF export.
Frame export.
Batch export.
Project import.
Project export.
Asset management.
Document recovery.

Acceptance criteria: Exported assets open correctly in external applications and saved projects retain their content.

PHASE 9 — MCP COMMAND CENTER

Build:

MCP server management.
Multiple server connections.
Local STDIO connections.
Streamable HTTP connections.
Server configuration.
Tool discovery.
Resource discovery.
Prompt discovery.
Tool execution.
Execution history.
Server logs.
Connection monitoring.
Timeouts.
Cancellation.
Permission management.

Acceptance criteria: Users can configure MCP servers, discover tools, execute tools, inspect results, and handle errors.

No artificial application-level MCP call quotas.

Respect server-side and provider-side limits.

PHASE 10 — AI DESIGN ASSISTANT

Build:

Natural language design generation.
UI generation.
Wireframe generation.
Layout improvement.
Color palette generation.
Responsive design assistance.
Design system generation.
SVG generation.
Design analysis.
Natural language editing.

Support optional local AI models and configurable external providers.

Acceptance criteria: AI can perform real document operations through supported application commands, with user permission and a reliable undo history.

PHASE 11 — PLUGIN SYSTEM

Build:

Plugin management.
Plugin installation.
Plugin permissions.
Plugin API.
Custom tools.
Custom panels.
Custom commands.
Plugin documentation.

Acceptance criteria: A sample plugin can be installed, enabled, used, and disabled successfully.

PHASE 12 — ADVANCED FEATURES

Investigate and implement:

Design-to-code.
HTML/CSS export.
React component export.
Accessibility analysis.
Design inspection.
Asset optimization.
Advanced typography.
Advanced vector operations.
Advanced animations.
Batch operations.
PHASE 13 — QUALITY ASSURANCE

Perform:

Functional testing.
UI testing.
Performance testing.
Memory testing.
File recovery testing.
MCP testing.
Import/export testing.
Windows compatibility testing.
Security review.

Fix all critical and high-priority bugs.

PHASE 14 — FINAL DELIVERY

Produce:

Complete source code.
Windows installer.
Portable build if practical.
Documentation.
Sample projects.
MCP examples.
Plugin documentation.
Keyboard shortcut guide.
Troubleshooting documentation.

Verify the installer on Windows.

DEVELOPMENT RULES
Never replace working functionality with mockups.
Never mark an unfinished feature as complete.
Never leave fake buttons.
Never silently ignore errors.
Never sacrifice existing features when adding new ones.
Keep the application modular.
Test after every development phase.
Update DEVELOPMENT_STATUS.md.
Document major technical decisions.
Maintain backward compatibility for project files.
Keep core functionality independent of paid services.
Never impose artificial project or MCP execution quotas.
CONTEXT MANAGEMENT

If the AI agent reaches a context limit:

Save all current code.
Update DEVELOPMENT_STATUS.md.
Record unfinished work.
Record current errors.
Record the next implementation task.
Preserve the existing architecture.
Resume from the last verified checkpoint.

Do not restart the project from scratch.

FINAL OBJECTIVE

Build CanvasForge Studio into a stable, professional, feature-rich Windows desktop design platform that can serve as a serious alternative to Figma for local design workflows.