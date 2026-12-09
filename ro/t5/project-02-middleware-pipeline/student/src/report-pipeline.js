const SEVERITIES = ["low", "medium", "high"];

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

export function createReportPipeline({ clock, createRequestId, logger }) {
  // 1) Identitate, masurare timp si logul unic de finalizare.
  function observe(request, response, next) {
    try {
      const received = request.get("x-request-id");
      const requestId =
        typeof received === "string" && received.trim() !== ""
          ? received.trim()
          : createRequestId();

      request.requestId = requestId;
      response.setHeader("X-Request-Id", requestId);

      const startedAt = clock.now();
      let durationMs = null;
      let logged = false;

      // Durata se capteaza o singura data, imediat inainte de trimiterea antetelor.
      const captureDuration = () => {
        if (durationMs === null) {
          durationMs = Math.max(0, clock.now() - startedAt);
        }
        return durationMs;
      };

      const originalWriteHead = response.writeHead;
      response.writeHead = function writeHeadWithTiming(...args) {
        if (!response.headersSent) {
          response.setHeader("X-Response-Time-Ms", String(captureDuration()));
        }
        return originalWriteHead.apply(this, args);
      };

      const writeLog = (outcome) => {
        if (logged) return;
        logged = true;
        response.removeListener("finish", onFinish);
        response.removeListener("close", onClose);
        logger.info({
          requestId,
          method: request.method,
          path: request.path,
          status: response.statusCode,
          durationMs: captureDuration(),
          outcome,
        });
      };

      function onFinish() {
        writeLog("completed");
      }

      function onClose() {
        if (response.writableFinished) return;
        writeLog("aborted");
      }

      // Listenerele se inregistreaza INAINTE de next().
      response.once("finish", onFinish);
      response.once("close", onClose);

      return next();
    } catch (error) {
      return next(error);
    }
  }

  // 2) Tipul media: oprire cu 415 daca nu e JSON.
  function requireJson(request, response, next) {
    try {
      if (!hasJsonContentType(request)) {
        return response.status(415).json({
          error: {
            code: "json_required",
            message: "Content-Type trebuie să fie application/json",
            requestId: request.requestId,
          },
        });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  }

  // 3) Validare + normalizare; corp invalid se opreste cu 400.
  function validateReport(request, response, next) {
    try {
      const body = request.body;
      const keys = isPlainObject(body) ? Object.keys(body) : [];
      const validShape =
        keys.length === 2 && keys.includes("summary") && keys.includes("severity");
      const validSummary =
        validShape && typeof body.summary === "string" && body.summary.trim() !== "";
      const validSeverity = validShape && SEVERITIES.includes(body.severity);

      if (!validShape || !validSummary || !validSeverity) {
        return response.status(400).json({
          error: {
            code: "validation_failed",
            message:
              "Trimite exact summary (text nevid) si severity (low, medium sau high)",
            requestId: request.requestId,
          },
        });
      }

      request.body = Object.freeze({
        summary: body.summary.trim(),
        severity: body.severity,
      });
      return next();
    } catch (error) {
      return next(error);
    }
  }

  return [observe, requireJson, validateReport];
}