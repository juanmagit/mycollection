"use client";
import CollectionStatsDashboard from "../features/stats";
import { useCollection } from "../context/collection-context";

export default function StatsPage() {
  const { movies } = useCollection();

  return <CollectionStatsDashboard movies={movies} />;
}
