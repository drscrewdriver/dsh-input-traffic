/** The rc.2 public session binding owns steer-mode admission. */
export interface Rc2SessionRegistry {
    scopeOf(ctx: unknown): string | undefined;
    binding(id: string): {
        session: {
            prompt(content: readonly {
                type: 'text';
                text: string;
            }[], mode: 'steer', signal?: AbortSignal, requestId?: string): Promise<{
                ok: boolean;
                error?: {
                    code?: string;
                    message?: string;
                };
            }>;
        };
    } | undefined;
}
export declare function sendAtSafePoint(ctx: unknown, sessions: Rc2SessionRegistry, text: string): Promise<void>;
//# sourceMappingURL=rc2-session-port.d.ts.map