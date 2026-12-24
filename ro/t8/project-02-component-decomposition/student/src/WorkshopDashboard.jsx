import React, { useState } from "react";
import WorkshopToolbar from "./components/WorkshopToolbar.jsx";
import CapacitySummary from "./components/CapacitySummary.jsx";
import RegistrationForm from "./components/RegistrationForm.jsx";
import AttendeeList from "./components/AttendeeList.jsx";

function matchesTitle(workshop, text) {
  return workshop.title.toLowerCase().includes(text.toLowerCase());
}

export default function WorkshopDashboard({ initialWorkshops, createRegistrationId }) {
  const [workshops, setWorkshops] = useState(() => structuredClone(initialWorkshops));
  const [selectedId, setSelectedId] = useState(initialWorkshops[0].id);
  const [filter, setFilter] = useState("");
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("1");
  const [error, setError] = useState("");

  const filtered = workshops.filter((workshop) => matchesTitle(workshop, filter));
  const selected = workshops.find((workshop) => workshop.id === selectedId);
  const usedSeats = selected.registrations.reduce((sum, registration) => sum + registration.seats, 0);
  const remainingSeats = selected.capacity - usedSeats;

  function changeFilter(value) {
    setFilter(value);
    const matches = workshops.filter((workshop) => matchesTitle(workshop, value));
    if (matches.length && !matches.some((workshop) => workshop.id === selectedId)) {
      setSelectedId(matches[0].id);
    }
  }

  function submit(event) {
    event.preventDefault();
    const normalized = name.trim();
    const count = Number(seats);
    if (!normalized || !Number.isInteger(count) || count < 1) {
      setError("Introduceți un nume și un număr valid de locuri.");
      return;
    }
    if (count > remainingSeats) {
      setError("Nu au rămas suficiente locuri.");
      return;
    }
    const registration = { id: createRegistrationId(), name: normalized, seats: count };
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? { ...workshop, registrations: [...workshop.registrations, registration] }
          : workshop,
      ),
    );
    setName("");
    setSeats("1");
    setError("");
  }

  function removeRegistration(id) {
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? { ...workshop, registrations: workshop.registrations.filter((registration) => registration.id !== id) }
          : workshop,
      ),
    );
  }

  return (
    <main>
      <h1>Panoul atelierelor</h1>
      <WorkshopToolbar
        filter={filter}
        onFilterChange={changeFilter}
        workshops={filtered}
        selectedId={selectedId}
        onSelectWorkshop={setSelectedId}
      />
      {filtered.length === 0 ? (
        <p role="status">Niciun atelier nu corespunde.</p>
      ) : (
        <>
          <CapacitySummary
            title={selected.title}
            usedSeats={usedSeats}
            capacity={selected.capacity}
            remainingSeats={remainingSeats}
          />
          <RegistrationForm
            name={name}
            seats={seats}
            error={error}
            onNameChange={setName}
            onSeatsChange={setSeats}
            onSubmit={submit}
          />
          <AttendeeList registrations={selected.registrations} onRemove={removeRegistration} />
        </>
      )}
    </main>
  );
}