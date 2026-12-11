import { Op, col, fn, where } from "sequelize";

export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

const ALLOWED_PARAMETERS = ["owner", "archived", "search", "sort", "fields"];
const ALLOWED_FIELDS = ["title", "owner", "archived", "updatedAt"];

const SORTS = {
  updated_desc: [["updatedAt", "DESC"], ["id", "ASC"]],
  updated_asc: [["updatedAt", "ASC"], ["id", "ASC"]],
  title_asc: [["title", "ASC"], ["id", "ASC"]],
};

// Valoarea trebuie sa fie text (nu array sau obiect) si nevida dupa trim.
function readText(value, parameter) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new QueryValidationError(parameter);
  }
  return value.trim();
}

function readArchived(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  throw new QueryValidationError("archived");
}

function readSort(value) {
  if (typeof value !== "string" || !Object.hasOwn(SORTS, value)) {
    throw new QueryValidationError("sort");
  }
  return SORTS[value].map((pair) => [...pair]);
}

function readFields(value) {
  if (typeof value !== "string") throw new QueryValidationError("fields");
  const names = value.split(",").map((name) => name.trim());
  const seen = new Set();
  for (const name of names) {
    if (name === "" || !ALLOWED_FIELDS.includes(name) || seen.has(name)) {
      throw new QueryValidationError("fields");
    }
    seen.add(name);
  }
  return ["id", ...names];
}

export function buildNoteQuery(query) {
  const input = query ?? {};

  // 1) Validare completa, inainte sa construim optiunile.
  for (const key of Object.keys(input)) {
    if (!ALLOWED_PARAMETERS.includes(key)) throw new QueryValidationError(key);
  }

  const conditions = [];

  if (Object.hasOwn(input, "owner")) {
    conditions.push({ owner: readText(input.owner, "owner") });
  }

  if (Object.hasOwn(input, "archived")) {
    conditions.push({ archived: readArchived(input.archived) });
  }

  if (Object.hasOwn(input, "search")) {
    const text = readText(input.search, "search");
    // instr(lower(title), lower(text)) > 0: subsir fara diferenta de litere;
    // %, _ si altele sunt text obisnuit, nu wildcard-uri.
    conditions.push(
      where(fn("instr", fn("lower", col("title")), fn("lower", text)), {
        [Op.gt]: 0,
      }),
    );
  }

  const order = Object.hasOwn(input, "sort")
    ? readSort(input.sort)
    : [["updatedAt", "DESC"], ["id", "ASC"]];

  // 2) Optiuni noi; fara where/attributes cand nu exista constrangerea.
  const options = { order };
  if (conditions.length > 0) options.where = { [Op.and]: conditions };
  if (Object.hasOwn(input, "fields")) options.attributes = readFields(input.fields);
  return options;
}