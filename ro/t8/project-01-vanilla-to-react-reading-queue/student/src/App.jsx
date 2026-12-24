import React, { useEffect, useState } from "react";

const STORAGE_KEY = "reading-queue";

const FILTERS = [
  { name: "all", label: "Toate" },
  { name: "remaining", label: "Rămase" },
  { name: "read", label: "Citite" },
];

function isValidItem(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.id !== "" &&
    typeof item.title === "string" &&
    item.title !== "" &&
    typeof item.read === "boolean"
  );
}

function readItems(storage, initialItems) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null || raw === undefined) return initialItems;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return initialItems;
  }
  if (!Array.isArray(parsed) || !parsed.every(isValidItem)) return initialItems;
  return parsed;
}

function matchesFilter(item, filter) {
  if (filter === "read") return item.read;
  if (filter === "remaining") return !item.read;
  return true;
}

function QueueForm({ onAdd }) {
  const [title, setTitle] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setTitle("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Titlul cărții
        <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <button>Adaugă cartea</button>
    </form>
  );
}

function QueueFilter({ filter, counts, onChange }) {
  return (
    <div className="filters" aria-label="Filtre de lectură">
      {FILTERS.map(({ name, label }) => (
        <button key={name} type="button" aria-pressed={filter === name} onClick={() => onChange(name)}>
          {`${label} (${counts[name]})`}
        </button>
      ))}
    </div>
  );
}

function QueueItem({ item, onToggle, onRemove }) {
  return (
    <li>
      <label>
        <input type="checkbox" checked={item.read} onChange={() => onToggle(item.id)} />
        {item.title}
      </label>
      <button onClick={() => onRemove(item.id)}>{`Elimină ${item.title}`}</button>
    </li>
  );
}

function QueueList({ items, onToggle, onRemove }) {
  if (items.length === 0) {
    return (
      <div className="list">
        <p role="status">Nu există cărți în această vedere.</p>
      </div>
    );
  }
  return (
    <div className="list">
      <ul>
        {items.map((item) => (
          <QueueItem key={item.id} item={item} onToggle={onToggle} onRemove={onRemove} />
        ))}
      </ul>
    </div>
  );
}

export default function ReadingQueue({ storage, initialItems, createItemId }) {
  const [items, setItems] = useState(() => readItems(storage, initialItems));
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, storage]);

  const counts = {
    all: items.length,
    remaining: items.filter((item) => !item.read).length,
    read: items.filter((item) => item.read).length,
  };
  const visibleItems = items.filter((item) => matchesFilter(item, filter));

  function addItem(title) {
    const id = createItemId();
    setItems((current) => [...current, { id, title, read: false }]);
  }

  function toggleItem(id) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: !item.read } : item)));
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <main>
      <h1>Coada de lectură</h1>
      <QueueForm onAdd={addItem} />
      <QueueFilter filter={filter} counts={counts} onChange={setFilter} />
      <QueueList items={visibleItems} onToggle={toggleItem} onRemove={removeItem} />
    </main>
  );
}