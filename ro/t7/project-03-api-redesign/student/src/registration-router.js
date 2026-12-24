import { Router } from "express";
import { InvalidQueryError, JsonRequiredError, RegistrationBodyError } from "./errors.js";

const TICKET_TYPES = new Set(["standard", "student", "speaker"]);
const QUERY_KEYS = new Set(["ticketType", "limit", "offset"]);
const POSITIVE_INTEGER = /^[1-9]\d*$/;
const NON_NEGATIVE_INTEGER = /^(0|[1-9]\d*)$/;

function parseInteger(value, pattern, min, max) {
  if (!pattern.test(value)) throw new InvalidQueryError();
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) throw new InvalidQueryError();
  return number;
}

function parseListQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_KEYS.has(key) || typeof value !== "string") throw new InvalidQueryError();
  }
  const { ticketType } = query;
  if (ticketType !== undefined && !TICKET_TYPES.has(ticketType)) throw new InvalidQueryError();
  const limit = query.limit === undefined ? 20 : parseInteger(query.limit, POSITIVE_INTEGER, 1, 50);
  const offset = query.offset === undefined ? 0 : parseInteger(query.offset, NON_NEGATIVE_INTEGER, 0, Number.MAX_SAFE_INTEGER);
  return { ticketType, limit, offset };
}

function parseTicketType(request) {
  if (!request.is("application/json")) throw new JsonRequiredError();
  const body = request.body;
  const isPlainObject = body !== null && typeof body === "object" && !Array.isArray(body);
  if (!isPlainObject) throw new RegistrationBodyError();
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "ticketType") throw new RegistrationBodyError();
  if (!TICKET_TYPES.has(body.ticketType)) throw new RegistrationBodyError();
  return body.ticketType;
}

function toPublic(registration) {
  return {
    sessionId: registration.sessionId,
    attendeeId: registration.attendeeId,
    ticketType: registration.ticketType,
    registeredAt: registration.registeredAt,
  };
}

export function createRegistrationRouter({ service }) {
  const router = Router({ mergeParams: true });

  router.get("/", async (req, res) => {
    const { ticketType, limit, offset } = parseListQuery(req.query);
    const input = { sessionId: req.params.sessionId, limit, offset };
    if (ticketType !== undefined) input.ticketType = ticketType;
    const result = await service.list(input);
    res.json({
      data: result.data.map(toPublic),
      page: { limit, offset, count: result.count },
    });
  });

  router.put("/:attendeeId", async (req, res) => {
    const ticketType = parseTicketType(req);
    const { sessionId, attendeeId } = req.params;
    const result = await service.put({ sessionId, attendeeId, ticketType });
    const data = toPublic(result.registration);
    if (result.outcome === "created") {
      res.status(201).location(`${req.baseUrl}/${attendeeId}`).json({ data });
      return;
    }
    res.status(200).json({ data });
  });

  router.delete("/:attendeeId", async (req, res) => {
    const { sessionId, attendeeId } = req.params;
    await service.remove({ sessionId, attendeeId });
    res.status(204).end();
  });

  return router;
}