import React, { useState, useEffect, useCallback } from 'react';
import { FilterBar } from '../components/FilterBar.tsx';
import { PhotoCard } from '../components/PhotoCard.tsx';
import { PhotoDetailModal } from '../components/PhotoDetailModal.tsx';
import { Photo, FilterOptions, ActiveFilters } from '../types.ts';
import { ImageIcon, Plus, Search } from '../components/Icons.tsx';
import { strings } from '../strings.ts';
import { apiUrl } from '../services/apiUrl.ts';

interface HomePageProps {
  onNavigateToAdd: () => void;
}

const initialFilters: ActiveFilters = {
  subject: [], style: [], modern_traditional: [], placement: [], how: [], color: [], author_name: [],
};

export const HomePage: React.FC<HomePageProps> = ({ onNavigateToAdd }) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    subjects: [], styles: [], modern_traditional: [], placements: [], how: [], colors: [], authors: [],
  });
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  const fetchFilters = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/filters'));
      if (res.ok) setFilterOptions(await res.json());
    } catch (err) {
      console.error('Error fetching filters from database:', err);
    }
  }, []);

  const fetchPhotos = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      activeFilters.subject.forEach((value) => params.append('subject', value));
      activeFilters.style.forEach((value) => params.append('style', value));
      activeFilters.modern_traditional.forEach((value) => params.append('modern_traditional', value));
      activeFilters.placement.forEach((value) => params.append('placement', value));
      activeFilters.how.forEach((value) => params.append('how', value));
      activeFilters.color.forEach((value) => params.append('color', value));
      activeFilters.author_name.forEach((value) => params.append('author_name', value));

      const res = await fetch(apiUrl(`/api/photos?${params.toString()}`));
      if (res.ok) setPhotos(await res.json());
    } catch (err) {
      console.error('Error fetching photos from database:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeFilters]);

  useEffect(() => { fetchFilters(); }, [fetchFilters]);
  useEffect(() => { fetchPhotos(); }, [fetchPhotos]);

  const handleFilterToggle = (key: keyof ActiveFilters, value: string) => {
    setActiveFilters((prev) => {
      const list = prev[key] || [];
      const exists = list.some((item) => item.toLowerCase() === value.toLowerCase());
      return { ...prev, [key]: exists ? list.filter((item) => item.toLowerCase() !== value.toLowerCase()) : [...list, value] };
    });
  };

  const handleSelectAllCategory = (key: keyof ActiveFilters, options: string[]) => {
    setActiveFilters((prev) => ({ ...prev, [key]: [...options] }));
  };

  const handleClearCategory = (key: keyof ActiveFilters) => {
    setActiveFilters((prev) => ({ ...prev, [key]: [] }));
  };

  const handleClearFilters = () => {
    setActiveFilters(initialFilters);
    setSearchQuery('');
  };

  const filteredPhotos = photos.filter((photo) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return [photo.image_name, photo.author?.name, photo.author?.instagram, photo.subjects, photo.style]
      .some((value) => (value || '').toLowerCase().includes(query));
  });

  return (
    <div className="home-page">
      <FilterBar
        filterOptions={filterOptions}
        activeFilters={activeFilters}
        onFilterToggle={handleFilterToggle}
        onSelectAllCategory={handleSelectAllCategory}
        onClearCategory={handleClearCategory}
        onClearFilters={handleClearFilters}
        onNavigateToAdd={onNavigateToAdd}
        totalResults={filteredPhotos.length}
      />

      <main className="gallery-main">
        <div className="gallery-tools">
          <h1 className="gallery-heading">{strings.galleryTitle}</h1>
          <label className="search-field desktop-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label={strings.ariaSearch}
              placeholder={strings.searchPlaceholder}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>
        </div>

        {isLoading ? (
          <div className="photo-grid" aria-label={strings.loadingGallery}>
            {Array.from({ length: 8 }).map((_, index) => <div className="loading-card" key={index} />)}
          </div>
        ) : filteredPhotos.length === 0 ? (
          <section className="empty-state">
            <ImageIcon aria-hidden="true" />
            <h2>{strings.emptyTitle}</h2>
            <p>{strings.emptyDescription}</p>
            <div className="empty-actions">
              <button className="button button-secondary" onClick={handleClearFilters}>{strings.resetAllFilters}</button>
              <button className="button button-primary" onClick={onNavigateToAdd}><Plus aria-hidden="true" />{strings.uploadPhoto}</button>
            </div>
          </section>
        ) : (
          <div className="photo-grid">
            {filteredPhotos.map((photo) => (
              <PhotoCard key={photo.id} photo={photo} onClick={setSelectedPhoto} />
            ))}
          </div>
        )}
      </main>

      <div className="mobile-dock">
        <label className="search-field mobile-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            aria-label={strings.ariaSearch}
            placeholder={strings.searchPlaceholder}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </label>
        <button className="dock-add-button" onClick={onNavigateToAdd} aria-label={strings.ariaAddPhoto}>
          <Plus aria-hidden="true" />
        </button>
      </div>

      <PhotoDetailModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
    </div>
  );
};
