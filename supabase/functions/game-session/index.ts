import { corsHeaders, jsonResponse, optionsResponse } from "../_shared/cors.ts";
import { admin, requireUser } from "../_shared/supabase.ts";

type Cell = { x: number; y: number };
type Trap = Cell & { type: "spike" | "saw" | "fire" };
type Layout = {
  version: 1;
  width: number;
  height: number;
  start: Cell;
  key: Cell;
  exit: Cell;
  walls: Cell[];
  traps: Trap[];
};

type RoomRow = {
  id: string;
  owner_id: string;
  status: string;
  draft: unknown;
  draft_version: number;
  published_revision_id: string | null;
};

type SessionRow = {
  id: string;
  room_id: string;
  revision_id: string | null;
  player_id: string;
  mode: "play" | "owner_test";
  layout_snapshot: unknown;
  draft_version: number | null;
  status: "active" | "completed" | "failed" | "expired";
  started_at: string;
  expires_at: string;
};

type RequestBody = Record<string, unknown>;

const MAX_MOVES = 500;
const SESSION_LIFETIME_MS = 180_000;
const ALLOWED_TRAPS = new Set(["spike", "saw", "fire"]);
const DIRECTIONS: Record<string, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cellKey(cell: Cell): string {
  return `${cell.x}:${cell.y}`;
}

function parseCell(value: unknown, width: number, height: number): Cell | null {
  if (!isRecord(value)) return null;
  const x = value.x;
  const y = value.y;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  if ((x as number) < 0 || (x as number) >= width || (y as number) < 0 || (y as number) >= height) {
    return null;
  }
  return { x: x as number, y: y as number };
}

function parseLayout(value: unknown): { layout?: Layout; error?: string } {
  if (!isRecord(value)) return { error: "layout must be an object" };
  if (value.version !== 1) return { error: "unsupported layout version" };
  if (!Number.isInteger(value.width) || !Number.isInteger(value.height)) {
    return { error: "width and height must be integers" };
  }

  const width = value.width as number;
  const height = value.height as number;
  if (width < 4 || width > 12) return { error: "width must be between 4 and 12" };
  if (height < 6 || height > 20) return { error: "height must be between 6 and 20" };
  if (!Array.isArray(value.walls) || value.walls.length < 1) {
    return { error: "at least one wall is required" };
  }
  if (!Array.isArray(value.traps) || value.traps.length < 2) {
    return { error: "at least two traps are required" };
  }
  if (value.walls.length > width * height - 5 || value.traps.length > width * height - 5) {
    return { error: "too many obstacles" };
  }

  const start = parseCell(value.start, width, height);
  const key = parseCell(value.key, width, height);
  const exit = parseCell(value.exit, width, height);
  if (!start || !key || !exit) return { error: "start, key and exit must be valid cells" };

  const occupied = new Set<string>();
  for (const [name, cell] of [["start", start], ["key", key], ["exit", exit]] as const) {
    const keyValue = cellKey(cell);
    if (occupied.has(keyValue)) return { error: `${name} overlaps another object` };
    occupied.add(keyValue);
  }

  const walls: Cell[] = [];
  for (const rawWall of value.walls) {
    const wall = parseCell(rawWall, width, height);
    if (!wall) return { error: "wall contains an invalid cell" };
    const keyValue = cellKey(wall);
    if (occupied.has(keyValue)) return { error: "objects cannot overlap" };
    occupied.add(keyValue);
    walls.push(wall);
  }

  const traps: Trap[] = [];
  for (const rawTrap of value.traps) {
    if (!isRecord(rawTrap) || typeof rawTrap.type !== "string") {
      return { error: "trap type is required" };
    }
    const type = rawTrap.type.toLowerCase();
    if (!ALLOWED_TRAPS.has(type)) return { error: "unsupported trap type" };
    const trapCell = parseCell(rawTrap, width, height);
    if (!trapCell) return { error: "trap contains an invalid cell" };
    const keyValue = cellKey(trapCell);
    if (occupied.has(keyValue)) return { error: "objects cannot overlap" };
    occupied.add(keyValue);
    traps.push({ ...trapCell, type: type as Trap["type"] });
  }

  return {
    layout: {
      version: 1,
      width,
      height,
      start,
      key,
      exit,
      walls,
      traps,
    },
  };
}

function bodyString(body: RequestBody, key: string): string | null {
  const value = body[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "UNKNOWN_ERROR";
}

async function findRoom(body: RequestBody): Promise<RoomRow | null> {
  const roomId = bodyString(body, "roomId");
  const code = bodyString(body, "code");
  if (!roomId && !code) return null;

  let query = admin
    .from("rooms")
    .select("id, owner_id, status, draft, draft_version, published_revision_id")
    .limit(1);
  query = roomId ? query.eq("id", roomId) : query.eq("code", code!.toUpperCase());

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data as RoomRow | null;
}

async function startSession(body: RequestBody, userId: string): Promise<Response> {
  const requestedMode = body.mode;
  const mode = requestedMode === undefined ? "play" : requestedMode;
  if (mode !== "play" && mode !== "owner_test") {
    return jsonResponse({ error: "INVALID_MODE" }, 400);
  }

  const room = await findRoom(body);
  if (!room) return jsonResponse({ error: "ROOM_NOT_FOUND" }, 404);
  if (mode === "owner_test" && room.owner_id !== userId) {
    return jsonResponse({ error: "OWNER_ONLY_TEST" }, 403);
  }
  if (mode === "play" && room.status !== "published") {
    return jsonResponse({ error: "ROOM_NOT_PUBLISHED" }, 404);
  }

  let revisionId: string | null = null;
  let rawLayout: unknown;
  let draftVersion: number | null = null;

  if (mode === "owner_test") {
    rawLayout = room.draft;
    draftVersion = room.draft_version;
  } else {
    revisionId = room.published_revision_id;
    if (!revisionId) return jsonResponse({ error: "PUBLISHED_REVISION_MISSING" }, 409);
    const { data: revision, error: revisionError } = await admin
      .from("room_revisions")
      .select("id, layout")
      .eq("id", revisionId)
      .maybeSingle();
    if (revisionError) throw revisionError;
    if (!revision) return jsonResponse({ error: "PUBLISHED_REVISION_MISSING" }, 409);
    rawLayout = revision.layout;
  }

  const parsed = parseLayout(rawLayout);
  if (!parsed.layout) {
    return jsonResponse({
      error: "ROOM_INVALID",
      message: parsed.error,
    }, 422);
  }
  const layout = parsed.layout;

  const { data: activeSession, error: activeError } = await admin
    .from("game_sessions")
    .select("id, expires_at")
    .eq("room_id", room.id)
    .eq("player_id", userId)
    .eq("status", "active")
    .maybeSingle();
  if (activeError) throw activeError;

  const now = Date.now();
  if (activeSession) {
    if (Date.parse(activeSession.expires_at) > now) {
      return jsonResponse({
        error: "ACTIVE_SESSION_EXISTS",
        sessionId: activeSession.id,
      }, 409);
    }
    await admin
      .from("game_sessions")
      .update({
        status: "expired",
        result: "timeout",
        finished_at: new Date().toISOString(),
      })
      .eq("id", activeSession.id)
      .eq("status", "active");
  }

  const expiresAt = new Date(now + SESSION_LIFETIME_MS).toISOString();
  const { data: session, error: insertError } = await admin
    .from("game_sessions")
    .insert({
      room_id: room.id,
      revision_id: revisionId,
      player_id: userId,
      mode,
      layout_snapshot: layout,
      draft_version: draftVersion,
      state: { position: layout.start, hasKey: false },
      status: "active",
      started_at: new Date(now).toISOString(),
      expires_at: expiresAt,
    })
    .select("id, room_id, revision_id, mode, started_at, expires_at")
    .maybeSingle();

  if (insertError) {
    if (insertError.code === "23505") {
      return jsonResponse({ error: "ACTIVE_SESSION_EXISTS" }, 409);
    }
    throw insertError;
  }
  if (!session) throw new Error("SESSION_NOT_CREATED");

  return jsonResponse({
    sessionId: session.id,
    roomId: session.room_id,
    revisionId: session.revision_id,
    mode: session.mode,
    startedAt: session.started_at,
    expiresAt: session.expires_at,
    layout,
  });
}

type ReplayResult = {
  outcome: "escaped" | "hit_trap" | "not_escaped";
  position: Cell;
  hasKey: boolean;
  executedMoves: number;
};

function replay(layout: Layout, moves: string[]): ReplayResult {
  const walls = new Set(layout.walls.map(cellKey));
  const traps = new Set(layout.traps.map(cellKey));
  let position = { ...layout.start };
  let hasKey = false;
  let executedMoves = 0;

  for (const rawMove of moves) {
    const delta = DIRECTIONS[rawMove.toLowerCase()];
    if (!delta) throw new Error("INVALID_MOVE");
    executedMoves += 1;

    const next = { x: position.x + delta.x, y: position.y + delta.y };
    const inside = next.x >= 0 && next.x < layout.width && next.y >= 0 && next.y < layout.height;
    if (inside && !walls.has(cellKey(next))) position = next;

    const positionKey = cellKey(position);
    if (positionKey === cellKey(layout.key)) hasKey = true;
    if (traps.has(positionKey)) {
      return { outcome: "hit_trap", position, hasKey, executedMoves };
    }
    if (hasKey && positionKey === cellKey(layout.exit)) {
      return { outcome: "escaped", position, hasKey, executedMoves };
    }
  }

  return { outcome: "not_escaped", position, hasKey, executedMoves };
}

function scoreFor(durationMs: number, moves: number): number {
  // Score is derived only from server time and the server-replayed move count.
  return Math.max(0, 100_000 - Math.min(durationMs, 300_000) - moves * 100);
}

async function finishSession(body: RequestBody, userId: string): Promise<Response> {
  const sessionId = bodyString(body, "sessionId");
  if (!sessionId) return jsonResponse({ error: "SESSION_ID_REQUIRED" }, 400);

  const rawMoves = body.moves;
  if (!Array.isArray(rawMoves) || rawMoves.length > MAX_MOVES || rawMoves.some((move) => typeof move !== "string")) {
    return jsonResponse({ error: "INVALID_MOVE_LIST" }, 400);
  }
  const moves = rawMoves as string[];
  if (moves.some((move) => !Object.hasOwn(DIRECTIONS, move.toLowerCase()))) {
    return jsonResponse({ error: "INVALID_MOVE" }, 400);
  }

  const { data: session, error: sessionError } = await admin
    .from("game_sessions")
    .select("id, room_id, revision_id, player_id, mode, layout_snapshot, draft_version, status, started_at, expires_at")
    .eq("id", sessionId)
    .eq("player_id", userId)
    .maybeSingle();
  if (sessionError) throw sessionError;
  if (!session) return jsonResponse({ error: "SESSION_NOT_FOUND" }, 404);

  const typedSession = session as SessionRow;
  if (typedSession.status !== "active") {
    return jsonResponse({ error: "SESSION_ALREADY_FINISHED" }, 409);
  }

  const now = Date.now();
  if (Date.parse(typedSession.expires_at) <= now) {
    await admin
      .from("game_sessions")
      .update({
        status: "expired",
        result: "timeout",
        finished_at: new Date(now).toISOString(),
      })
      .eq("id", typedSession.id)
      .eq("status", "active");
    return jsonResponse({ error: "SESSION_EXPIRED" }, 410);
  }

  const parsed = parseLayout(typedSession.layout_snapshot);
  if (!parsed.layout) throw new Error("SESSION_LAYOUT_INVALID");
  const result = replay(parsed.layout, moves);
  const durationMs = Math.max(0, now - Date.parse(typedSession.started_at));
  const finishedAt = new Date(now).toISOString();

  if (result.outcome !== "escaped") {
    const { error: updateError } = await admin
      .from("game_sessions")
      .update({
        status: "failed",
        result: result.outcome,
        move_count: result.executedMoves,
        state: { position: result.position, hasKey: result.hasKey },
        finished_at: finishedAt,
      })
      .eq("id", typedSession.id)
      .eq("player_id", userId)
      .eq("status", "active");
    if (updateError) throw updateError;

    return jsonResponse({
      escaped: false,
      result: result.outcome,
      movesCount: result.executedMoves,
    });
  }

  if (typedSession.mode === "owner_test") {
    const { error: updateError } = await admin
      .from("game_sessions")
      .update({
        status: "completed",
        result: "test_passed",
        move_count: result.executedMoves,
        state: { position: result.position, hasKey: result.hasKey },
        finished_at: finishedAt,
      })
      .eq("id", typedSession.id)
      .eq("player_id", userId)
      .eq("status", "active");
    if (updateError) throw updateError;

    let testMarked = false;
    if (typedSession.draft_version !== null) {
      const { data: marked, error: markError } = await admin.rpc("mark_room_tested", {
        p_room_id: typedSession.room_id,
        p_owner_id: userId,
        p_draft_version: typedSession.draft_version,
      });
      if (markError) throw markError;
      testMarked = marked === true;
    }

    return jsonResponse({
      escaped: true,
      result: "test_passed",
      durationMs,
      movesCount: result.executedMoves,
      testMarked,
    });
  }

  if (!typedSession.revision_id) throw new Error("PLAY_SESSION_REVISION_MISSING");
  const score = scoreFor(durationMs, result.executedMoves);
  let credited = false;
  let alreadyCredited = false;
  let recordedScore = score;

  const { data: existingCompletion, error: existingError } = await admin
    .from("room_completions")
    .select("id, score")
    .eq("room_id", typedSession.room_id)
    .eq("player_id", userId)
    .maybeSingle();
  if (existingError) throw existingError;

  if (existingCompletion) {
    alreadyCredited = true;
    recordedScore = existingCompletion.score;
  } else {
    const { data: insertedCompletion, error: completionError } = await admin
      .from("room_completions")
      .insert({
        room_id: typedSession.room_id,
        revision_id: typedSession.revision_id,
        player_id: userId,
        session_id: typedSession.id,
        duration_ms: durationMs,
        moves_count: result.executedMoves,
        score,
        completed_at: finishedAt,
      })
      .select("id")
      .maybeSingle();

    if (completionError) {
      if (completionError.code === "23505") {
        alreadyCredited = true;
        const { data: winner } = await admin
          .from("room_completions")
          .select("score")
          .eq("room_id", typedSession.room_id)
          .eq("player_id", userId)
          .maybeSingle();
        if (winner) recordedScore = winner.score;
      } else {
        throw completionError;
      }
    } else {
      credited = Boolean(insertedCompletion);
    }
  }

  const { error: updateError } = await admin
    .from("game_sessions")
    .update({
      status: "completed",
      result: alreadyCredited ? "escaped_already_credited" : "escaped",
      move_count: result.executedMoves,
      state: { position: result.position, hasKey: result.hasKey },
      finished_at: finishedAt,
    })
    .eq("id", typedSession.id)
    .eq("player_id", userId)
    .eq("status", "active");
  if (updateError) throw updateError;

  return jsonResponse({
    escaped: true,
    result: alreadyCredited ? "escaped_already_credited" : "escaped",
    durationMs,
    movesCount: result.executedMoves,
    score: recordedScore,
    credited,
    alreadyCredited,
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return optionsResponse();
  if (request.method !== "POST") {
    return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405);
  }

  try {
    const user = await requireUser(request);
    const body = await request.json();
    if (!isRecord(body)) return jsonResponse({ error: "INVALID_JSON" }, 400);

    const action = body.action;
    if (action === "start") return await startSession(body, user.id);
    if (action === "finish") return await finishSession(body, user.id);
    return jsonResponse({ error: "UNKNOWN_ACTION" }, 400);
  } catch (error) {
    const message = errorText(error);
    if (message === "AUTHENTICATION_REQUIRED") {
      return jsonResponse({ error: "AUTHENTICATION_REQUIRED" }, 401);
    }
    if (message === "INVALID_MOVE") return jsonResponse({ error: "INVALID_MOVE" }, 400);
    console.error("game-session failed", error);
    return jsonResponse({ error: "GAME_SESSION_FAILED" }, 500);
  }
});
