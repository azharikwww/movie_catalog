const API_URL = '/api/movies';
const AUTH_URL = '/api'; // Логин және тіркелу үшін

// ==========================================
// 1. АУТЕНТИФИКАЦИЯ (КІРУ ЖӘНЕ ТІРКЕЛУ)
// ==========================================

function showAuthMessage(text, isError = false) {
    const msgBox = document.getElementById('auth-message');
    msgBox.textContent = text;
    msgBox.className = isError ? 'error' : 'success';
}

// Тіркелу функциясы
async function registerUser() {
    const username = document.getElementById('auth-username').value;
    const password = document.getElementById('auth-password').value;

    if (!username || !password) return showAuthMessage("Логин мен құпия сөзді толтырыңыз", true);

    const res = await fetch(`${AUTH_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (res.ok) {
        showAuthMessage(data.message); // "Сәтті тіркелдіңіз!"
    } else {
        showAuthMessage(data.error, true);
    }
}

// Кіру функциясы
async function loginUser() {
    const username = document.getElementById('auth-username').value;
    const password = document.getElementById('auth-password').value;

    if (!username || !password) return showAuthMessage("Логин мен құпия сөзді толтырыңыз", true);

    const res = await fetch(`${AUTH_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (res.ok) {
        // Сәтті кіргенде, негізгі сайтты ашып, логинді сақтаймыз
        localStorage.setItem('currentUser', username); 
        checkAuth(); 
    } else {
        showAuthMessage(data.error, true); // "Құпия сөз қате"
    }
}

// Шығу функциясы
function logoutUser() {
    localStorage.removeItem('currentUser');
    checkAuth();
}

// Пайдаланушының кіргенін тексеру
function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');
        loadMovies(); // Фильмдерді жүктеу
    } else {
        document.getElementById('auth-section').classList.remove('hidden');
        document.getElementById('main-app').classList.add('hidden');
    }
}

// ==========================================
// 2. ФИЛЬМДЕРМЕН ЖҰМЫС (CRUD)
// ==========================================

const messageBox = document.getElementById('message-box');

function showMessage(text, isError = false) {
    messageBox.textContent = text;
    messageBox.className = isError ? 'error' : 'success';
    messageBox.classList.remove('hidden');
    setTimeout(() => { messageBox.classList.add('hidden'); }, 3000);
}

let editingMovieId = null;

// Фильмдерді жүктеу
async function loadMovies() {
    const res = await fetch(API_URL);
    const movies = await res.json();
    const list = document.getElementById('movie-list');
    list.innerHTML = '';

    movies.forEach(movie => {
        const div = document.createElement('div');
        div.className = 'movie-card';
        div.innerHTML = `
            <h3>${movie.title} (${movie.year})</h3>
            <p><strong>Жанры:</strong> ${movie.genre}</p>
            <p><strong>Рейтинг:</strong> ⭐ ${movie.rating || 0}/10</p>
            <p>${movie.description || ''}</p>
            <div class="actions">
                <button class="edit-btn" onclick="editMovie('${movie._id}', '${movie.title}', '${movie.genre}', '${movie.year}', '${movie.rating}', '${movie.description || ''}')">Өзгерту</button>
                <button class="delete-btn" onclick="deleteMovie('${movie._id}')">Өшіру</button>
            </div>
        `;
        list.appendChild(div);
    });
}

// Іздеу
document.getElementById('search-input').addEventListener('input', (e) => {
    const searchText = e.target.value.toLowerCase();
    const cards = document.querySelectorAll('.movie-card');
    cards.forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        card.style.display = title.includes(searchText) ? 'block' : 'none';
    });
});

// Өзгертуге дайындау
function editMovie(id, title, genre, year, rating, description) {
    document.getElementById('title').value = title;
    document.getElementById('genre').value = genre;
    document.getElementById('year').value = year;
    document.getElementById('rating').value = rating;
    document.getElementById('description').value = description;
    
    editingMovieId = id; 
    document.querySelector('#movie-form button').textContent = "Өзгерістерді сақтау (PUT)";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Қосу немесе өзгерту (POST/PUT)
document.getElementById('movie-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const movieData = {
        title: document.getElementById('title').value,
        genre: document.getElementById('genre').value,
        year: document.getElementById('year').value,
        rating: document.getElementById('rating').value || 0,
        description: document.getElementById('description').value
    };

    let url = API_URL;
    let method = 'POST';

    if (editingMovieId) {
        url = `${API_URL}/${editingMovieId}`;
        method = 'PUT';
    }

    const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movieData)
    });

    const data = await res.json();
    if (res.ok) {
        showMessage(data.message);
        document.getElementById('movie-form').reset();
        document.querySelector('#movie-form button').textContent = "Сақтау (POST)";
        editingMovieId = null;
        loadMovies();
    } else {
        showMessage(data.error, true);
    }
});

// Өшіру (DELETE)
async function deleteMovie(id) {
    if (!confirm('Бұл фильмді өшіруге сенімдісіз бе?')) return;
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
        showMessage(data.message);
        loadMovies();
    }
}

// Бет жүктелгенде бірінші тексеру
checkAuth();