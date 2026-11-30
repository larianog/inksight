import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Filter, Plus, RotateCcw, Search, Sparkles, X } from './Icons.tsx';
import { FilterOptions, ActiveFilters } from '../types.ts';
import { strings } from '../strings.ts';

interface FilterBarProps {
  filterOptions: FilterOptions;
  activeFilters: ActiveFilters;
  onFilterToggle: (key: keyof ActiveFilters, value: string) => void;
  onSelectAllCategory: (key: keyof ActiveFilters, options: string[]) => void;
  onClearCategory: (key: keyof ActiveFilters) => void;
  onClearFilters: () => void;
  onNavigateToAdd: () => void;
  totalResults: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filterOptions, activeFilters, onFilterToggle, onSelectAllCategory,
  onClearCategory, onClearFilters, onNavigateToAdd, totalResults, searchQuery, onSearchChange,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeCount = Object.values(activeFilters).reduce((sum, values) => sum + values.length, 0);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpenDropdown(null);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const renderDropdown = (
    label: string,
    key: keyof ActiveFilters,
    options: string[],
    placeholder = strings.all,
  ) => {
    const values = activeFilters[key] || [];
    const isOpen = openDropdown === key;
    const count = values.length;
    const displayLabel = count === 1 ? values[0] : count > 1 ? strings.selected(count) : placeholder;

    return (
      <div className="filter-dropdown" key={key}>
        <button
          className={`filter-trigger ${count ? 'has-selection' : ''}`}
          type="button"
          onClick={() => setOpenDropdown((current) => current === key ? null : key)}
          aria-expanded={isOpen}
        >
          <span className="filter-trigger-label">{label}:</span>
          <span className="filter-trigger-value">{displayLabel}</span>
          {count > 1 && <span className="filter-count">{count}</span>}
          <ChevronDown className={isOpen ? 'is-rotated' : ''} aria-hidden="true" />
        </button>
        {isOpen && (
          <div className="filter-menu" onClick={(event) => event.stopPropagation()}>
            <div className="filter-menu-header">
              <span>{count ? strings.selectedOfTotal(count, options.length) : strings.filterBy(label)}</span>
              <span className="filter-menu-actions">
                {count < options.length && options.length > 0 && (
                  <button type="button" onClick={() => onSelectAllCategory(key, options)}>{strings.selectAll}</button>
                )}
                {count > 0 && <button type="button" onClick={() => onClearCategory(key)}>{strings.clear}</button>}
              </span>
            </div>
            <div className="filter-options">
              {options.length === 0 ? <p className="filter-empty">{strings.noFilterRecords}</p> : options.map((option) => {
                const isSelected = values.some((value) => value.toLowerCase() === option.toLowerCase());
                return (
                  <button
                    type="button"
                    key={option}
                    onClick={() => onFilterToggle(key, option)}
                    className={`filter-option ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <span className="filter-checkbox">{isSelected && <Check aria-hidden="true" />}</span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="filter-bar" ref={containerRef} aria-label={strings.filters}>
      <div className="filter-bar-main">
        <label className="search-field desktop-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            aria-label={strings.ariaSearch}
            placeholder={strings.searchPlaceholder}
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        <div className="filter-group">
          <span className="filter-heading"><Filter aria-hidden="true" />{strings.filters}</span>
          {renderDropdown(strings.subject, 'subject', filterOptions.subjects)}
          {renderDropdown(strings.style, 'style', filterOptions.styles)}
          {renderDropdown(strings.era, 'modern_traditional', filterOptions.modern_traditional.length ? filterOptions.modern_traditional : ['modern', 'traditional'], strings.allModernTrad)}
          {renderDropdown(strings.placement, 'placement', filterOptions.placements)}
          {renderDropdown(strings.coverage, 'how', filterOptions.how.length ? filterOptions.how : ['full', 'flash', 'free'], strings.allCoverage)}
          {renderDropdown(strings.color, 'color', filterOptions.colors.length ? filterOptions.colors : ['black and gray', 'colored'], strings.allPalette)}
          {renderDropdown(strings.artist, 'author_name', filterOptions.authors, strings.allArtists)}
          {activeCount > 0 && (
            <button className="reset-filter-button" onClick={onClearFilters} title={strings.clearAllFilters}>
              <RotateCcw aria-hidden="true" />{strings.resetFilters(activeCount)}
            </button>
          )}
        </div>
        <div className="filter-summary">
          <span><strong>{totalResults}</strong> {totalResults === 1 ? strings.photo : strings.photos}</span>
          <button className="button button-primary" onClick={onNavigateToAdd}><Plus aria-hidden="true" />{strings.addPhoto}</button>
        </div>
      </div>

      {activeCount > 0 && (
        <div className="active-filters">
          <span className="active-filters-title"><Sparkles aria-hidden="true" />{strings.activeFilters(activeCount)}</span>
          {(Object.entries(activeFilters) as [keyof ActiveFilters, string[]][]).flatMap(([key, values]) =>
            values.map((value) => (
              <span className="active-filter-tag" key={`${key}-${value}`}>
                <span>{key.replace('_', '/')}:</span> {value}
                <button
                  type="button"
                  onClick={() => onFilterToggle(key, value)}
                  title={strings.removeFilter(value)}
                  aria-label={strings.removeFilter(value)}
                ><X aria-hidden="true" /></button>
              </span>
            )),
          )}
        </div>
      )}
    </section>
  );
};
