"use client";
import { Suspense } from "react";
import MoviesList from "./features/list";
import LoadingSkeleton from "./features/skeleton";
import { useCollection } from "./context/collection-context";

function CatalogContent() {
  const { movies, moviesSummary } = useCollection();

  return <MoviesList movies={movies} moviesSummary={moviesSummary} />;
}

export default function MoviesCollection() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <CatalogContent />
    </Suspense>
  );
}
