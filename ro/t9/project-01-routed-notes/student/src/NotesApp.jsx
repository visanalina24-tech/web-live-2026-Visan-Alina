import React, { useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";

function MissingNote() {
  return (
    <main>
      <h1>Notița nu a fost găsită</h1>
      <p role="status">Nu există nicio notiță cu acest identificator.</p>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main>
      <h1>Pagina nu a fost găsită</h1>
      <p role="status">Adresa introdusă nu corespunde niciunei pagini.</p>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function NoteListPage({ store }) {
  const notes = store.list();
  return (
    <main>
      <h1>Notițe</h1>
      <Link to="/notes/new">Notiță nouă</Link>
      {notes.length === 0 ? (
        <p role="status">Nu există notițe încă.</p>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <Link to={`/notes/${note.id}`}>{note.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function NoteDetailPage({ store }) {
  const { noteId } = useParams();
  const note = store.get(noteId);
  if (!note) return <MissingNote />;
  return (
    <main>
      <h1>{note.title}</h1>
      <p>{note.body}</p>
      <Link to={`/notes/${noteId}/edit`}>Editează notița</Link>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

function NoteForm({ heading, initialTitle, initialBody, cancelTo, onSubmit }) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle) {
      setError("Titlul este obligatoriu.");
      return;
    }
    setError("");
    onSubmit({ title: cleanTitle, body: cleanBody });
  }

  return (
    <main>
      <h1>{heading}</h1>
      <form onSubmit={handleSubmit}>
        <label htmlFor="note-title">Titlu</label>
        <input
          id="note-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? "note-error" : undefined}
        />
        <label htmlFor="note-body">Conținut</label>
        <textarea id="note-body" value={body} onChange={(event) => setBody(event.target.value)} />
        {error && (
          <p id="note-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit">Salvează notița</button>
        <Link to={cancelTo}>Anulează</Link>
      </form>
    </main>
  );
}

function NewNotePage({ store }) {
  const navigate = useNavigate();

  function handleSubmit(values) {
    const created = store.create(values);
    navigate(`/notes/${created.id}`, { replace: true });
  }

  return (
    <NoteForm heading="Notiță nouă" initialTitle="" initialBody="" cancelTo="/notes" onSubmit={handleSubmit} />
  );
}

function EditNotePage({ store }) {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const note = store.get(noteId);

  function handleSubmit(values) {
    store.update(noteId, values);
    navigate(`/notes/${noteId}`, { replace: true });
  }

  if (!note) return <MissingNote />;
  return (
    <NoteForm
      key={noteId}
      heading="Editează notița"
      initialTitle={note.title}
      initialBody={note.body}
      cancelTo={`/notes/${noteId}`}
      onSubmit={handleSubmit}
    />
  );
}

export default function NotesApp({ store }) {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/notes" replace />} />
      <Route path="/notes" element={<NoteListPage store={store} />} />
      <Route path="/notes/new" element={<NewNotePage store={store} />} />
      <Route path="/notes/:noteId" element={<NoteDetailPage store={store} />} />
      <Route path="/notes/:noteId/edit" element={<EditNotePage store={store} />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}