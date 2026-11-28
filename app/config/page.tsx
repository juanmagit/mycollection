"use client";
import Configuration from "../features/config";
import { useCollection } from "../context/collection-context";

export default function ConfigPage() {
  const { movies, setMovies } = useCollection();

  return <Configuration movies={movies} setMovies={setMovies} />;
}
