import { describe, it, expect } from 'vitest';
import { ProjectSerialization } from '../src/core/document/serialization';
import { createDefaultProject } from '../src/core/document/defaultProject';

describe('ProjectSerialization', () => {
  it('serializes and deserializes a CanvasForge document without loss', () => {
    const initialDoc = createDefaultProject('Test Project Alpha');
    const serialized = ProjectSerialization.serialize(initialDoc);

    expect(typeof serialized).toBe('string');
    expect(serialized).toContain('Test Project Alpha');

    const result = ProjectSerialization.deserialize(serialized);
    expect(result.success).toBe(true);
    expect(result.document).toBeDefined();
    expect(result.document?.name).toBe('Test Project Alpha');
    expect(result.document?.pages.length).toBe(1);
    expect(result.document?.pages[0].nodes.length).toBe(2);
  });

  it('fails gracefully on invalid JSON', () => {
    const result = ProjectSerialization.deserialize('{ invalid json content ...');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('fails gracefully on non-schema JSON object', () => {
    const result = ProjectSerialization.deserialize(JSON.stringify({ someRandomKey: 123 }));
    expect(result.success).toBe(false);
    expect(result.error).toContain('missing required schema attributes');
  });
});
