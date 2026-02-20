import { Conversation, ActionItem, Person, Briefing } from '../types';
import { db } from './DatabaseService';
import { useConversationStore } from '../store/conversationStore';
import { useSettingsStore } from '../store/settingsStore';

interface SyncResult {
  uploaded: number;
  downloaded: number;
  conflicts: number;
  briefingReady: boolean;
  error?: string;
}

interface SyncQueueItem {
  id: string;
  entity_type: string;
  entity_id: string;
  operation: string;
  payload: string | null;
  created_at: number;
  synced_at: number | null;
}

class SyncEngine {
  private apiBaseUrl = 'https://d95up4ya60.execute-api.us-east-1.amazonaws.com/v1';
  private authToken: string | null = null;
  private isSyncing = false;
  private syncInterval: ReturnType<typeof setInterval> | null = null;

  setAuthToken(token: string): void {
    this.authToken = token;
  }

  async startPeriodicSync(intervalMs: number = 15 * 60 * 1000): Promise<void> {
    this.stopPeriodicSync();
    this.syncInterval = setInterval(() => {
      const { cloudSyncEnabled } = useSettingsStore.getState();
      if (cloudSyncEnabled) {
        this.sync();
      }
    }, intervalMs);
  }

  stopPeriodicSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async sync(): Promise<SyncResult> {
    if (this.isSyncing) {
      return { uploaded: 0, downloaded: 0, conflicts: 0, briefingReady: false, error: 'Sync already in progress' };
    }

    const { cloudSyncEnabled } = useSettingsStore.getState();
    if (!cloudSyncEnabled) {
      return { uploaded: 0, downloaded: 0, conflicts: 0, briefingReady: false, error: 'Cloud sync is disabled' };
    }

    this.isSyncing = true;

    try {
      const pendingItems: SyncQueueItem[] = await db.getPendingSyncItems();

      const changes = pendingItems.map((item) => ({
        entityType: item.entity_type,
        entityId: item.entity_id,
        operation: item.operation,
        payload: item.payload ? JSON.parse(item.payload) : null,
        timestamp: item.created_at,
      }));

      const response = await this.apiRequest<{
        applied: number;
        conflicts: Array<{ entityType: string; entityId: string; serverVersion: any }>;
        updates: Array<{ entityType: string; operation: string; data: any }>;
        briefing?: Briefing;
      }>('POST', '/sync', { changes });

      let downloaded = 0;
      const store = useConversationStore.getState();

      for (const update of response.updates) {
        try {
          await this.applyServerUpdate(update, store);
          downloaded++;
        } catch {
          // skip individual failed updates
        }
      }

      for (const conflict of response.conflicts) {
        try {
          await this.resolveConflict(conflict, store);
        } catch {
          // skip individual failed conflict resolutions
        }
      }

      if (pendingItems.length > 0) {
        await db.markSynced(pendingItems.map((i) => i.id));
      }

      if (response.briefing) {
        await db.insertBriefing(response.briefing);
        store.setBriefing(response.briefing);
      }

      return {
        uploaded: response.applied,
        downloaded,
        conflicts: response.conflicts.length,
        briefingReady: !!response.briefing,
      };
    } catch (err: any) {
      return {
        uploaded: 0,
        downloaded: 0,
        conflicts: 0,
        briefingReady: false,
        error: err?.message ?? 'Sync failed',
      };
    } finally {
      this.isSyncing = false;
    }
  }

  async triggerBriefingGeneration(): Promise<{ executionId: string }> {
    return this.apiRequest('POST', '/briefing/generate');
  }

  async fetchBriefing(date?: string): Promise<Briefing | null> {
    try {
      const path = date ? `/briefing/${date}` : '/briefing/today';
      return await this.apiRequest<Briefing>('GET', path);
    } catch {
      return null;
    }
  }

  async fetchProfile(): Promise<any> {
    return this.apiRequest('GET', '/user/profile');
  }

  async updatePreferences(prefs: Record<string, any>): Promise<void> {
    await this.apiRequest('PATCH', '/user/preferences', prefs);
  }

  async registerDeviceToken(platform: string, token: string, deviceId: string): Promise<void> {
    await this.apiRequest('POST', '/user/device-token', { platform, token, deviceId });
  }

  async requestExport(format: string, includeTranscripts: boolean): Promise<{ exportId: string }> {
    return this.apiRequest('POST', '/export/request', { format, includeTranscripts });
  }

  async checkExport(exportId: string): Promise<{ status: string; downloadUrl?: string }> {
    return this.apiRequest('GET', `/export/${exportId}`);
  }

  async deleteAllCloudData(): Promise<void> {
    await this.apiRequest('DELETE', '/data/all');
  }

  private async apiRequest<T>(method: string, path: string, body?: any): Promise<T> {
    if (!this.authToken) {
      throw new Error('No auth token set');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    try {
      const options: RequestInit = {
        method,
        headers: {
          Authorization: `Bearer ${this.authToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      };

      if (body && method !== 'GET' && method !== 'HEAD') {
        options.body = JSON.stringify(body);
      }

      const res = await fetch(`${this.apiBaseUrl}${path}`, options);

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`API ${method} ${path} failed (${res.status}): ${text}`);
      }

      if (res.status === 204) {
        return undefined as unknown as T;
      }

      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  private async applyServerUpdate(
    update: { entityType: string; operation: string; data: any },
    store: ReturnType<typeof useConversationStore.getState>,
  ): Promise<void> {
    const { entityType, operation, data } = update;

    if (operation === 'delete') {
      if (entityType === 'conversation' && data?.id) {
        await db.deleteConversationCascade(data.id);
        store.updateConversation(data.id, { status: 'deleted' });
      }
      return;
    }

    switch (entityType) {
      case 'conversation': {
        const conv = data as Conversation;
        await db.insertConversation(conv);
        store.addConversation(conv);
        break;
      }
      case 'action_item': {
        const item = data as ActionItem;
        await db.insertActionItem(item);
        store.addActionItem(item);
        break;
      }
      case 'person': {
        const person = data as Person;
        await db.insertPerson(person);
        store.addPerson(person);
        break;
      }
      case 'briefing': {
        const briefing = data as Briefing;
        await db.insertBriefing(briefing);
        store.setBriefing(briefing);
        break;
      }
    }
  }

  private async resolveConflict(
    conflict: { entityType: string; entityId: string; serverVersion: any },
    store: ReturnType<typeof useConversationStore.getState>,
  ): Promise<void> {
    const { entityType, serverVersion } = conflict;

    switch (entityType) {
      case 'conversation': {
        const conv = serverVersion as Conversation;
        await db.insertConversation(conv);
        store.updateConversation(conv.id, conv);
        break;
      }
      case 'action_item': {
        const item = serverVersion as ActionItem;
        await db.insertActionItem(item);
        store.updateActionItem(item.id, item);
        break;
      }
      case 'person': {
        const person = serverVersion as Person;
        await db.insertPerson(person);
        store.updatePerson(person.id, person);
        break;
      }
      case 'briefing': {
        const briefing = serverVersion as Briefing;
        await db.insertBriefing(briefing);
        store.setBriefing(briefing);
        break;
      }
    }
  }
}

export const syncEngine = new SyncEngine();
