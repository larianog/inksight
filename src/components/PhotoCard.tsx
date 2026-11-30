import React, { useState } from 'react';
import { Eye, Instagram, User } from './Icons.tsx';
import { Photo } from '../types.ts';
import { strings } from '../strings.ts';
import { apiUrl } from '../services/apiUrl.ts';

interface PhotoCardProps {
  photo: Photo;
  onClick: (photo: Photo) => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({ photo, onClick }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const authorName = photo.author?.name || strings.unknownArtist;
  const instagram = photo.author?.instagram || '';
  const imageName = photo.image_name || strings.untitledPhoto;

  return (
    <button className="photo-card" onClick={() => onClick(photo)} aria-label={`${imageName}, ${authorName}`}>
      <span className="photo-frame">
        {!imageLoaded && !imageError && <span className="photo-placeholder" />}
        {imageError ? (
          <span className="photo-unavailable">{strings.imageUnavailable}</span>
        ) : (
          <img
            src={apiUrl(photo.path)}
            alt={imageName}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`photo-image ${imageLoaded ? 'is-loaded' : ''}`}
          />
        )}
        <span className="photo-badges" aria-hidden="true">
          <span>{photo.style}</span>
          <span>{photo.how}</span>
        </span>
        <span className="photo-overlay">
          <span className="photo-overlay-icon"><Eye aria-hidden="true" /></span>
          <span className="photo-overlay-copy">
            <span className="eyebrow">{strings.artwork}</span>
            <strong className="photo-title">{imageName}</strong>
            <span className="photo-author">
              <User aria-hidden="true" />
              <span>{authorName}</span>
            </span>
            {instagram && <span className="photo-instagram"><Instagram aria-hidden="true" />{instagram}</span>}
            <span className="photo-tags">
              <span>{photo.color}</span>
              <span>{photo.modern_traditional}</span>
              <span>{photo.placement}</span>
            </span>
          </span>
        </span>
      </span>
    </button>
  );
};
