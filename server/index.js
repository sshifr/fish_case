const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sequelize, Case, Item, User, UserItem } = require('./models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// --- AUTH ---
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  const exists = await User.findOne({ where: { email } });
  if (exists) return res.status(409).json({ error: 'User already exists' });
  const password_hash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password_hash, balance: 500 }); // стартовый капитал
  res.status(201).json({ id: user.id, email: user.email, balance: user.balance });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, email: user.email } });
});

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'No token' });
  const token = auth.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ id: user.id, email: user.email, balance: user.balance });
});

// --- CRUD для кейсов ---
app.get('/api/cases', async (req, res) => {
  const cases = await Case.findAll();
  res.json(cases);
});
app.get('/api/cases/:id', async (req, res) => {
  const kase = await Case.findByPk(req.params.id);
  if (!kase) return res.status(404).json({ error: 'Case not found' });
  res.json(kase);
});
app.post('/api/cases', async (req, res) => {
  const kase = await Case.create(req.body);
  res.status(201).json(kase);
});
app.put('/api/cases/:id', async (req, res) => {
  const kase = await Case.findByPk(req.params.id);
  if (!kase) return res.status(404).json({ error: 'Case not found' });
  await kase.update(req.body);
  res.json(kase);
});
app.delete('/api/cases/:id', async (req, res) => {
  const kase = await Case.findByPk(req.params.id);
  if (!kase) return res.status(404).json({ error: 'Case not found' });
  await kase.destroy();
  res.json({ success: true });
});

// --- CRUD для предметов ---
app.get('/api/items', async (req, res) => {
  const items = await Item.findAll();
  res.json(items);
});
app.get('/api/items/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});
app.post('/api/items', async (req, res) => {
  const item = await Item.create(req.body);
  res.status(201).json(item);
});
app.put('/api/items/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  await item.update(req.body);
  res.json(item);
});
app.delete('/api/items/:id', async (req, res) => {
  const item = await Item.findByPk(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  await item.destroy();
  res.json({ success: true });
});

// --- CRUD для пользователей ---
app.get('/api/users', async (req, res) => {
  const users = await User.findAll();
  res.json(users);
});
app.get('/api/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});
app.post('/api/users', async (req, res) => {
  const user = await User.create(req.body);
  res.status(201).json(user);
});
app.put('/api/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  await user.update(req.body);
  res.json(user);
});
app.delete('/api/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  await user.destroy();
  res.json({ success: true });
});

// --- CRUD для user_items (инвентарь пользователя) ---
app.get('/api/user_items', async (req, res) => {
  const userItems = await UserItem.findAll({ include: [User, Item] });
  res.json(userItems);
});
app.get('/api/user_items/user/:user_id', async (req, res) => {
  const userItems = await UserItem.findAll({
    where: { user_id: req.params.user_id },
    include: [Item]
  });
  res.json(userItems);
});
app.post('/api/user_items', async (req, res) => {
  const userItem = await UserItem.create(req.body);
  res.status(201).json(userItem);
});
app.delete('/api/user_items/:id', async (req, res) => {
  const userItem = await UserItem.findByPk(req.params.id);
  if (!userItem) return res.status(404).json({ error: 'UserItem not found' });
  await userItem.destroy();
  res.json({ success: true });
});

// --- Продажа предмета из инвентаря ---
app.post('/api/user_items/:id/sell', authMiddleware, async (req, res) => {
  const userItem = await UserItem.findByPk(req.params.id, { include: [Item, User] });
  if (!userItem) return res.status(404).json({ error: 'UserItem not found' });
  if (userItem.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  // Цена продажи: например, 50% от цены кейса или фиксированная стоимость
  // Здесь используем поле price у предмета, если есть, иначе 50
  let sellPrice = 50;
  if (userItem.Item && userItem.Item.price) {
    sellPrice = Math.floor(userItem.Item.price * 0.5);
  }

  // Начисляем баланс
  const user = await User.findByPk(req.user.id);
  user.balance += sellPrice;
  await user.save();

  // Удаляем предмет из инвентаря
  await userItem.destroy();

  res.json({ success: true, balance: user.balance, sellPrice });
});

// --- Открытие кейса ---
app.post('/api/cases/:id/open', authMiddleware, async (req, res) => {
  try {
    const kase = await Case.findByPk(req.params.id);
    if (!kase) {
      console.error('Кейс не найден:', req.params.id);
      return res.status(404).json({ error: 'Case not found' });
    }
    const user = await User.findByPk(req.user.id);
    if (!user) {
      console.error('Пользователь не найден:', req.user.id);
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.balance < kase.price) {
      console.error('Недостаточно баланса:', user.balance, '<', kase.price);
      return res.status(400).json({ error: 'Not enough balance' });
    }

    // Получаем предметы этого кейса
    const items = await Item.findAll({ where: { case_id: kase.id } });
    console.log('Предметы кейса:', items.map(i => ({ id: i.id, name: i.name, rarity: i.rarity })));
    if (!items.length) {
      console.error('Нет предметов в кейсе:', kase.id);
      return res.status(400).json({ error: 'No items in case' });
    }

    // Выбираем предмет с учётом редкости
    const rarityWeights = { common: 60, rare: 25, epic: 10, legendary: 5 };
    const pool = [];
    for (const item of items) {
      const weight = rarityWeights[item.rarity] || 1;
      for (let i = 0; i < weight; i++) pool.push(item);
    }
    const wonItem = pool[Math.floor(Math.random() * pool.length)];
    console.log('Выпавший предмет:', wonItem ? { id: wonItem.id, name: wonItem.name } : null);

    // Списываем баланс
    user.balance -= kase.price;
    await user.save();

    // Записываем выигранный предмет
    console.log('UserItem.create параметры:', { user_id: user.id, item_id: wonItem.id });
    const userItem = await UserItem.create({ user_id: user.id, item_id: wonItem.id });

    // Возвращаем предмет как plain object
    res.json({ item: wonItem.get ? wonItem.get({ plain: true }) : wonItem, userItem });
  } catch (e) {
    console.error('Ошибка открытия кейса:', e);
    res.status(500).json({ error: 'Ошибка открытия кейса', details: e.message });
  }
});

sequelize.sync().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}); 