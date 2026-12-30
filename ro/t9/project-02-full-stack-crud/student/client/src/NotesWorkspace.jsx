import React, { useEffect, useState } from "react";

const EMPTY_EDITOR = { selectedId: null, title: "", body: "" };

export default function NotesWorkspace({ api }) {
  const [notes, setNotes] = useState([]);
  const [loadStatus, setLoadStatus] = useState("loading");
  const [loadError, setLoadError] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [editor, setEditor] = useState(EMPTY_EDITOR);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let latestRequest = true;

    setLoadStatus("loading");
    setLoadError(false);

    api
      .list({ signal: controller.signal })
      .then((list) => {
        if (!latestRequest) return;
        setNotes(list);
        setLoadStatus("ready");
        setEditor((current) =>
          current.selectedId === null || list.some((note) => note.id === current.selectedId)
            ? current
            : EMPTY_EDITOR,
        );
      })
      .catch(() => {
        if (!latestRequest) return;
        setLoadError(true);
        setLoadStatus("ready");
      });

    return () => {
      latestRequest = false;
      controller.abort();
    };
  }, [api, refreshToken]);

  const isNew = editor.selectedId === null;

  let statusMessage = null;
  if (loadStatus === "loading") statusMessage = "Se încarcă notițele...";
  else if (submitting) statusMessage = "Se salvează notița...";
  else if (notes.length === 0 && !loadError) statusMessage = "Nu există notițe încă.";

  function refresh() {
    setRefreshToken((token) => token + 1);
  }

  function startNew() {
    setEditor(EMPTY_EDITOR);
    setFormError("");
  }

  function selectNote(note) {
    setEditor({ selectedId: note.id, title: note.title, body: note.body });
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const title = editor.title.trim();
    const body = editor.body.trim();
    if (!title) {
      setFormError("Titlul este obligatoriu.");
      return;
    }
    const targetId = editor.selectedId;
    setFormError("");
    setSubmitting(true);
    try {
      const saved = targetId === null ? await api.create({ title, body }) : await api.update(targetId, { title, body });
      setNotes((current) =>
        targetId === null ? [...current, saved] : current.map((note) => (note.id === saved.id ? saved : note)),
      );
      setEditor({ selectedId: saved.id, title: saved.title, body: saved.body });
    } catch {
      setFormError("Notița nu a putut fi salvată. Încercați din nou.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    const targetId = editor.selectedId;
    setFormError("");
    setSubmitting(true);
    try {
      await api.remove(targetId);
      setNotes((current) => current.filter((note) => note.id !== targetId));
      setEditor(EMPTY_EDITOR);
    } catch {
      setFormError("Notița nu a putut fi ștearsă. Încercați din nou.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Notițe full-stack</h1>
      <button type="button" onClick={refresh}>
        Reîmprospătează notițele
      </button>
      {statusMessage && <p role="status">{statusMessage}</p>}
      {loadError && <p role="alert">Notițele nu au putut fi încărcate. Încercați din nou.</p>}
      <section aria-label="Lista notițelor">
        <button type="button" onClick={startNew}>
          Notiță nouă
        </button>
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <button type="button" aria-pressed={editor.selectedId === note.id} onClick={() => selectNote(note)}>
                {note.title}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <form onSubmit={handleSubmit}>
        <h2>{isNew ? "Creează notiță" : "Editează notița"}</h2>
        <label htmlFor="note-title">Titlu</label>
        <input
          id="note-title"
          value={editor.title}
          onChange={(event) => setEditor({ ...editor, title: event.target.value })}
        />
        <label htmlFor="note-body">Conținut</label>
        <textarea
          id="note-body"
          value={editor.body}
          onChange={(event) => setEditor({ ...editor, body: event.target.value })}
        />
        {formError && <p role="alert">{formError}</p>}
        <button type="submit" disabled={submitting}>
          Salvează notița
        </button>
        {!isNew && (
          <button type="button" disabled={submitting} onClick={handleDelete}>
            Șterge notița
          </button>
        )}
      </form>
    </main>
  );
}