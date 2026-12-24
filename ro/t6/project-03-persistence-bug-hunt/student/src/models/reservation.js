import { DataTypes } from "sequelize";

const trimText = (value) => (typeof value === "string" ? value.trim() : value);

export function defineReservation(sequelize) {
  return sequelize.define("Reservation", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { is: /^[A-Z0-9-]{4,16}$/ },
      set(value) {
        this.setDataValue("code", trimText(value));
      },
    },
    guestName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
      set(value) {
        this.setDataValue("guestName", trimText(value));
      },
    },
    seats: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { isInt: true, min: 1, max: 8 },
    },
  });
}