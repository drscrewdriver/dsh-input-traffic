//#region lib/types/options.js
/**
* Optional behaviors set from this plugin's own profile entry
* (`cordis.patch.yml` → `- id: input-traffic` → `config:`).
*
* The browser half receives no entry config (client modules are created by
* name only), so the node half serves the normalized options on one GET
* route and the client reads them once at mount. Every option is absent by
* default, and absent means the stock behavior.
*/
const OPTIONS_ROUTE = "/api/input-traffic/options";
/**
* Keep only well-formed options; anything else falls back to the default.
* @param raw - entry config as the loader passed it (may be undefined).
*/
function normalizeOptions(raw) {
	const config = typeof raw === "object" && raw !== null ? raw : {};
	const out = {};
	const rank = config["familyClaimRank"];
	if (typeof rank === "number" && Number.isInteger(rank) && rank >= 1) out.familyClaimRank = rank;
	if (config["officialDockFallback"] === true) out.officialDockFallback = true;
	if (config["pinFailureAlert"] === true) out.pinFailureAlert = true;
	return out;
}
//#endregion
//#region lib/types/bridge.js
/**
* settings bridge — T20-b port from dsh-perm-gate (5260fe6 generalized form).
*
* The plugin is a pure client takeover on every host line, but its durable
* data plane (the `ui-conversation` busy-Enter pin) rides the client settings
* handles that are generation-exclusive: `configForms` (0.1.7+) works,
* `settingsScope` (≤0.1.5) resolves to nothing (the A2 dead end), so on old
* lines both the family card and the pin itself silently no-op. This bridge
* gives the browser half a same-origin HTTP data plane backed by the HOST's
* settings service — reads = svc.describe of our ns, writes = svc.mutate ops.
* No second copy of state: the service stays the single source of truth.
* Guards: POST-only, ns fixed at registration, optimistic concurrency via
* expectedRevision. The 0.1.0 host settings service carries the full
* describe/mutate/redactSecrets surface (lib/index.js verified), so the
* oldest line needs no fallback path.
*
* Data consumer = client BridgeDocHandle (src/client/bridge-scope.ts) — the
* T13b dual-track: native handle first (0.1.7+), this bridge underneath.
* Routes derive from the ns (bridgeRoutesFor) so the URL contract cannot
* drift between the two halves; the parity test pins both derivations
* character-for-character.
*/
/** Route pair for one settings ns — client and server must derive identically. */
function bridgeRoutesFor(ns) {
	return {
		describe: `/api/${ns}/settings/describe`,
		mutate: `/api/${ns}/settings/mutate`
	};
}
function readJsonBody(reqRaw, limit = 262144) {
	const req = reqRaw;
	return new Promise((resolve, reject) => {
		const chunks = [];
		let size = 0;
		req.on("data", (chunk) => {
			const buf = chunk;
			size += buf.length;
			if (size > limit) {
				reject(/* @__PURE__ */ new Error("bridge body too large"));
				req.resume?.();
				return;
			}
			chunks.push(buf);
		});
		req.on("end", () => {
			const raw = Buffer.concat(chunks).toString("utf8");
			if (raw === "") {
				resolve({});
				return;
			}
			try {
				resolve(JSON.parse(raw));
			} catch (e) {
				reject(e instanceof Error ? e : new Error(String(e)));
			}
		});
		req.on("error", reject);
	});
}
function sendJson(res, code, body) {
	res.writeHead(code, {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "no-cache"
	});
	res.end(JSON.stringify(body));
}
function isConflict(e) {
	return e instanceof Error && /conflict|revision/i.test(e.message);
}
function registerSettingsBridgeRoutes(server, getSettingsSvc, ns) {
	if (typeof server !== "object" || server === null) return [];
	const ws = typeof server.register === "function" ? server : void 0;
	if (ws === void 0) return [];
	const offs = [];
	const routes = bridgeRoutesFor(ns);
	offs.push(ws.register({
		kind: "exact",
		path: routes.describe,
		handler: (rawReq, rawRes) => {
			const req = rawReq;
			const res = rawRes;
			if (req.method !== "POST") {
				sendJson(res, 405, {
					ok: false,
					code: "method-not-allowed"
				});
				return;
			}
			const svc = getSettingsSvc();
			if (svc === void 0 || typeof svc.describe !== "function") {
				sendJson(res, 200, {
					ok: false,
					code: "settings-unavailable",
					message: "settings service not resolved yet"
				});
				return;
			}
			try {
				const descriptor = svc.describe({ redactSecrets: true }).find((d) => d.ns === ns);
				if (descriptor === void 0) {
					sendJson(res, 200, {
						ok: false,
						code: "ns-not-registered",
						message: `settings namespace "${ns}" is not registered`
					});
					return;
				}
				sendJson(res, 200, {
					ok: true,
					value: {
						descriptor,
						writable: svc.writable !== false
					}
				});
			} catch (e) {
				sendJson(res, 200, {
					ok: false,
					code: "internal",
					message: e instanceof Error ? e.message : String(e)
				});
			}
		}
	}));
	offs.push(ws.register({
		kind: "exact",
		path: routes.mutate,
		handler: (rawReq, rawRes) => {
			const req = rawReq;
			const res = rawRes;
			if (req.method !== "POST") {
				sendJson(res, 405, {
					ok: false,
					code: "method-not-allowed"
				});
				return;
			}
			const svc = getSettingsSvc();
			const mutate = svc === void 0 ? void 0 : svc.mutate;
			if (typeof mutate !== "function") {
				sendJson(res, 200, {
					ok: false,
					code: "settings-unavailable",
					message: "settings service mutate not available"
				});
				return;
			}
			readJsonBody(req).then((body) => {
				const ops = body.ops;
				if (!Array.isArray(ops) || ops.some((op) => !op || typeof op !== "object" || !(op.op in {
					set: 1,
					unset: 1
				}))) {
					sendJson(res, 200, {
						ok: false,
						code: "settings-rejected",
						message: "malformed bridge mutate ops"
					});
					return;
				}
				const expectedRevision = typeof body.expectedRevision === "number" ? body.expectedRevision : void 0;
				mutate.call(svc, ns, ops, expectedRevision).then(() => {
					const descriptor = svc.describe({ redactSecrets: true }).find((d) => d.ns === ns);
					if (descriptor === void 0) {
						sendJson(res, 200, {
							ok: false,
							code: "internal",
							message: `namespace "${ns}" disposed after mutate`
						});
						return;
					}
					sendJson(res, 200, {
						ok: true,
						value: { descriptor }
					});
				}).catch((e) => {
					sendJson(res, 200, isConflict(e) ? {
						ok: false,
						code: "settings-conflict",
						message: e instanceof Error ? e.message : String(e)
					} : {
						ok: false,
						code: "internal",
						message: e instanceof Error ? e.message : String(e)
					});
				});
			}).catch((e) => {
				sendJson(res, 200, {
					ok: false,
					code: "bad-request",
					message: e instanceof Error ? e.message : String(e)
				});
			});
		}
	}));
	return offs;
}
/**
* Serve this plugin's normalized entry options to the browser half (GET only).
* @param server - the host webServer; anything without `register` is ignored.
* @param options - options already normalized from the entry config.
* @returns the unregister function, or undefined without a webServer.
*/
function registerOptionsRoute(server, options) {
	if (typeof server !== "object" || server === null) return void 0;
	if (typeof server.register !== "function") return void 0;
	return server.register({
		kind: "exact",
		path: OPTIONS_ROUTE,
		handler: (rawReq, rawRes) => {
			const res = rawRes;
			if (rawReq.method !== "GET") {
				sendJson(res, 405, {
					ok: false,
					code: "method-not-allowed"
				});
				return;
			}
			sendJson(res, 200, {
				ok: true,
				value: options
			});
		}
	});
}
//#endregion
//#region lib/types/index.js
/** The settings namespace the browser half pins (`ui-conversation.busyEnter`). */
const BRIDGE_NS = "ui-conversation";
/** webServer hosts the bridge route pair. */
const inject = ["webServer"];
/** @param ctx - host-side context; registers the bridge route pair. */
function apply(ctx, config) {
	const settingsRef = {};
	ctx.inject(["settings"], (child) => {
		settingsRef.svc = child.settings;
	});
	ctx.effect(() => {
		const injected = ctx;
		const webServer = injected.webServer ?? injected.get?.("webServer");
		const offs = registerSettingsBridgeRoutes(webServer, () => settingsRef.svc, BRIDGE_NS);
		const offOptions = registerOptionsRoute(webServer, normalizeOptions(config));
		if (offOptions !== void 0) offs.push(offOptions);
		return () => {
			for (const off of offs) off();
		};
	}, "dsh-input-traffic: settings bridge routes");
}
//#endregion
export { apply, inject };
