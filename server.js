require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
// Статикалық файлдарды (HTML, CSS, JS) көрсету үшін
app.use(express.static(path.join(__dirname, 'public')));

// 1. ДЕРЕКҚОРҒА ҚОСЫЛУ (MongoDB)
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/movieDB')
  .then(() => console.log('MongoDB-ға сәтті қосылды'))
  .catch(err => console.log('Дерекқорға қосылу қатесі:', err.message));

// 2. СХЕМАЛАР (Кестелер)
// Users кестесі
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// Movies кестесі
const movieSchema = new mongoose.Schema({
    title: { type: String, required: true },
    genre: { type: String, required: true },
    year: { type: Number, required: true },
    description: { type: String },
    rating: { type: Number, default: 0 },
    isFavorite: { type: Boolean, default: false }
});
const Movie = mongoose.model('Movie', movieSchema);

// 3. АУТЕНТИФИКАЦИЯ (Тіркелу және Кіру)
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.status(400).json({ error: "Бос өрістерді толтырыңыз" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "Сәтті тіркелдіңіз!" });
    } catch (err) {
        res.status(500).json({ error: "Бұл логин бос емес немесе сервер қатесі" });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ error: "Қолданушы табылмады" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: "Құпия сөз қате" });

        res.json({ message: "Сәтті кірдіңіз!", userId: user._id });
    } catch (err) {
        res.status(500).json({ error: "Сервер қатесі" });
    }
});

// 4. CRUD ОПЕРАЦИЯЛАРЫ (Фильмдер үшін)
app.get('/api/movies', async (req, res) => {
    try {
        const movies = await Movie.find();
        res.json(movies);
    } catch (err) {
        res.status(500).json({ error: "Деректерді алу қатесі" });
    }
});

app.post('/api/movies', async (req, res) => {
    try {
        const { title, genre, year, description, rating } = req.body;
        if (!title || !genre || !year) return res.status(400).json({ error: "Міндетті өрістерді толтырыңыз" });
        
        const newMovie = new Movie({ title, genre, year, description, rating });
        await newMovie.save();
        res.status(201).json({ message: "Фильм сәтті сақталды!", movie: newMovie });
    } catch (err) {
        res.status(500).json({ error: "Сақтау кезінде қате кетті" });
    }
});

app.put('/api/movies/:id', async (req, res) => {
    try {
        const updatedMovie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json({ message: "Фильм сәтті өзгертілді!", movie: updatedMovie });
    } catch (err) {
        res.status(500).json({ error: "Өзгерту кезінде қате кетті" });
    }
});

app.delete('/api/movies/:id', async (req, res) => {
    try {
        await Movie.findByIdAndDelete(req.params.id);
        res.json({ message: "Фильм сәтті өшірілді!" });
    } catch (err) {
        res.status(500).json({ error: "Өшіру кезінде қате кетті" });
    }
});

// Серверді қосу
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Сервер http://localhost:${PORT} портында жұмыс істеп тұр`);
});