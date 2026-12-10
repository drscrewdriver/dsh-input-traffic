export async function readHostQueueRow(remote, sessionId, id) {
    const state = await remote.session.state({ sessionId });
    if (!state.ok)
        throw new Error('QUEUE_REMOVAL_UNCONFIRMED');
    if (state.value.queue?.some(row => row.id === id))
        return 'queued';
    const later = [];
    let beforeSeq;
    while (true) {
        const page = await remote.session.events({ address: { kind: 'session', sessionId }, throughSeq: state.value.cursor, beforeSeq });
        if (!page.ok)
            throw new Error('QUEUE_REMOVAL_UNCONFIRMED');
        for (const { event } of [...page.value.records].reverse()) {
            if (event.type === 'user/message' && event.data.id === id)
                return 'claimed';
            if (event.type !== 'agent/inbox/spliced')
                continue;
            const splice = event.data;
            const insertedAt = splice.inserted.findIndex(row => row.id === id);
            if (insertedAt >= 0) {
                let index = splice.start + insertedAt;
                for (const change of later.reverse()) {
                    if (change.target !== splice.target)
                        continue;
                    const count = change.removedCount ?? 0;
                    if (index >= change.start && index < change.start + count) {
                        return change.outcome === 'canceled' ? 'removed' : 'claimed';
                    }
                    if (index >= change.start)
                        index += change.inserted.length - count;
                }
                throw new Error('QUEUE_REMOVAL_UNCONFIRMED');
            }
            later.push(splice);
        }
        const first = page.value.records[0]?.event.seq;
        if (!page.value.hasMore || first === undefined || (beforeSeq !== undefined && first >= beforeSeq))
            throw new Error('QUEUE_REMOVAL_UNCONFIRMED');
        beforeSeq = first;
    }
}
//# sourceMappingURL=queue-reconciliation.js.map