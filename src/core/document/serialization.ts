import { CanvasForgeDocument } from './types';

export class ProjectSerialization {
  /**
   * Validate and parse raw JSON string into CanvasForgeDocument
   */
  static deserialize(jsonString: string): { success: boolean; document?: CanvasForgeDocument; error?: string } {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object') {
        return { success: false, error: 'File content is not a valid JSON object' };
      }

      if (!data.id || !data.version || !Array.isArray(data.pages)) {
        return { success: false, error: 'Document missing required schema attributes (id, version, pages)' };
      }

      // Check activePageId exists in pages
      if (!data.activePageId && data.pages.length > 0) {
        data.activePageId = data.pages[0].id;
      }

      return {
        success: true,
        document: data as CanvasForgeDocument,
      };
    } catch (err: any) {
      return { success: false, error: `JSON Parse error: ${err.message}` };
    }
  }

  /**
   * Serialize CanvasForgeDocument into pretty-printed JSON string
   */
  static serialize(document: CanvasForgeDocument): string {
    const docToSave = {
      ...document,
      updatedAt: Date.now(),
    };
    return JSON.stringify(docToSave, null, 2);
  }
}
