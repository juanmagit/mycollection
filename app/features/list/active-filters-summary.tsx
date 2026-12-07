"use client";
import { ArrowUpDown, X } from "lucide-react";
import { Filter } from "../../types/types";
import { SORT_OPTIONS, SortOption } from "../sort";
import { EMPTY_FILTER } from "../../utils/url-state";
import { getCountryName } from "../../utils";
import { getFlagEmoji } from "../countryflag";

interface FilterChip {
  key: string;
  label: string;
  tone?: "default" | "accent" | "danger";
  onRemove?: () => void;
}

export default function ActiveFiltersSummary({
  filter,
  sort,
  onChangeFilter,
  onChangeSort,
}: {
  filter: Filter;
  sort: SortOption;
  onChangeFilter?: (nextFilter: Filter) => void;
  onChangeSort?: (nextSort: SortOption) => void;
}) {
  const sortMeta =
    SORT_OPTIONS.find((opt) => opt.id === sort) ?? SORT_OPTIONS[0];
  const isCustomSort = sort !== SortOption.TITLE_ASC;

  const chips: FilterChip[] = [];

  if (filter?.title?.trim()) {
    chips.push({
      key: "title",
      label: `“${filter.title.trim()}”`,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, title: "" })
        : undefined,
    });
  }

  if (filter?.genre?.trim()) {
    chips.push({
      key: "genre",
      label: filter.genre.trim(),
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, genre: null })
        : undefined,
    });
  }

  if (filter?.director?.trim()) {
    chips.push({
      key: "director",
      label: `Dir: ${filter.director.trim()}`,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, director: null })
        : undefined,
    });
  }

  if (filter?.actor?.trim()) {
    chips.push({
      key: "actor",
      label: `Reparto: ${filter.actor.trim()}`,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, actor: null })
        : undefined,
    });
  }

  if (filter?.year?.trim()) {
    chips.push({
      key: "year",
      label: filter.year.trim(),
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, year: null })
        : undefined,
    });
  }

  if (filter?.decade?.trim()) {
    const dec = filter.decade.trim();
    chips.push({
      key: "decade",
      label: dec.length >= 4 ? `${dec.substring(2)}s` : `${dec}s`,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, decade: null })
        : undefined,
    });
  }

  if (filter?.country?.trim()) {
    const code = filter.country.trim();
    chips.push({
      key: "country",
      label: `${getFlagEmoji(code)} ${getCountryName(code)}`,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, country: null })
        : undefined,
    });
  }

  if (
    (filter?.minRuntime !== null && filter?.minRuntime !== undefined) ||
    (filter?.maxRuntime !== null && filter?.maxRuntime !== undefined)
  ) {
    const min = filter.minRuntime;
    const max = filter.maxRuntime;
    let runtimeLabel = "";
    if (min !== null && min !== undefined && max !== null && max !== undefined) {
      runtimeLabel = `${min}–${max} min`;
    } else if (min !== null && min !== undefined) {
      runtimeLabel = `≥ ${min} min`;
    } else if (max !== null && max !== undefined) {
      runtimeLabel = `≤ ${max} min`;
    }

    chips.push({
      key: "runtime",
      label: runtimeLabel,
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, minRuntime: null, maxRuntime: null })
        : undefined,
    });
  }

  if (filter?.quality?.trim()) {
    chips.push({
      key: "quality",
      label: filter.quality.trim(),
      tone: "accent",
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, quality: null })
        : undefined,
    });
  }

  if (filter?.showCompleted === true) {
    chips.push({
      key: "completed",
      label: "Vistas",
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, showCompleted: null })
        : undefined,
    });
  } else if (filter?.showCompleted === false) {
    chips.push({
      key: "completed",
      label: "Pendientes",
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, showCompleted: null })
        : undefined,
    });
  }

  if (filter?.showBroken) {
    chips.push({
      key: "broken",
      label: "Enlaces rotos",
      tone: "danger",
      onRemove: onChangeFilter
        ? () => onChangeFilter({ ...filter, showBroken: false })
        : undefined,
    });
  }

  const getToneClasses = (tone: FilterChip["tone"] = "default") => {
    switch (tone) {
      case "accent":
        return "bg-sky-950/40 border-sky-500/30 text-sky-300";
      case "danger":
        return "bg-rose-950/40 border-rose-500/30 text-rose-300";
      default:
        return "bg-slate-900/80 border-slate-800 text-slate-300";
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      aria-label="Resumen de ordenación y filtros activos"
    >
      {/* Sort indicator */}
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
          isCustomSort
            ? "bg-sky-950/40 border-sky-500/30 text-sky-300"
            : "bg-slate-900/50 border-slate-800/80 text-slate-400"
        }`}
        title={`Ordenado por: ${sortMeta.label}`}
      >
        <ArrowUpDown size={11} className="shrink-0 opacity-75" />
        <span>{sortMeta.label}</span>
        {isCustomSort && onChangeSort && (
          <button
            type="button"
            onClick={() => onChangeSort(SortOption.TITLE_ASC)}
            className="ml-0.5 text-sky-400/70 hover:text-white transition-colors"
            title="Restablecer orden por defecto"
            aria-label="Restablecer orden por defecto"
          >
            <X size={11} />
          </button>
        )}
      </span>

      {/* Active filter chips */}
      {chips.map((chip) => (
        <span
          key={chip.key}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${getToneClasses(
            chip.tone
          )}`}
        >
          <span className="max-w-[160px] truncate">{chip.label}</span>
          {chip.onRemove && (
            <button
              type="button"
              onClick={chip.onRemove}
              className="ml-0.5 opacity-60 hover:opacity-100 hover:text-white transition-opacity"
              title={`Quitar filtro: ${chip.label}`}
              aria-label={`Quitar filtro ${chip.label}`}
            >
              <X size={11} />
            </button>
          )}
        </span>
      ))}

      {/* Subtle clear-all link when 2+ filters are active */}
      {chips.length >= 2 && onChangeFilter && (
        <button
          type="button"
          onClick={() => onChangeFilter(EMPTY_FILTER)}
          className="text-[11px] text-slate-500 hover:text-rose-400 px-1.5 py-0.5 transition-colors"
        >
          Limpiar
        </button>
      )}
    </div>
  );
}
