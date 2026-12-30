import React, { useEffect, useState } from "react";

const IDLE = { status: "idle", results: [], error: null };

export default function SearchPanel({ search, debounceMs, minimumLength, onUnexpectedError }) {
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState(IDLE);

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < minimumLength) {
      setRequest(IDLE);
      return undefined;
    }

    const controller = new AbortController();
    let latestRequest = true;

    const timer = setTimeout(async () => {
      setRequest({ status: "loading", results: [], error: null });
      try {
        const results = await search(trimmed, { signal: controller.signal });
        if (!latestRequest) return;
        setRequest({ status: "success", results, error: null });
      } catch (error) {
        if (!latestRequest) return;
        onUnexpectedError(error);
        setRequest({ status: "error", results: [], error });
      }
    }, debounceMs);

    return () => {
      latestRequest = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, search, debounceMs, minimumLength, onUnexpectedError]);

  const { status, results } = request;

  let message = null;
  if (status === "idle") message = `Introduceți cel puțin ${minimumLength} caractere pentru a căuta.`;
  else if (status === "loading") message = "Se caută...";
  else if (status === "success" && results.length === 0) message = "Niciun rezultat.";
  else if (status === "success") message = `${results.length} rezultate.`;

  return (
    <section>
      <label htmlFor="search-input">Căutare</label>
      <input id="search-input" type="text" value={query} onChange={(event) => setQuery(event.target.value)} />
      {message && <p role="status">{message}</p>}
      {status === "error" && <p role="alert">Căutarea nu este disponibilă.</p>}
      {status === "success" && results.length > 0 && (
        <ul>
          {results.map((result) => (
            <li key={result.id}>{result.title}</li>
          ))}
        </ul>
      )}
    </section>
  );
}