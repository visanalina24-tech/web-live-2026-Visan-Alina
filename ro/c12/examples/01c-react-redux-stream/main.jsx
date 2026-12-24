// Urmărește traseul de la un EventSource prin Redux la zece selectori. Compară numărul de afișări când altă filă modifică widgetul 7.
import { memo, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Provider, useDispatch, useSelector } from "react-redux";
import { store, snapshot, changed } from "./store.js";

function BoardStream() {
  const dispatch = useDispatch();
  const [status, setStatus] = useState("Conectare");

  useEffect(() => {
    const source = new EventSource("/board/events");
    source.addEventListener("snapshot", (event) => {
      dispatch(snapshot(JSON.parse(event.data)));
      setStatus("Conectat");
    });
    source.addEventListener("changed", (event) =>
      dispatch(changed(JSON.parse(event.data))),
    );
    source.onerror = () => setStatus("Reconectare");
    return () => source.close();
  }, [dispatch]);

  return <span role="status">{status}</span>;
}

function Connection() {
  const [live, setLive] = useState(true);
  return (
    <p>
      <button id="pause" onClick={() => setLive(!live)}>
        {live ? "Oprește fluxul" : "Reia fluxul"}
      </button>{" "}
      {live ? <BoardStream /> : "Flux oprit · valori din cache"}
    </p>
  );
}

const Widget = memo(function Widget({ id }) {
  const value = useSelector((state) => state.widgets.byId[id]);
  const count = useRef(null);
  // Numără afișările fără să declanșezi o nouă randare.
  useEffect(() => {
    count.current.textContent = Number(count.current.textContent) + 1;
  });

  async function increment() {
    const response = await fetch(`/board/${id}/increment`, { method: "POST" }).catch(
      () => null,
    );
    if (!response?.ok) {
      alert("Actualizare neconfirmată");
    }
  }

  return (
    <li value={id}>
      <output>{value}</output> <button onClick={increment}>+1</button>{" "}
      <small>
        Afișări: <span ref={count} />
      </small>
    </li>
  );
});

function Dashboard() {
  const [visible, setVisible] = useState(true);
  const ready = useSelector((state) => state.widgets.byId[1] !== undefined);
  return (
    <>
      <h1>Un flux, zece widgeturi</h1>
      <Connection />
      <button id="toggle" onClick={() => setVisible(!visible)}>
        Ascunde / arată 7
      </button>
      {ready && (
        <ol>
          {Array.from({ length: 10 }, (_, index) => {
            const id = index + 1;
            if (id === 7 && !visible) {
              return null;
            }
            return <Widget key={id} id={id} />;
          })}
        </ol>
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <Dashboard />
  </Provider>,
);
