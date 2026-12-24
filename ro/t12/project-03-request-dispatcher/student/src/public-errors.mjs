const messages = Object.freeze({
  invalid_request: "Tipul cererii și timeout-ul sunt invalide",
  duplicate_request_id: "Nu a putut fi creat un ID unic al cererii",
  request_timeout: "Cererea a expirat",
  request_aborted: "Cererea a fost anulată",
  remote_failure: "Operația la distanță a eșuat",
  send_failed: "Cererea nu a putut fi trimisă",
  transport_closed: "Transportul s-a închis",
  dispatcher_disposed: "Dispatcher-ul a fost eliberat"
});

export function publicError(code) {
  const error = new Error(messages[code] ?? "Cererea a eșuat");
  error.code = code;
  return error;
}
