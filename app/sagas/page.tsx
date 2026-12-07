"use client";
import { Suspense } from "react";
import SagasExplorer from "../features/sagas";
import LoadingSkeleton from "../features/skeleton";
import { useCollection } from "../context/collection-context";

function SagasContent() {
  const { movies, setMovies, collections, setCollections } = useCollection();

  return (
    <SagasExplorer
      movies={movies}
      setMovies={setMovies}
      collections={collections}
      setCollections={setCollections}
    />
  );
}

export default function SagasPage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <SagasContent />
    </Suspense>
  );
}
