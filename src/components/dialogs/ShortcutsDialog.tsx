import React from 'react';
import { X } from 'lucide-react';

interface ShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'V', desc: 'Select Tool' },
    { key: 'H', desc: 'Hand / Pan Canvas' },
    { key: 'R', desc: 'Rectangle Tool' },
    { key: 'O', desc: 'Ellipse Tool' },
    { key: 'T', desc: 'Text Tool' },
    { key: 'F', desc: 'Frame / Artboard Tool' },
    { key: 'L', desc: 'Line Tool' },
    { key: 'P', desc: 'Pen / Vector Tool' },
    { key: 'Ctrl + G', desc: 'Group Selection' },
    { key: 'Ctrl + Shift + G', desc: 'Ungroup' },
    { key: 'Ctrl + D', desc: 'Duplicate' },
    { key: 'Ctrl + C', desc: 'Copy' },
    { key: 'Ctrl + X', desc: 'Cut' },
    { key: 'Ctrl + V', desc: 'Paste' },
    { key: 'Ctrl + ]', desc: 'Bring Forward' },
    { key: 'Ctrl + [', desc: 'Send Backward' },
    { key: 'Ctrl + R', desc: 'Toggle Rulers' },
    { key: 'Ctrl + Z', desc: 'Undo' },
    { key: 'Ctrl + Y', desc: 'Redo' },
    { key: 'Ctrl + S', desc: 'Save Project' },
    { key: 'Ctrl + Shift + S', desc: 'Save As' },
    { key: 'Ctrl + +', desc: 'Zoom In' },
    { key: 'Ctrl + -', desc: 'Zoom Out' },
    { key: 'Ctrl + 0', desc: 'Reset Canvas View' },
    { key: 'Shift + Drag Handle', desc: 'Lock Aspect Ratio on Resize' },
    { key: 'Alt + Drag Handle', desc: 'Resize from Center' },
    { key: 'Shift + Rotate', desc: 'Snap Rotation to 15° Increments' },
    { key: 'Arrow Keys', desc: 'Nudge Selection by 1px' },
    { key: 'Shift + Arrow Keys', desc: 'Nudge Selection by 10px' },
    { key: 'Double Click', desc: 'Drill Down Frame / Edit Text' },
    { key: 'Delete / Backspace', desc: 'Delete Selected' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-ui-panel border border-ui-border rounded-lg shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-ui-border">
          <h3 className="font-semibold text-sm text-ui-text">Keyboard & Interaction Shortcuts</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 max-h-[460px] overflow-y-auto flex flex-col gap-1.5">
          {shortcuts.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-ui-border/40">
              <span className="text-ui-muted">{s.desc}</span>
              <kbd className="px-2 py-0.5 bg-ui-bg border border-ui-border rounded text-[11px] font-mono text-ui-text">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-ui-border flex justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-ui-accent hover:bg-ui-accent-hover text-white rounded text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
