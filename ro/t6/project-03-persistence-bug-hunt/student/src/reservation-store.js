import { UniqueConstraintError, ValidationError } from "sequelize";
import { PersistenceConflictError, PersistenceValidationError } from "./errors.js";

export async function createReservation(Reservation, input) {
  try {
    const reservation = await Reservation.create(input);
    // Obiect simplu, independent de instanta Sequelize.
    return { ...reservation.get({ plain: true }) };
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new PersistenceConflictError();
    if (error instanceof ValidationError) throw new PersistenceValidationError();
    throw error;
  }
}