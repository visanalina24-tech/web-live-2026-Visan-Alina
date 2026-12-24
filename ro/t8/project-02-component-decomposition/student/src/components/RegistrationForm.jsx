import React from "react";

export default function RegistrationForm({ name, seats, error, onNameChange, onSeatsChange, onSubmit }) {
  return (
    <form onSubmit={onSubmit}>
      <h2>Adaugă înregistrarea</h2>
      <label htmlFor="attendee-name">Numele participantului</label>
      <input id="attendee-name" value={name} onChange={(event) => onNameChange(event.target.value)} />
      <label htmlFor="seat-count">Locuri</label>
      <input
        id="seat-count"
        type="number"
        min="1"
        value={seats}
        onChange={(event) => onSeatsChange(event.target.value)}
      />
      <button type="submit">Înregistrează participantul</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}