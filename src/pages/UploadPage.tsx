import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, ArrowRight, CheckCircle2, Clipboard, Hash, ImagePlus,
  LoaderCircle, RotateCcw, Trash2, User,
} from '../components/Icons.tsx';
import { ExtractedResult } from '../types.ts';
import { strings } from '../strings.ts';
import { apiUrl } from '../services/apiUrl.ts';

interface UploadPageProps {
  onNavigateToGallery: () => void;
}

interface QueuedItem {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
  size: number;
}

export const UploadPage: React.FC<UploadPageProps> = ({ onNavigateToGallery }) => {
  const [queuedItems, setQueuedItems] = useState<QueuedItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [results, setResults] = useState<ExtractedResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isProcessing || results.length > 0) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      const files = Array.from(items)
        .filter((item) => item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file));
      if (files.length) queueFiles(files);
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isProcessing, results.length]);

  const queueFiles = (files: File[] | FileList) => {
    const newItems = Array.from(files).filter((file) => file.type.startsWith('image/')).map((file, index) => ({
      id: `${Date.now()}-${index}-${Math.random()}`,
      file,
      name: file.name || `photo-${index + 1}`,
      previewUrl: URL.createObjectURL(file),
      size: file.size,
    }));
    if (newItems.length) {
      setQueuedItems((previous) => [...previous, ...newItems]);
      setErrorMessage(null);
    }
  };

  const removeItem = (id: string) => {
    setQueuedItems((previous) => {
      const item = previous.find((entry) => entry.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return previous.filter((entry) => entry.id !== id);
    });
  };

  const clearQueue = () => {
    queuedItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setQueuedItems([]);
    setErrorMessage(null);
  };

  const handleResetForNewUploads = () => {
    setResults([]);
    clearQueue();
    setErrorMessage(null);
    setCurrentStep('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processUploadPipeline = async () => {
    if (!queuedItems.length) return;
    setIsProcessing(true);
    setErrorMessage(null);
    setCurrentStep(strings.processingPhoto);

    try {
      const formData = new FormData();
      queuedItems.forEach((item) => formData.append('photos', item.file, item.name));
      setCurrentStep(strings.extractingTags);
      const response = await fetch(apiUrl('/api/upload'), { method: 'POST', body: formData });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || strings.uploadError);
      }
      setCurrentStep(strings.savingPhotos);
      const data = await response.json();
      if (data.success && data.photos) setResults(data.photos);
      else throw new Error(strings.extractionError);
    } catch (error) {
      console.error('Upload pipeline error:', error);
      setErrorMessage(error instanceof Error ? error.message : strings.uploadError);
    } finally {
      setIsProcessing(false);
      setCurrentStep('');
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (!isProcessing && !results.length) queueFiles(event.dataTransfer.files);
  };

  const resultMetadata = (result: ExtractedResult) => [
    [strings.style, result.photo.style],
    [strings.era, result.photo.modern_traditional],
    [strings.placement, result.photo.placement],
    [strings.coverage, result.photo.how],
    [strings.color, result.photo.color],
  ];

  return (
    <main className="upload-page">
      <div className="upload-container">
        <header className="upload-header">
          <div>
            <p className="eyebrow">{strings.brand}</p>
            <h1>{strings.uploadTitle}</h1>
            <p>{strings.uploadDescription}</p>
          </div>
          <button className="button button-secondary" onClick={onNavigateToGallery}>{strings.returnToGallery}</button>
        </header>

        {errorMessage && (
          <div className="notice notice-error" role="alert">
            <AlertCircle aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {currentStep && (
          <div className="notice notice-progress" role="status">
            <LoaderCircle className="is-spinning" aria-hidden="true" />
            <span>{currentStep}</span>
          </div>
        )}

        {results.length > 0 ? (
          <section className="upload-results">
            <div className="success-panel">
              <div className="success-copy">
                <CheckCircle2 aria-hidden="true" />
                <div><h2>{strings.successTitle}</h2><p>{strings.savedCount(results.length)}</p></div>
              </div>
              <div className="success-actions">
                <button className="button button-secondary" onClick={handleResetForNewUploads}><RotateCcw aria-hidden="true" />{strings.uploadNewPhotos}</button>
                <button className="button button-primary" onClick={onNavigateToGallery}>{strings.viewInGallery}<ArrowRight aria-hidden="true" /></button>
              </div>
            </div>

            <div className="results-heading"><h2>{strings.results}</h2><span>{results.length}</span></div>
            <div className="result-grid">
              {results.map((result, index) => (
                <article className="result-card" key={`${result.photo.id}-${index}`}>
                  <div className="result-photo-row">
                    <img src={apiUrl(result.photo.path)} alt={result.photo.image_name || strings.untitledPhoto} />
                    <div className="result-photo-copy">
                      <span className="record-label">{strings.photoNumber(result.photo.id)}</span>
                      <h3>{result.photo.image_name || strings.untitledPhoto}</h3>
                      <p><User aria-hidden="true" />{result.photo.author?.name || strings.unknownArtist}</p>
                    </div>
                  </div>
                  <div className="metadata-grid result-metadata">
                    {resultMetadata(result).map(([label, value], itemIndex) => (
                      <div className={`metadata-item ${itemIndex === 4 ? 'metadata-wide' : ''}`} key={label}>
                        <span>{label}</span><strong>{value}</strong>
                      </div>
                    ))}
                  </div>
                  {result.photo.subjects && (
                    <div className="subjects-block">
                      <h3>{strings.extractedElements}</h3>
                      <div className="subject-tags">
                        {result.photo.subjects.split(',').map((tag, tagIndex) => <span key={`${tag}-${tagIndex}`}><Hash aria-hidden="true" />{tag.trim()}</span>)}
                      </div>
                    </div>
                  )}
                  <details className="extracted-data">
                    <summary>{strings.viewRawExtraction}</summary>
                    <pre>{JSON.stringify(result.extracted, null, 2)}</pre>
                  </details>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section className="upload-form">
            <div
              className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
              onDrop={handleDrop}
              onDragOver={(event) => { event.preventDefault(); if (!isProcessing) setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onClick={(event) => {
                if (event.target !== fileInputRef.current && !isProcessing) fileInputRef.current?.click();
              }}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInputRef.current?.click(); }}
              role="button"
              tabIndex={0}
              aria-label={strings.dragDrop}
            >
              <input
                ref={fileInputRef}
                className="visually-hidden"
                type="file"
                multiple
                accept="image/*"
                onChange={(event) => event.target.files && queueFiles(event.target.files)}
              />
              <span className="dropzone-icon"><ImagePlus aria-hidden="true" /></span>
              <div className="dropzone-copy">
                <h2>{strings.dragDrop}</h2>
                <p>{strings.browseOrPaste}</p>
                <span>{strings.supportedFormats}</span>
              </div>
              <span className="clipboard-label"><Clipboard aria-hidden="true" />{strings.pasteShortcut}</span>
            </div>

            {queuedItems.length > 0 && (
              <section className="upload-queue">
                <div className="queue-heading">
                  <h2>{strings.uploadQueue}<span>{queuedItems.length}</span></h2>
                  <button className="text-button" onClick={clearQueue} disabled={isProcessing}>{strings.clearQueue}</button>
                </div>
                <div className="queue-grid">
                  {queuedItems.map((item) => (
                    <article className="queue-card" key={item.id}>
                      <div className="queue-image-wrap">
                        <img src={item.previewUrl} alt={item.name} />
                        {!isProcessing && (
                          <button className="queue-remove" onClick={() => removeItem(item.id)} aria-label={strings.removePhoto}>
                            <Trash2 aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <p title={item.name}>{item.name}</p>
                      <span>{(item.size / 1024).toFixed(0)} KB</span>
                    </article>
                  ))}
                </div>
                <div className="queue-actions">
                  <button className="button button-primary upload-submit" onClick={processUploadPipeline} disabled={isProcessing}>
                    {isProcessing ? <LoaderCircle className="is-spinning" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
                    {isProcessing ? strings.uploading : strings.extractAndUpload(queuedItems.length)}
                  </button>
                </div>
              </section>
            )}
          </section>
        )}
      </div>
    </main>
  );
};
