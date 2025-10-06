const { Sequelize, DataTypes } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.PGDATABASE,
  process.env.PGUSER,
  process.env.PGPASSWORD,
  {
    host: process.env.PGHOST,
    port: process.env.PGPORT,
    dialect: 'postgres',
    logging: false,
  }
);

// Пользователь
const User = sequelize.define('User', {
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  password_hash: { type: DataTypes.STRING, allowNull: false },
  balance: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'users', timestamps: true, createdAt: 'created_at', updatedAt: false });

// Кейс
const Case = sequelize.define('Case', {
  name: { type: DataTypes.STRING, allowNull: false },
  price: { type: DataTypes.INTEGER, allowNull: false },
  image_url: { type: DataTypes.TEXT },
}, { tableName: 'cases', timestamps: false });

// Предмет (рыба или снаряжение)
const Item = sequelize.define('Item', {
  name: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.STRING, allowNull: false }, // рыба/снаряжение
  rarity: { type: DataTypes.STRING, allowNull: false },
  image_url: { type: DataTypes.TEXT },
}, { tableName: 'items', timestamps: false });

// Инвентарь пользователя (много одинаковых предметов у одного пользователя)
const UserItem = sequelize.define('UserItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  date_won: { type: DataTypes.DATE, defaultValue: Sequelize.NOW },
  // user_id и item_id будут добавлены через belongsTo/foreignKey
}, { tableName: 'user_items', timestamps: false });

// Связи
Case.hasMany(Item, { foreignKey: 'case_id' });
Item.belongsTo(Case, { foreignKey: 'case_id' });

User.belongsToMany(Item, { through: UserItem, foreignKey: 'user_id' });
Item.belongsToMany(User, { through: UserItem, foreignKey: 'item_id' });
UserItem.belongsTo(User, { foreignKey: 'user_id' });
UserItem.belongsTo(Item, { foreignKey: 'item_id' });

module.exports = { sequelize, User, Case, Item, UserItem }; 