import { eq } from "drizzle-orm";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import type { RealtimeEventMap, RealtimeEventName } from "./realtime.types";

export interface RealtimeClient {
  id: string;
  userId: string;
  send: <K extends RealtimeEventName>(
    event: K,
    data: RealtimeEventMap[K],
  ) => Promise<void> | void;
  close: () => void;
}

class RealtimeHub {
  private clientsByUser = new Map<string, Set<RealtimeClient>>();
  private shuttingDown = false;

  isShuttingDown(): boolean {
    return this.shuttingDown;
  }

  register(client: RealtimeClient): () => void {
    if (this.shuttingDown) {
      try {
        client.close();
      } catch {
        // Ignore already closed stream
      }
      return () => {};
    }

    let userClients = this.clientsByUser.get(client.userId);
    if (!userClients) {
      userClients = new Set();
      this.clientsByUser.set(client.userId, userClients);
    }
    userClients.add(client);

    return () => {
      const existing = this.clientsByUser.get(client.userId);
      if (!existing) return;
      existing.delete(client);
      if (existing.size === 0) {
        this.clientsByUser.delete(client.userId);
      }
    };
  }

  getConnectedUserCount(): number {
    return this.clientsByUser.size;
  }

  getUserConnectionCount(userId: string): number {
    return this.clientsByUser.get(userId)?.size ?? 0;
  }

  disconnectUser(userId: string): void {
    const userClients = this.clientsByUser.get(userId);
    if (!userClients) return;
    for (const client of Array.from(userClients)) {
      try {
        client.close();
      } catch {
        // Ignore already closed stream
      }
    }
    this.clientsByUser.delete(userId);
  }

  beginShutdown(): void {
    this.shuttingDown = true;
    for (const userClients of Array.from(this.clientsByUser.values())) {
      for (const client of Array.from(userClients)) {
        try {
          client.close();
        } catch {
          // Ignore already closed stream
        }
      }
    }
    this.clientsByUser.clear();
  }

  /** Resets shutdown state for tests only. */
  resetShutdownForTest(): void {
    this.shuttingDown = false;
  }

  async emitToUser<K extends RealtimeEventName>(
    userId: string,
    event: K,
    data: RealtimeEventMap[K],
  ): Promise<void> {
    const userClients = this.clientsByUser.get(userId);
    if (!userClients || userClients.size === 0) return;

    await Promise.allSettled(
      Array.from(userClients).map((client) => client.send(event, data)),
    );
  }

  async emitToUsers<K extends RealtimeEventName>(
    userIds: Iterable<string>,
    event: K,
    data: RealtimeEventMap[K],
  ): Promise<void> {
    const uniqueIds = new Set(userIds);
    await Promise.allSettled(
      Array.from(uniqueIds).map((userId) =>
        this.emitToUser(userId, event, data),
      ),
    );
  }

  async emitToProject<K extends RealtimeEventName>(
    projectId: string,
    event: K,
    data: RealtimeEventMap[K],
  ): Promise<void> {
    if (this.clientsByUser.size === 0) return;

    const members = await db
      .select({ userId: projectMembersTable.userId })
      .from(projectMembersTable)
      .where(eq(projectMembersTable.projectId, projectId));

    const connectedMemberIds = members
      .map((member) => member.userId)
      .filter((userId) => this.clientsByUser.has(userId));

    if (connectedMemberIds.length === 0) return;

    await this.emitToUsers(connectedMemberIds, event, data);
  }
}

export const realtimeHub = new RealtimeHub();
