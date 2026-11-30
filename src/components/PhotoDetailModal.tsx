import React from 'react';
import { Database, ExternalLink, Hash, Instagram, Sparkles, User, X } from './Icons.tsx';
import { Photo } from '../types.ts';
import { strings } from '../strings.ts';
import { apiUrl } from '../services/apiUrl.ts';

interface PhotoDetailModalProps {
  photo: Photo | null;
  onClose: () => void;
}

export const PhotoDetailModal: React.FC<PhotoDetailModalProps> = ({ photo, onClose }) => {
  if (!photo) return null;
  const subjects = photo.subjects ? photo.subjects.split(',').map((subject) => subject.trim()).filter(Boolean) : [];
  const instagramHandle = photo.author?.instagram?.replace(/^@/, '') || '';
  const instagramUrl = instagramHandle ? `https://instagram.com/${instagramHandle}` : null;
  const metadata = [
    [strings.style, photo.style],
    [strings.lineage, photo.modern_traditional],
    [strings.placement, photo.placement],
    [strings.coverage, photo.how],
    [strings.colorPalette, photo.color],
  ];

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <section className="photo-modal" onClick={(event) => event.stopPropagation()} aria-label={photo.image_name || strings.untitledPhoto}>
        <button className="modal-close" onClick={onClose} aria-label={strings.ariaClose}><X aria-hidden="true" /></button>
        <div className="modal-image-wrap">
          <img src={apiUrl(photo.path)} alt={photo.image_name || strings.untitledPhoto} />
        </div>
        <div className="modal-content">
          <div className="modal-topline">
            <span className="record-label"><Database aria-hidden="true" />{strings.storageRecord(photo.id)}</span>
            <span className="detail-tag">{photo.style}</span>
          </div>
          <div className="modal-title-block">
            <p className="eyebrow"><Sparkles aria-hidden="true" />{strings.detectedArtwork}</p>
            <h2>{photo.image_name || strings.untitledPhoto}</h2>
          </div>

          <div className="artist-block">
            <div className="artist-avatar"><User aria-hidden="true" /></div>
            <div className="artist-info">
              <span>{strings.tattooArtist}</span>
              <strong>{photo.author?.name || strings.unknownArtist}</strong>
            </div>
            {photo.author?.instagram && (
              instagramUrl ? (
                <a className="artist-instagram" href={instagramUrl} target="_blank" rel="noopener noreferrer">
                  <Instagram aria-hidden="true" />{photo.author.instagram}<ExternalLink aria-hidden="true" />
                </a>
              ) : <span className="artist-instagram"><Instagram aria-hidden="true" />{photo.author.instagram}</span>
            )}
          </div>

          <div className="metadata-grid">
            {metadata.map(([label, value], index) => (
              <div className={`metadata-item ${index === metadata.length - 1 ? 'metadata-wide' : ''}`} key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          {subjects.length > 0 && (
            <div className="subjects-block">
              <h3>{strings.extractedElements}</h3>
              <div className="subject-tags">
                {subjects.map((subject, index) => <span key={`${subject}-${index}`}><Hash aria-hidden="true" />{subject}</span>)}
              </div>
            </div>
          )}

          <div className="modal-footer">
            <span className="source-path">{strings.blobLabel} {photo.path}</span>
            <a href={apiUrl(photo.path)} target="_blank" rel="noopener noreferrer">{strings.viewSource}<ExternalLink aria-hidden="true" /></a>
          </div>
        </div>
      </section>
    </div>
  );
};
