import './style.css'

const grid = document.getElementById('movieGrid');
const message = document.getElementById("message");
const button = document.getElementById("loadMoreButton");

const API_KEY = import.meta.env.VITE_API;
const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

let genres = [];
let selectedGenre = "";
let searchText = "";
let currentPage = 1;
let heroMovies = [];
let acitveIndex = 0;
let requestNumber = 0;
let searchTimer;

async function fetchData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Api error ${response.status}`)
  }

  return await response.json()
}

async function loadMovies(page) {
  
  requestNumber++;
  const myRequest = requestNumber;

  if (page === 1) {
      grid.innerHTML = "";
      button.classList.add("hidden");
      document.getElementById("hero").classList.add("hidden");
  }

  message.textContent = "Loading The Movies";
  button.disabled = true;
  showHeading();
  
  try {
    const data = await fetchData(getMovieUrl(page)); 
    if (myRequest !== requestNumber) return;

    currentPage = page;
    message.textContent = "";
    showMovies(data.results);

    if (page === 1 && searchText === "" && selectedGenre === "") {
      showHero(data.results);
    }

    if (page === 1 && data.results.length === 0) {
      message.textContent = "No Movies Found"
    }

    //TMBD only allows 500 pages soo..
    if (currentPage < data.total_pages && currentPage < 500) {
      button.classList.remove("hidden");
    } else {
      button.classList.add("hidden");
    }
  } catch (error) {
    if (myRequest !== requestNumber) return;
    showError(error);
  }

  button.disabled = false;
}

function getMovieUrl(page){
  if (searchText !== "") {
    return API_URL + "/search/movie?api_key=" + API_KEY + "&query=" + encodeURIComponent(searchText) + "&page=" + page;
  }

  let url = API_URL + "/discover/movie?api_key=" + API_KEY + "&sort_by=popularity.desc&page=" + page;

  if (selectedGenre !== "") {
     url += "&with_genres=" + selectedGenre;
  }

  return url;
}

// Helper Functions
function safeText(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getPoster(movie) {
  if (movie.poster_path) {
    return ('<img src="' + IMAGE_URL + movie.poster_path + '" alt="' + safeText(movie.title) + '" loading="lazy" onload="this.classList.add(\'is-loaded\')" ' + 'class="poster-anim w-full h-full object-cover opacity-0 scale-105 transition duration-700 ease-out">'
    );
  }
  return '<div class="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500">No Poster</div>';
}

function getYear(movie) {
  if (movie.release_date) {
    return movie.release_date.slice(0, 4);
  }

  return "Year Unknown";
}

function getRating(movie) {
  if (movie.vote_average) {
    return "★ " + movie.vote_average.toFixed(1);
  }

  return "Rating Not Found";
}

function getGenreNames(ids) {
  let names = [];

  for (let genre of genres) {
    if (ids.includes(genre.id)) {
      names.push(genre.name);
    }
  }
  return names.slice(0, 3).join(", ");
}

function showMovies(movies) {
  for (let movie of movies) {
    const card = document.createElement("button");
    card.className = "group min-w-0 text-left cursor-pointer";

    card.innerHTML = '<div class="aspect-2/3 overflow-hidden rounded-2xl bg-gray-100 transition duration-500 group-hover:-translate-y-1.5 group-hover:shadow-2xl">' + 
      getPoster(movie) + 
      '</div>' + 
      '<h3 class="mt-4 font-semibold truncate">' + 
      safeText(movie.title) + '</h3>' + 
      '<div class="mt-1 flex justify-between text-sm text-gray-500">' + 
      '<span>' + getYear(movie) + '</span>' + 
      '<span>' + getRating(movie) + '</span>' + 
      '</div>'

    card.onclick = function () {
      openPopup(movie);
    }

    grid.appendChild(card);
  }
}

function loadMore() {
  loadMovies(currentPage + 1);
}

function showError(error) {
  let text = error.message;

  if (error.name === "Type Error") {
    text = "Cannot connect to the TMBD API. Check Your Internet.";
  }

  document.getElementById("message").textContent = text;
}

const pill = document.createElement("div");
pill.className = "absolute top-0 left-0 h-20 px-4 rounded-full bg-black opacity-0 transition-all duration-500 ease-out";

function showCategories() {
  const box = document.getElementById("categories");
  box.innerHTML = "";
  box.appendChild(pill);

  addCategoryButton(box, "", "All");

  for (let genre of genres) {
    addCategoryButton(box, genre.id, genre.name);
  };

  highlightCategory();
}

function addCategoryButton(box, id, name) {
  const categoryButton = document.createElement("button");
  categoryButton.textContent = name;
  categoryButton.dataset.genre = id;
  categoryButton.className = "relative whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition-colors duration-300 text-gray-500 hover:text-black";

  categoryButton.onclick = function () {
      selectCategory(id);
    }
  
  box.appendChild(categoryButton);
}

function highlightCategory() {
  let selected = null;

  for (let button of document.querySelectorAll("#categories button")) {
    const isSelected = searchText === "" && button.dataset.genre === String(selectedGenre);

    button.classList.toggle("text-white", isSelected);
    button.classList.toggle("text-gray-500", !isSelected);
    button.classList.toggle("hover:text-black", !isSelected);

    if (isSelected) selected = button;
  }

  if (selected === null) {
    pill.style.opacity = 0; //searching
    return;
  }

  pill.style.opacity = 1;
  pill.style.width = selected.offsetWidth + "px";
  pill.style.transform = "translateX(" + selected.offsetLeft + "px)";
  selected.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
}

function selectCategory(id) {
  clearTimeout(searchTimer);
  selectedGenre = id;
  searchText = "";
  document.getElementById("searchInput").value = "";

  highlightCategory();
  window.scrollTo(0,  0);
  loadMovies(1);
}

function searchMovies() {
  clearTimeout(searchTimer);

  function function1() {
    const text = document.getElementById("searchInput").value.trim();

    if (text !== searchText) {
      searchText = text;
      selectedGenre = "";
      highlightCategory();
      window.scrollTo(0, 0);
      loadMovies(1);
    }
  }
  
  searchTimer = setTimeout(function1,400)
}

function showHeading() {
  let title = "All Movies";

  if (searchText !== "") {
    title = 'Results For " ' + searchText + '"'
  } else {
    for (let genre of genres) {
      if (genre.id === selectedGenre) {
        title = genre.name;
      }
    }
  }

  document.getElementById("heading").textContent = title;
}

// popup Functions
function openPopup(movie) {
  document.getElementById("popupPoster").innerHTML = getPoster(movie);
  document.getElementById("popupTitle").textContent = movie.title;
  document.getElementById("popupInfo").textContent =
    getRating(movie) + " | " + getYear(movie) + " | " + getGenreNames(movie.genre_ids);
  document.getElementById("popupOverview").textContent = movie.overview || "No Description yet.";
  document.getElementById("popupTrailer").href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(movie.title + " trailer");

  document.getElementById("popup").showModal();
}

function closePopup() {
  document.getElementById("popup").close();
}
// App start Function

async function startApp() {
  try {
    const data = await fetchData(API_URL + "/genre/movie/list?api_key=" + API_KEY);
    genres = data.genres;
  } catch (error) {
    showError(error)
    return;
  }

  showCategories();
  loadMovies(1);
}

// very cool function

function showHero(movies) {
  if (movies.length === 0) return;

  heroMovies = movies.slice(0, 7);
  acitveIndex = 0;
  
  const stage = document.getElementById("stage");
  stage.innerHTML = "";

  for (let i = 0; i < heroMovies.length; i++){
    const poster = document.createElement("button");
    poster.className = "absolute left-1/2 top-3 w-[190px] sm:w-[270px] aspect-2/3 overflow-hidden rounded-2xl bg-gray-100 shadow-2xl cursor-pointer transition-all duration-700";
    poster.innerHTML = getPoster(heroMovies[i]);

    poster.onclick = function () {
      if (i === acitveIndex) {
        openPopup(heroMovies[i]);
      } else {
        acitveIndex = i;
        updateHero();
      };
    }
    stage.appendChild(poster);
  }
  document.getElementById("hero").classList.remove("hidden");
  updateHero();
}

function moveStage(direction) {
  const total = heroMovies.length;
  acitveIndex = (acitveIndex + direction + total) % total;
  updateHero();
}

function updateHero() {
  const posters = document.getElementById("stage").children;
  const total = heroMovies.length;
  const half = Math.floor(total / 2);

  for (let i = 0; i < total; i++) {
    let offset = i - acitveIndex;
    if (offset > half) offset -= total;
    if (offset < -half) offset += total;

    const distance = Math.abs(offset);
    const style = posters[i].style;

    style.transform = "translateX(" + (-50 + offset * 80) + "%) " +
      "rotateY(" + (offset * -16) + "deg) " +
      "scale(" + (1 - distance * 0.13) + ")";
    style.zIndex = 10 - distance;
    style.opacity = distance > 2 ? 0 : 1;
    style.visibility = distance > 2 ? "hidden" : "visible";
  }

  const movie = heroMovies[acitveIndex];
  document.getElementById("heroTitle").textContent = movie.title;
  document.getElementById("heroInfo").textContent = getYear(movie) + " | " + getGenreNames(movie.genre_ids);
  document.getElementById("glow").innerHTML = '<div class="aspect-2/3">' + getPoster(movie) + '</div>';

  document.getElementById("heroButton").onclick = function () {
    openPopup(movie);
  }
}

// Loading Functions
window.selectCategory = selectCategory;
window.searchMovies = searchMovies;
window.loadMore = loadMore;
window.closePopup = closePopup;
window.moveStage = moveStage;
startApp();