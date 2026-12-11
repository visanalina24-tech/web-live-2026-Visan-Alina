import { DataTypes, Sequelize } from "sequelize";

const WRITABLE_FIELDS = ["title", "body", "archived"];

export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };
  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

export function createNoteStore({ storage, logging = false }) {
  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging: logging ? console.log : false,
  });

  const Note = sequelize.define("Note", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
      set(value) {
        this.setDataValue("title", typeof value === "string" ? value.trim() : value);
      },
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: "",
    },
    archived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  });

  // Obiect simplu, detasat de instanta Sequelize.
  const toPlain = (note) => note.get({ plain: true });

  async function seedRows(seed) {
    for (const row of seed) {
      await Note.create({ title: row.title, body: row.body, archived: row.archived });
    }
  }

  return {
    Note,

    async initialize({ reset = false, seed = [] } = {}) {
      if (reset === true) {
        await Note.sync({ force: true });
        await seedRows(seed);
        return;
      }
      await Note.sync();
      if ((await Note.count()) === 0) {
        await seedRows(seed);
      }
    },

    async list() {
      const notes = await Note.findAll({ order: [["id", "ASC"]] });
      return notes.map(toPlain);
    },

    async findById(id) {
      const note = await Note.findByPk(id);
      return note ? toPlain(note) : null;
    },

    async create({ title, body = "", archived = false }) {
      const note = await Note.create({ title, body, archived });
      return toPlain(note);
    },

    async update(id, changes) {
      const note = await Note.findByPk(id);
      if (!note) return null;

      const picked = {};
      for (const key of WRITABLE_FIELDS) {
        if (Object.hasOwn(changes, key)) picked[key] = changes[key];
      }

      await note.update(picked);
      return toPlain(note);
    },

    async remove(id) {
      const deleted = await Note.destroy({ where: { id } });
      return deleted > 0;
    },

    async close() {
      await sequelize.close();
    },
  };
}