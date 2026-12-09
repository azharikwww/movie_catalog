require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');
const { type } = require('os');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/movieDB')
  .then(() => console.log('MongoDB-ға сәтті қосылды'))
  .catch(err => console.log('Дерекқорға қосылу қатесі:', err.message));

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {type: String, default:'user'}
});
const User = mongoose.model('User', userSchema);

const movieSchema = new mongoose.Schema({
    title: { type: String, required: true },
    genre: [{ type: String }],
    year: { type: Number, required: true },
    description: { type: String },
    rating: { type: Number, default: 0 }
});
const Movie = mongoose.model('Movie', movieSchema);

const genreSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true }
});
const Genre = mongoose.model('Genre', genreSchema);

const reviewSchema = new mongoose.Schema({
    movie_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
    author: { type: String, required: true },
    text: { type: String, required: true },
    rating: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});
const Review = mongoose.model('Review', reviewSchema);

app.post('/api/register', async (req, res) => {
    try {
        const { username, password, adminCode } = req.body; // adminCode-ты қосамыз
        if (!username || !password) return res.status(400).json({ error: "Бос өрістерді толтырыңыз" });

        let role = 'user';
        if (adminCode === 'SUPERADMIN2026') {
            role = 'admin';
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword, role });
        await newUser.save();
        
        res.status(201).json({ message: `Сәтті тіркелдіңіз! Сіздің рөліңіз: ${role}` });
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

// 4. ФИЛЬМДЕР (CRUD)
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
        if (!title || !year) return res.status(400).json({ error: "Міндетті өрістерді толтырыңыз" });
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

// 5. ЖАНРЛАР
app.get('/api/genres', async (req, res) => {
    try {
        const genres = await Genre.find();
        res.json(genres);
    } catch (err) {
        res.status(500).json({ error: "Жанрларды алу қатесі" });
    }
});

app.post('/api/genres', async (req, res) => {
    try {
        const newGenre = new Genre({ name: req.body.name });
        await newGenre.save();
        res.status(201).json(newGenre);
    } catch (err) {
        res.status(500).json({ error: "Жанр қосу қатесі" });
    }
});

// 6. ПІКІРЛЕР
// Барлық пікірлерді алу (script.js үшін)
app.get('/api/reviews', async (req, res) => {
    try {
        const reviews = await Review.find();
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: "Пікірлерді алу қатесі" });
    }
});

// Белгілі бір фильмнің пікірлерін алу
app.get('/api/reviews/:movie_id', async (req, res) => {
    try {
        const reviews = await Review.find({ movie_id: req.params.movie_id });
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: "Пікірлерді алу қатесі" });
    }
});

// Жаңа пікір қосу
app.post('/api/reviews', async (req, res) => {
    try {
        const { movie_id, author, text, rating } = req.body;
        const newReview = new Review({ movie_id, author, text, rating });
        await newReview.save();
        res.status(201).json({ message: "Пікір сәтті қосылды!" });
    } catch (err) {
        res.status(500).json({ error: "Пікір қосу қатесі" });
    }
});

// СЕРВЕРДІ ҚОСУ
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Сервер http://localhost:${PORT} портында жұмыс істеп тұр`);
});