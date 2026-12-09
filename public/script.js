const API_URL = '/api/movies';
const AUTH_URL = '/api';

// ==========================================
// 1. АУТЕНТИФИКАЦИЯ (КІРУ ЖӘНЕ ТІРКЕЛУ)
// ==========================================

function showAuthMessage(text, isError = false) {
    const msgBox = document.getElementById('auth-message');
    if (!msgBox) return;
    msgBox.textContent = text;
    msgBox.className = isError ? 'error' : 'success';
}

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
    if (res.ok) showAuthMessage(data.message);
    else showAuthMessage(data.error, true);
}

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
        localStorage.setItem('currentUser', username); 
        checkAuth(); 
    } else {
        showAuthMessage(data.error, true);
    }
}

// Жанрларды жүктеп, тізім жасау
async function loadGenres() {
    const res = await fetch('/api/genres');
    const genres = await res.json();
    const container = document.getElementById('genre-options');
    if (!container) return;
    
    container.innerHTML = '';
    genres.forEach(genre => {
        const div = document.createElement('div');
        div.className = 'option-item';
        div.innerHTML = `<input type="checkbox" value="${genre.name}" class="genre-cb" onchange="updateGenreLabel()"> ${genre.name}`;
        container.appendChild(div);
    });
}

// Тізімді ашу/жабу
function toggleGenreDropdown() {
    document.getElementById('genre-options').classList.toggle('show');
}

// Таңдалған жанрлардың атын көрсету
function updateGenreLabel() {
    const selected = Array.from(document.querySelectorAll('.genre-cb:checked')).map(cb => cb.value);
    const label = document.getElementById('genre-label');
    if (selected.length === 0) {
        label.textContent = "Жанрды таңдаңыз...";
    } else {
        label.textContent = selected.join(", ");
    }
}

// Сайттың басқа жерін басқанда тізімді жабу
window.onclick = function(event) {
    if (!event.target.closest('.custom-select-wrapper')) {
        document.getElementById('genre-options').classList.remove('show');
    }
}

function logoutUser() {
    localStorage.removeItem('currentUser');
    checkAuth();
}

function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');
        loadMovies(); 
    } else {
        document.getElementById('auth-section').classList.remove('hidden');
        document.getElementById('main-app').classList.add('hidden');
    }
}

// ==========================================
// 2. ФИЛЬМДЕРМЕН ЖҰМЫС (CRUD + FAVORITES)
// ==========================================

const messageBox = document.getElementById('message-box');

function showMessage(text, isError = false) {
    if (!messageBox) return;
    messageBox.textContent = text;
    messageBox.className = isError ? 'error' : 'success';
    messageBox.classList.remove('hidden');
    setTimeout(() => { messageBox.classList.add('hidden'); }, 3000);
}

let editingMovieId = null;

// Браузерден сүйіктілерді алу
function getFavorites() {
    const favs = localStorage.getItem('my_favorites');
    return favs ? JSON.parse(favs) : [];
}

// Фильмдерді жүктеу және бөлу
async function loadMovies() {
    const res = await fetch(API_URL);
    const movies = await res.json();
    const favIds = getFavorites();
    
    const list = document.getElementById('movie-list');
    const favList = document.getElementById('favorites-list');
    
    list.innerHTML = '';
    if (favList) favList.innerHTML = '';

    movies.forEach(movie => {
        const div = document.createElement('div');
        div.className = 'movie-card';
        
        const isFav = favIds.includes(movie._id);
        const heartIcon = isFav ? '❤️' : '🤍';

        div.innerHTML = `
            <div style="display: flex; justify-content: space-between;">
                <h3>${movie.title} (${movie.year})</h3>
                <button onclick="toggleFavorite('${movie._id}')" style="background: none; border: none; font-size: 24px; cursor: pointer; padding: 0;">${heartIcon}</button>
            </div>
            <p><strong>Жанры:</strong> ${movie.genre}</p>
            <p><strong>Рейтинг:</strong> ⭐ ${movie.rating || 0}/10</p>
            <p>${movie.description || ''}</p>
            <div class="actions">
                <button class="edit-btn" onclick="editMovie('${movie._id}', '${movie.title}', '${movie.genre}', '${movie.year}', '${movie.rating}', '${movie.description || ''}')">Өзгерту</button>
                <button class="delete-btn" onclick="deleteMovie('${movie._id}')">Өшіру</button>
                <!-- ОСЫ ЖАҢА БАТЫРМАНЫ ҚОСЫҢЫЗ -->
                <button style="background-color: #17a2b8; color: white;" onclick="addReview('${movie._id}')">Пікір қалдыру</button>
                <div class="reviews-section" id="reviews-${movie._id}">
                <h4>Пікірлер:</h4>
                <div class="reviews-list">
                </div>
            </div>
        `;
        
        // Сүйікті болса, жоғарыдағы тізімге қосамыз
        if (isFav && favList) {
            const favDiv = div.cloneNode(true);
            favList.appendChild(favDiv);
        }
        
        list.appendChild(div);
    });
    loadReviews();
}

// Сүйіктілерге қосу/өшіру
function toggleFavorite(id) {
    let favs = getFavorites();
    if (favs.includes(id)) {
        favs = favs.filter(favId => favId !== id); // Өшіру
    } else {
        favs.push(id); // Қосу
    }
    localStorage.setItem('my_favorites', JSON.stringify(favs));
    loadMovies(); // Тізімді қайта жүктеу
}

// Іздеу
document.getElementById('search-input').addEventListener('input', (e) => {
    const searchText = e.target.value.toLowerCase();
    const cards = document.querySelectorAll('#movie-list .movie-card');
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
    
    // Таңдалған жанрларды жинау
    const selectedGenres = Array.from(document.querySelectorAll('.genre-cb:checked')).map(cb => cb.value);

    const movieData = {
        title: document.getElementById('title').value,
        genre: selectedGenres, // Массив түрінде жібереміз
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
        
        // Егер өшірілген фильм сүйіктілерде болса, оны да өшіреміз
        let favs = getFavorites();
        if (favs.includes(id)) {
            favs = favs.filter(favId => favId !== id);
            localStorage.setItem('my_favorites', JSON.stringify(favs));
        }
        
        loadMovies();
    }
}

// Пікір қалдыру функциясы
async function addReview(movieId) {
    const author = prompt("Атыңызды жазыңыз:");
    if (!author) return;
    
    const text = prompt("Пікіріңізді жазыңыз:");
    if (!text) return;

    const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movie_id: movieId, author: author, text: text, rating: 5 })
    });

    if (res.ok) {
        alert("Пікіріңіз сәтті қосылды!");
        loadReviews();
    } else {
        alert("Қате кетті!");
    }
}
// Пікірлерді жүктеу және шығару
async function loadReviews() {
    const res = await fetch('/api/reviews'); // Барлық пікірлерді алу
    if (!res.ok) return;
    const reviews = await res.json();

    // Алдымен барлық пікірлер контейнерлерін тазалаймыз
    document.querySelectorAll('.reviews-list').forEach(el => el.innerHTML = '');

    // Әр пікірді өз фильмінің астына қоямыз
    reviews.forEach(review => {
        const container = document.querySelector(`#reviews-${review.movie_id} .reviews-list`);
        if (container) {
            const p = document.createElement('p');
            p.style.fontSize = '13px';
            p.style.color = '#aaa';
            p.style.marginTop = '5px';
            p.innerHTML = `<strong>${review.author}:</strong> ${review.text}`;
            container.appendChild(p);
        }
    });
}
// Бет жүктелгенде бірінші тексеру
checkAuth();
loadGenres();