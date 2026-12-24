import { DataTypes, UniqueConstraintError } from "sequelize";
import {
  ConferenceEntityNotFoundError,
  RegistrationExistsError,
} from "./errors.js";

const TICKET_TYPES = ["standard", "student", "speaker"];

export function defineConferenceModel(sequelize) {
  const Conference = sequelize.define("Conference", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  });

  const Session = sequelize.define("Session", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    startsAt: { type: DataTypes.DATE, allowNull: false },
    conferenceId: { type: DataTypes.INTEGER, allowNull: false },
  });

  const Attendee = sequelize.define("Attendee", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
  });

  const Registration = sequelize.define("Registration", {
    sessionId: { type: DataTypes.INTEGER, allowNull: false },
    attendeeId: { type: DataTypes.INTEGER, allowNull: false },
    ticketType: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { isIn: [TICKET_TYPES] },
    },
    registeredAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  // Conferinta 1 - N Sesiuni: cheia externa sta pe Session.
  Conference.hasMany(Session, {
    as: "sessions",
    foreignKey: { name: "conferenceId", allowNull: false },
    onDelete: "CASCADE",
  });
  Session.belongsTo(Conference, {
    as: "conference",
    foreignKey: { name: "conferenceId", allowNull: false },
    onDelete: "CASCADE",
  });

  // Sesiune N - N Participant, prin Registration (cheile sunt simetrice).
  Session.belongsToMany(Attendee, {
    through: Registration,
    as: "attendees",
    foreignKey: { name: "sessionId", allowNull: false },
    otherKey: { name: "attendeeId", allowNull: false },
    onDelete: "CASCADE",
  });
  Attendee.belongsToMany(Session, {
    through: Registration,
    as: "sessions",
    foreignKey: { name: "attendeeId", allowNull: false },
    otherKey: { name: "sessionId", allowNull: false },
    onDelete: "CASCADE",
  });

  // Asocieri directe, pentru interogarea explicita a legaturii.
  Session.hasMany(Registration, {
    foreignKey: { name: "sessionId", allowNull: false },
    onDelete: "CASCADE",
  });
  Attendee.hasMany(Registration, {
    foreignKey: { name: "attendeeId", allowNull: false },
    onDelete: "CASCADE",
  });

  return { Conference, Session, Attendee, Registration };
}

export async function listSessionsWithRegistrations(models, { conferenceId }) {
  const { Session, Attendee } = models;
  return Session.findAll({
    where: { conferenceId },
    include: [
      {
        model: Attendee,
        as: "attendees",
        attributes: ["id", "email"],
        through: { attributes: ["ticketType", "registeredAt"] },
      },
    ],
    order: [
      ["startsAt", "ASC"],
      ["id", "ASC"],
      [{ model: Attendee, as: "attendees" }, "id", "ASC"],
    ],
  });
}

export async function registerAttendee(
  models,
  { sessionId, attendeeId, ticketType },
) {
  const { Session, Attendee, Registration } = models;

  const session = await Session.findByPk(sessionId);
  if (!session) throw new ConferenceEntityNotFoundError("session");

  const attendee = await Attendee.findByPk(attendeeId);
  if (!attendee) throw new ConferenceEntityNotFoundError("attendee");

  try {
    const registration = await Registration.create({
      sessionId: session.id,
      attendeeId: attendee.id,
      ticketType,
    });
    return registration.get({ plain: true });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new RegistrationExistsError();
    throw error;
  }
}