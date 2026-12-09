import { Router } from "express";

const ALLOWED_FIELDS = ["title", "completed"];

function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasJsonContentType(request) {
  const contentType = request.get("content-type") ?? "";
  return /^application\/json(\s*;|$)/i.test(contentType.trim());
}

function sendError(response, status, code, message) {
  return response.status(status).json({ error: { code, message } });
}

function notFound(response) {
  return sendError(
    response,
    404,
    "task_not_found",
    "Sarcina nu a fost găsită",
  );
}

function validationFailed(response, message) {
  return sendError(response, 400, "validation_failed", message);
}

function jsonRequired(response) {
  return sendError(
    response,
    415,
    "json_required",
    "Content-Type trebuie să fie application/json",
  );
}

function validateCreate(body) {
  if (!isPlainObject(body)) {
    return { message: "Corpul trebuie sa fie un obiect JSON" };
  }
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "title") {
    return { message: "Sunt permise doar campul title" };
  }
  if (typeof body.title !== "string" || body.title.trim() === "") {
    return { message: "title trebuie sa fie text nevid" };
  }
  return { value: { title: body.title.trim(), completed: false } };
}

function validateUpdate(body) {
  if (!isPlainObject(body)) {
    return { message: "Corpul trebuie sa fie un obiect JSON" };
  }
  const keys = Object.keys(body);
  if (keys.length === 0) {
    return { message: "Trimite cel putin title sau completed" };
  }
  if (keys.some((key) => !ALLOWED_FIELDS.includes(key))) {
    return { message: "Sunt permise doar campurile title si completed" };
  }

  const changes = {};
  if ("title" in body) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      return { message: "title trebuie sa fie text nevid" };
    }
    changes.title = body.title.trim();
  }
  if ("completed" in body) {
    if (typeof body.completed !== "boolean") {
      return { message: "completed trebuie sa fie boolean" };
    }
    changes.completed = body.completed;
  }
  return { value: changes };
}

export function createTaskRouter({ repository }) {
  const router = Router();

  router.get("/", async (_request, response, next) => {
    try {
      const tasks = await repository.list();
      return response.status(200).json({ data: tasks });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:taskId", async (request, response, next) => {
    try {
      const task = await repository.findById(request.params.taskId);
      if (!task) return notFound(response);
      return response.status(200).json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", async (request, response, next) => {
    try {
      if (!hasJsonContentType(request)) return jsonRequired(response);

      const result = validateCreate(request.body);
      if (!result.value) return validationFailed(response, result.message);

      const task = await repository.create(result.value);
      return response
        .status(201)
        .set("Location", `/api/tasks/${task.id}`)
        .json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:taskId", async (request, response, next) => {
    try {
      if (!hasJsonContentType(request)) return jsonRequired(response);

      const result = validateUpdate(request.body);
      if (!result.value) return validationFailed(response, result.message);

      const existing = await repository.findById(request.params.taskId);
      if (!existing) return notFound(response);

      const task = await repository.update(request.params.taskId, result.value);
      if (!task) return notFound(response);
      return response.status(200).json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:taskId", async (request, response, next) => {
    try {
      const existing = await repository.findById(request.params.taskId);
      if (!existing) return notFound(response);

      await repository.remove(request.params.taskId);
      return response.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}