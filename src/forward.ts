/**
 * railbe core: a forwarding client for the hosted
 * MCP server at https://faceabot.com/tools-mcp/be-rail.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://faceabot.com/tools-mcp/be-rail
 * and may be replaced with the RAILBE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `railbe error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://faceabot.com/tools-mcp/be-rail";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/faceabot-be-rail-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Train journeys between two Belgian stations (SNCB/NMBS): departure and arrival times, live delays, platforms, transfers, cancellations.\nUse when: someone needs to travel by train in Belgium (e.g. Brussels to Liège).\nExample: {\"from\":\"Bruxelles-Central\",\"to\":\"Liège-Guillemins\"}",
    "inputSchema": {
      "type": "object",
      "properties": {
        "from": {
          "type": "string",
          "description": "Departure station, any language (Bruxelles-Central, Brussel-Centraal, Brussels Central, Gent-Sint-Pieters…)"
        },
        "to": {
          "type": "string",
          "description": "Arrival station"
        },
        "date": {
          "type": "string",
          "description": "Optional day, YYYY-MM-DD (Belgian time). Default: today"
        },
        "time": {
          "type": "string",
          "description": "Optional time HH:MM (Belgian time). Default: now"
        },
        "time_is": {
          "type": "string",
          "enum": [
            "departure",
            "arrival"
          ],
          "default": "departure",
          "description": "The time is argument for be_train_connections. Type: string. One of: departure, arrival. Default: departure."
        },
        "results": {
          "type": "integer",
          "minimum": 1,
          "maximum": 6,
          "default": 3,
          "description": "The results argument for be_train_connections. Type: integer. Default: 3."
        },
        "lang": {
          "type": "string",
          "enum": [
            "fr",
            "nl",
            "en",
            "de"
          ],
          "default": "en",
          "description": "Language of station names"
        }
      },
      "required": [
        "from",
        "to"
      ],
      "additionalProperties": false
    },
    "name": "be_train_connections",
    "title": "Belgian train connections (SNCB/NMBS)"
  },
  {
    "description": "Next train departures from one Belgian station: time, destination, platform, live delay, cancellations.\nUse when: someone is at (or going to) a station and wants the next trains.\nExample: {\"station\":\"Namur\"}",
    "inputSchema": {
      "type": "object",
      "properties": {
        "station": {
          "type": "string",
          "description": "Station name, any language"
        },
        "time": {
          "type": "string",
          "description": "Optional HH:MM today (Belgian time). Default: now"
        },
        "results": {
          "type": "integer",
          "minimum": 1,
          "maximum": 20,
          "default": 8,
          "description": "The results argument for be_station_departures. Type: integer. Default: 8."
        },
        "lang": {
          "type": "string",
          "enum": [
            "fr",
            "nl",
            "en",
            "de"
          ],
          "default": "en",
          "description": "The lang argument for be_station_departures. Type: string. One of: fr, nl, en, de. Default: en."
        }
      },
      "required": [
        "station"
      ],
      "additionalProperties": false
    },
    "name": "be_station_departures",
    "title": "Live departures from a Belgian station"
  },
  {
    "description": "All stops of one Belgian train today with live delays and platforms.\nUse when: you know the train number (e.g. IC 2117, S1 1956) and want where it is or when it reaches a stop.\nExample: {\"train\":\"IC 2117\"}",
    "inputSchema": {
      "type": "object",
      "properties": {
        "train": {
          "type": "string",
          "description": "Train type and number, e.g. IC 2117"
        },
        "lang": {
          "type": "string",
          "enum": [
            "fr",
            "nl",
            "en",
            "de"
          ],
          "default": "en",
          "description": "The lang argument for be_train_details. Type: string. One of: fr, nl, en, de. Default: en."
        }
      },
      "required": [
        "train"
      ],
      "additionalProperties": false
    },
    "name": "be_train_details",
    "title": "One Belgian train, stop by stop"
  },
  {
    "description": "Current works and disruptions announced on the SNCB/NMBS network.\nUse when: before advising a train trip in Belgium, to warn about strikes, works or incidents.\nExample: {}",
    "inputSchema": {
      "type": "object",
      "properties": {
        "lang": {
          "type": "string",
          "enum": [
            "fr",
            "nl",
            "en",
            "de"
          ],
          "default": "en",
          "description": "The lang argument for be_rail_disturbances. Type: string. One of: fr, nl, en, de. Default: en."
        }
      },
      "additionalProperties": false
    },
    "name": "be_rail_disturbances",
    "title": "Current disruptions on the Belgian rail network"
  },
  {
    "description": "Finds the exact Belgian station names matching a word (any language).\nUse when: a station name is ambiguous or misspelled.\nExample: {\"query\":\"Bruxelles\"}",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "Part of the station name"
        }
      },
      "required": [
        "query"
      ],
      "additionalProperties": false
    },
    "name": "be_find_station",
    "title": "Find a Belgian station name"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `railbe error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class RailbeClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).RAILBE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "railbe", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): RailbeClient {
  return new RailbeClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new RailbeClient(deps).callTool(name, args);
}
