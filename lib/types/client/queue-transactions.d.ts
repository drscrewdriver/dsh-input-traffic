import type { FrozenEntry } from './freeze-store.ts';
export interface TextQueueRow {
    id: string;
    text: string | null;
}
interface MutationPort {
    updateQueue(id: string, action: {
        kind: 'remove' | 'steer';
    }): Promise<void>;
    send(text: string): Promise<void>;
    sendSteer?(text: string): Promise<void>;
    cancel(): Promise<void>;
    readQueueRow?(id: string): Promise<'queued' | 'removed' | 'claimed'>;
    setComposerBlock?(reason: string | undefined): void;
    stopNextTurn?(): Promise<unknown>;
    resumeGuard?(): Promise<unknown>;
}
export declare class QueueTransactionError extends Error {
    readonly code: string;
    constructor(code: string, options?: ErrorOptions);
}
export declare function isQueueTransactionActive(sid: string): boolean;
export declare function recoverySnapshot(sid: string): readonly FrozenEntry[];
export declare function recoveriesForMount(): readonly string[];
export declare function resetQueueTransactions(): void;
export declare function runQueueTransaction<T>(sid: string, work: () => Promise<T>): Promise<T>;
export declare function freezeQueue(sid: string, rows: readonly TextQueueRow[], steeredIds: ReadonlySet<string>, port: MutationPort): Promise<void>;
export declare function resumeQueue(sid: string, port: MutationPort): Promise<void>;
export declare function resendRow(sid: string, row: TextQueueRow, interrupt: boolean, port: MutationPort): Promise<void>;
export declare function rebuildQueue(sid: string, rows: readonly TextQueueRow[], next: readonly TextQueueRow[], port: MutationPort, interrupt?: boolean): Promise<void>;
export {};
//# sourceMappingURL=queue-transactions.d.ts.map