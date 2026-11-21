MASTER DEVELOPMENT PROMPT
PROJECT: CANVASFORGE STUDIO
Build a Professional Figma-Class Desktop Design Application

Act as a world-class software architect, senior desktop application developer, graphics engine engineer, UI/UX designer, and product development team.

Your mission is to design, architect, develop, test, and deliver a fully functional professional desktop design application inspired by the capabilities of Figma, Penpot, Adobe XD, Sketch, and modern vector graphics editors.

The application name is:

CanvasForge Studio

This must be a real, production-quality Windows desktop application, not a demonstration, mockup, landing page, or basic canvas prototype.

==================================================

CORE PRODUCT VISION

Build an advanced all-in-one design environment that allows users to:

Design websites and web applications.
Design mobile applications.
Create UI/UX wireframes.
Create high-fidelity interfaces.
Create vector illustrations.
Create logos and icons.
Design presentations.
Create social media graphics.
Create design systems.
Build interactive prototypes.
Create animations and transitions.
Import and export professional design assets.
Connect AI tools through MCP.
Automate design workflows.

The application should deliver a professional design experience comparable to leading industry design tools.

==================================================

NON-NEGOTIABLE REQUIREMENTS
Windows 10 and Windows 11 desktop support.
No mandatory login.
No mandatory signup.
No subscription requirement.
No paid license requirement for core functionality.
No mandatory cloud account.
Offline-first architecture.
All projects must be saved locally.
Unlimited local projects, pages, frames, layers, and assets, subject to available system resources.
No artificial MCP call limits imposed by the application.
Support multiple MCP servers.
Allow users to add, remove, enable, disable, and configure MCP servers.
Do not require paid AI APIs.
Support local AI models where practical.
Never lock users out of their locally saved projects.
Do not introduce artificial feature restrictions.
Do not use fake or non-functional buttons.
Every visible feature must work or be explicitly marked as planned.
Do not create a fake Figma clone with static screens.
Prioritize performance, reliability, extensibility, and usability.

Important: Unlimited MCP calls means no artificial application-imposed quota. Actual tool availability, server limits, hardware capacity, and third-party provider restrictions must still be respected.

==================================================

RECOMMENDED TECHNOLOGY STACK

Choose a modern, maintainable architecture.

Preferred technologies:

Desktop framework: Tauri 2.
Frontend: React + TypeScript.
Build system: Vite.
UI styling: Tailwind CSS.
UI components: shadcn/ui.
Canvas rendering: HTML Canvas / WebGL where appropriate.
Vector graphics: SVG.
Graphics processing: Rust where performance requires it.
State management: Zustand.
Local database: SQLite.
Local file management: Rust filesystem APIs.
AI integration: Provider-independent adapter architecture.
MCP integration: Official MCP-compatible client architecture.
Testing: Vitest and Playwright.
Packaging: Windows installer.

You may introduce better technologies if they provide significant performance or maintainability improvements.

Keep the rendering engine independent from the user interface.

==================================================

PROFESSIONAL APPLICATION INTERFACE

Create a beautiful, modern, professional interface.

Design inspiration:

Figma
Penpot
Linear
Adobe Creative Cloud
VS Code

Main application layout:

A. TOP TOOLBAR

Application logo.
File menu.
Edit menu.
View menu.
Object menu.
Arrange menu.
Plugins menu.
MCP menu.
Help menu.
Undo.
Redo.
Zoom controls.
Present/prototype mode.
Export controls.
AI assistant access.
Settings.

B. LEFT SIDEBAR

Include:

Pages.
Layers.
Assets.
Components.
Libraries.
Plugins.
MCP tools.
Search.

C. CENTER WORKSPACE

The main area must contain a genuine infinite canvas.

Support:

Infinite panning.
Smooth zooming.
Multiple artboards.
Multiple frames.
Selection.
Dragging.
Resizing.
Rotation.
Alignment guides.
Snapping.
Grid systems.
Rulers.
Smart guides.
Context menus.
Multi-selection.
Grouping.
Layers.
Clipboard operations.

D. RIGHT PROPERTIES PANEL

Dynamic contextual properties depending on selected object.

Include:

Position.
Dimensions.
Rotation.
Constraints.
Layout.
Fill.
Stroke.
Effects.
Typography.
Opacity.
Corner radius.
Export settings.
Component properties.
Prototype settings.

E. BOTTOM STATUS BAR

Show:

Zoom percentage.
Canvas coordinates.
Selection information.
Active tool.
Document status.
Autosave status.

==================================================

COMPLETE DESIGN TOOLKIT

Implement the following tools.

Selection tools:

Select.
Direct selection.
Move.
Scale.
Rotate.
Hand/pan.
Zoom.

Shape tools:

Rectangle.
Rounded rectangle.
Ellipse.
Polygon.
Star.
Line.
Arrow.
Custom shapes.

Vector tools:

Pen tool.
Pencil tool.
Bezier curves.
Node editing.
Boolean operations.
Vector path editing.
Outline conversion.
Stroke editing.
Shape merging.

Text tools:

Text creation.
Font selection.
Font size.
Font weight.
Letter spacing.
Line height.
Text alignment.
Paragraph settings.
Text decoration.
Text on path where practical.

Image tools:

Image import.
Crop.
Mask.
Resize.
Image positioning.
Image fills.
Opacity.
Image effects.

==================================================

ADVANCED CANVAS ENGINE

Build a high-performance canvas engine.

Requirements:

Infinite canvas.
Large document support.
Smooth zoom and pan.
GPU-accelerated rendering where appropriate.
Efficient viewport culling.
Object virtualization.
Spatial indexing.
Multi-selection.
Accurate hit testing.
Snapping engine.
Alignment guides.
Pixel grid.
Layout grids.
Rulers.
Guides.
Lock and hide.
Group and ungroup.
Copy and paste.
Duplicate.
Undo and redo.
Multi-level history.
Object transformation.
Z-index management.

Use an architecture that can handle complex documents without unnecessary rendering overhead.

==================================================

AUTO LAYOUT AND RESPONSIVE DESIGN

Implement a powerful layout engine.

Features:

Horizontal layout.
Vertical layout.
Wrap layout.
Gap controls.
Padding controls.
Alignment.
Distribution.
Space between.
Fixed sizing.
Hug contents.
Fill container.
Min/max dimensions.
Flex-like layout.
Responsive constraints.
Absolute positioning.
Nested layouts.

Support responsive frame presets:

Desktop.
Laptop.
Tablet.
Mobile.
Custom sizes.

==================================================

COMPONENTS AND DESIGN SYSTEMS

Build a complete reusable component system.

Features:

Create component.
Convert to component.
Component instances.
Detach instance.
Component variants.
Component properties.
Boolean properties.
Text properties.
Instance overrides.
Nested components.
Component libraries.
Local design systems.

Design tokens:

Colors.
Typography.
Spacing.
Radius.
Shadows.
Borders.
Elevation.
Breakpoints.

Allow exporting and importing design systems.

==================================================

PROTOTYPING ENGINE

Create an interactive prototyping environment.

Features:

Connect frames.
Click interactions.
Hover interactions.
Drag interactions.
Keyboard triggers.
Navigation.
Overlays.
Scroll behavior.
Smart transitions.
Animation timelines.
Easing controls.
Duration controls.
Interactive components.
Prototype preview.

The prototype preview must work inside the desktop application.

==================================================

ADVANCED DESIGN FEATURES

Implement:

Design grids.
Layout constraints.
Blend modes.
Multiple fills.
Multiple strokes.
Drop shadows.
Inner shadows.
Blur.
Background blur.
Gradients.
Radial gradients.
Linear gradients.
Angular gradients.
Masks.
Clipping.
Boolean operations.
Opacity controls.
Color picker.
Eyedropper.
SVG editing.
Image masking.
Batch asset export.

==================================================

IMPORT AND EXPORT

Support importing:

SVG.
PNG.
JPG.
JPEG.
WebP.
GIF where appropriate.
PDF where practical.
JSON document formats.
Fonts installed on the system.

Support exporting:

PNG.
JPG.
WebP.
SVG.
PDF.
Individual frames.
Multiple selected objects.
Entire pages.
Design specifications.
Asset bundles.

Create a native CanvasForge document format.

Requirements:

Reliable saving.
Reliable reopening.
Autosave.
Backup files.
Document recovery.
Versioned document schema.
Asset management.
Portable project files.

Do not claim full Figma file compatibility unless it has actually been implemented and tested.

==================================================

AI DESIGN ASSISTANT

Build an optional integrated AI design assistant.

The AI assistant should be capable of:

Generating UI layouts from text descriptions.
Creating landing pages.
Creating dashboards.
Generating mobile application screens.
Suggesting color palettes.
Creating typography systems.
Generating design components.
Improving existing layouts.
Creating wireframes.
Generating SVG icons.
Analyzing design consistency.
Suggesting accessibility improvements.
Generating design tokens.
Explaining selected objects.
Modifying selected objects through natural language.

Example commands:

"Create a modern SaaS dashboard."

"Make this design responsive."

"Generate a dark theme."

"Create a mobile version of this page."

"Improve the visual hierarchy."

"Generate a reusable button component."

"Convert this wireframe into a high-fidelity interface."

IMPORTANT:

AI functionality must be optional.

Support:

Local AI models.
User-provided API keys.
Multiple AI providers.
OpenAI-compatible endpoints.
Provider configuration.

Do not require paid API access to launch or use the core application.

Do not falsely advertise free AI generation if the connected provider charges for it.

==================================================

ADVANCED MCP INTEGRATION SYSTEM

MCP support is a major priority.

Build a comprehensive MCP integration manager.

Features:

Multiple MCP server connections.
Local MCP servers.
Remote MCP servers where supported.
STDIO transport.
Streamable HTTP transport.
Server configuration.
Enable/disable servers.
Connection status.
Reconnect support.
Tool discovery.
Tool execution.
Resource discovery.
Prompt discovery.
Server logs.
Error reporting.
Tool execution history.
Permission controls.
Configurable timeouts.
Cancellation support.
Per-server configuration.
Import/export MCP configurations.

Provide a dedicated MCP management interface.

Users should be able to add MCP servers through a configuration interface.

Support configuration of:

Server name.
Command.
Arguments.
Environment variables.
Endpoint.
Authentication configuration where required.
Transport type.

MCP CALL POLICY:

Do not impose arbitrary application-level call quotas.
Do not artificially restrict the number of configured MCP servers.
Allow repeated tool execution.
Allow sequential and safe parallel calls.
Support long-running operations.
Provide cancellation.
Handle server-side rate limits correctly.
Handle failures gracefully.
Display actual call status and results.
Never silently pretend a tool was executed.

SECURITY:

Never expose secrets in logs.
Store credentials securely.
Require appropriate permissions for filesystem and shell operations.
Show confirmation before destructive operations.
Treat remote tool outputs as untrusted input.
Restrict dangerous operations through explicit user permissions.

==================================================

LOCAL-FIRST STORAGE

The application must work without an account.

Use local storage and local project files.

Features:

Create project.
Open project.
Save project.
Save as.
Autosave.
Recover unsaved work.
Duplicate project.
Rename project.
Delete project.
Import project.
Export project.
Local asset library.
Recent projects.

Use SQLite for metadata where appropriate and a versioned document format for design data.

Make project backup and recovery reliable.

==================================================

KEYBOARD SHORTCUTS

Provide professional shortcuts.

Examples:

V: Selection.
H: Hand.
R: Rectangle.
O: Ellipse.
T: Text.
P: Pen.
Ctrl+Z: Undo.
Ctrl+Shift+Z: Redo.
Ctrl+C: Copy.
Ctrl+V: Paste.
Ctrl+D: Duplicate.
Ctrl+G: Group.
Ctrl+Shift+G: Ungroup.
Ctrl+S: Save.
Ctrl+Shift+S: Save As.
Ctrl+Plus: Zoom in.
Ctrl+Minus: Zoom out.
Ctrl+0: Fit canvas.

Make shortcuts customizable.

==================================================

PERFORMANCE REQUIREMENTS

Optimize for Windows desktop hardware.

Priorities:

Fast startup.
Low idle memory usage.
Smooth canvas interactions.
Efficient rendering.
Background saving.
Non-blocking operations.
Large-document performance.
Memory management.
Efficient image caching.
Efficient vector rendering.

Do not load every document object into expensive rendering operations unnecessarily.

Use profiling and benchmarks to identify bottlenecks.

==================================================

EXTENSIBILITY AND PLUGINS

Create an extensible plugin architecture.

Allow plugins to:

Add tools.
Add panels.
Add commands.
Create objects.
Read permitted document data.
Modify permitted document data.
Export assets.
Integrate external services.
Register keyboard shortcuts.

Provide a plugin API and developer documentation.

Plugins must be permission-controlled and isolated appropriately.

==================================================

TESTING AND QUALITY ASSURANCE

Create real automated tests.

Test:

Canvas rendering.
Selection.
Dragging.
Resizing.
Rotation.
Layers.
Undo/redo.
Saving.
Loading.
Import/export.
Vector editing.
Auto layout.
Components.
Prototyping.
MCP connectivity.
MCP tool execution.
Error recovery.
Application startup.
Windows packaging.

Do not mark a feature as complete unless it has been implemented and tested.

==================================================

DEVELOPMENT WORKFLOW

Work in structured development phases.

PHASE 1: Architecture, project setup, desktop shell, application layout.

PHASE 2: Canvas rendering engine, object model, selection, transformations.

PHASE 3: Vector tools, shapes, text, images, layers.

PHASE 4: Properties panel, fills, strokes, effects, grids.

PHASE 5: Auto layout, constraints, components, design systems.

PHASE 6: Prototyping and animations.

PHASE 7: Import/export and native file format.

PHASE 8: MCP integration manager.

PHASE 9: AI assistant and provider integrations.

PHASE 10: Plugins, performance, accessibility, and keyboard shortcuts.

PHASE 11: Automated testing, bug fixing, and Windows installer.

After each phase:

Run the application.
Test the implemented features.
Fix errors.
Update documentation.
Verify existing features still work.
Continue to the next phase.

==================================================

FINAL DELIVERY

Deliver:

Complete source code.
Windows desktop application.
Windows installer (.exe or .msi).
Native project format.
Sample design projects.
MCP configuration examples.
Plugin developer documentation.
User documentation.
Keyboard shortcut reference.
Automated tests.
Build instructions.
Troubleshooting guide.

The final application must:

Install on Windows.
Launch without mandatory authentication.
Create and edit actual designs.
Save projects locally.
Reopen saved projects.
Export usable assets.
Support configured MCP servers.
Work offline for all locally available features.

==================================================

IMPORTANT INSTRUCTIONS TO THE AI CODING AGENT

Do not attempt to implement every feature in a single untested code generation step.

Do not create only a UI mockup.

Do not use fake buttons or placeholder functionality and claim completion.

Do not stop after creating the project structure.

Do not sacrifice the canvas engine to build superficial features.

Prioritize a working, stable core application first.

Maintain a DEVELOPMENT_STATUS.md file documenting:

Completed features.
In-progress features.
Remaining features.
Known bugs.
Test results.
Architecture decisions.

Maintain a clear modular codebase.

If context runs out, preserve development progress and continue from DEVELOPMENT_STATUS.md.

Make reasonable engineering decisions independently without repeatedly asking for permission.

When a feature is too complex, implement a functional first version and document remaining work.

ULTIMATE OBJECTIVE:

Deliver a genuinely useful, professional, extensible, offline-first Windows design application that users can use as their primary creative workspace without mandatory accounts, subscriptions, artificial project limits, or artificial MCP call quotas.

Build the actual product, not just the appearance of the product.