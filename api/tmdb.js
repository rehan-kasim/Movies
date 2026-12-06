const ALLOWED_PATHS = ["/genre/movie/list", "/discover/movie", "/search/movie"];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.searchParams.get("path");

    if (!ALLOWED_PATHS.includes(path)) {
      return Response.json({ error: "Path not allowed" }, { status: 400 });
    }

    if (!process.env.TMDB_API_KEY) {
      return Response.json({ error: "TMDB_API_KEY is not set" }, { status: 500 });
    }
    
    const tmdbUrl = new URL("https://api.themoviedb.org/3" + path);
    for (const name of ["page", "query", "with_genres", "sort_by"]) {
      if (url.searchParams.has(name)) {
        tmdbUrl.searchParams.set(name, url.searchParams.get(name));
      }
    }
    tmdbUrl.searchParams.set("api_key", process.env.TMDB_API_KEY);

    const response = await fetch(tmdbUrl);
    const data = await response.json();
    return Response.json(data, { status: response.status });
  },
};