/** Fresh Host reads for an ambiguous queue removal; never infer success from UI projections. */
type Result<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
};
interface Splice {
    target: string;
    start: number;
    removedCount?: number;
    inserted: {
        id: string;
    }[];
    outcome?: 'canceled';
}
interface JournalEvent {
    seq: number;
    type: string;
    data: {
        id?: string;
    } & Partial<Splice>;
}
export interface QueueReadRemote {
    session: {
        state(request: {
            sessionId: string;
        }): Promise<Result<{
            cursor: number;
            queue: {
                id: string;
            }[] | null;
        }>>;
        events(request: {
            address: {
                kind: 'session';
                sessionId: string;
            };
            throughSeq: number;
            beforeSeq?: number;
        }): Promise<Result<{
            records: {
                event: JournalEvent;
            }[];
            hasMore: boolean;
        }>>;
    };
}
export declare function readHostQueueRow(remote: QueueReadRemote, sessionId: string, id: string): Promise<'queued' | 'removed' | 'claimed'>;
export {};
//# sourceMappingURL=queue-reconciliation.d.ts.map