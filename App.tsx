import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');

type Photo = {
  id: number;
  path: string;
  image_name: string | null;
  subjects: string | null;
  style: string;
  modern_traditional: string;
  placement: string;
  how: string;
  color: string;
  author?: { name?: string; instagram?: string };
};

type FilterKey = 'subject' | 'style' | 'modern_traditional' | 'placement' | 'how' | 'color' | 'author_name';
type ActiveFilters = Record<FilterKey, string[]>;
type FilterOptions = Record<'subjects' | 'styles' | 'modern_traditional' | 'placements' | 'how' | 'colors' | 'authors', string[]>;
type Page = 'gallery' | 'upload';
type UploadedResult = { filename?: string; extracted?: { name?: string; author?: { name?: string } } };

const EMPTY_FILTERS: ActiveFilters = {
  subject: [], style: [], modern_traditional: [], placement: [], how: [], color: [], author_name: [],
};
const EMPTY_OPTIONS: FilterOptions = {
  subjects: [], styles: [], modern_traditional: [], placements: [], how: [], colors: [], authors: [],
};
const FILTER_CATEGORIES: { key: FilterKey; label: string; optionKey: keyof FilterOptions; fallback: string[] }[] = [
  { key: 'subject', label: 'Subject', optionKey: 'subjects', fallback: ['dragon', 'floral', 'skull', 'snake', 'bird'] },
  { key: 'style', label: 'Style', optionKey: 'styles', fallback: ['japanese', 'illustrative works', 'neo-traditional', 'tribal'] },
  { key: 'modern_traditional', label: 'Era', optionKey: 'modern_traditional', fallback: ['modern', 'traditional'] },
  { key: 'placement', label: 'Placement', optionKey: 'placements', fallback: ['forearm', 'full sleeve', 'chest', 'back', 'thigh'] },
  { key: 'how', label: 'Coverage', optionKey: 'how', fallback: ['full', 'flash', 'free'] },
  { key: 'color', label: 'Palette', optionKey: 'colors', fallback: ['black and gray', 'colored'] },
  { key: 'author_name', label: 'Artist', optionKey: 'authors', fallback: [] },
];

const colors = {
  background: '#080910',
  panel: '#11131d',
  panelRaised: '#171a26',
  border: '#252938',
  text: '#f6f5fb',
  muted: '#9296a8',
  faint: '#676d81',
  cyan: '#7be7eb',
  purple: '#a896ff',
  pink: '#e9a1d4',
};

function imageUrl(path: string) {
  return /^https?:\/\//i.test(path) ? path : `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

function splitTags(value?: string | null) {
  return value ? value.split(',').map((tag) => tag.trim()).filter(Boolean) : [];
}

function App() {
  const [page, setPage] = useState<Page>('gallery');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [options, setOptions] = useState<FilterOptions>(EMPTY_OPTIONS);
  const [filters, setFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [filterSheet, setFilterSheet] = useState<FilterKey | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [pickedAssets, setPickedAssets] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadResults, setUploadResults] = useState<UploadedResult[] | null>(null);

  const loadOptions = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/filters`);
      if (response.ok) setOptions({ ...EMPTY_OPTIONS, ...(await response.json()) });
    } catch {
      // The gallery shows its API connection state below; filter defaults remain usable.
    }
  }, []);

  const loadPhotos = useCallback(async (pullToRefresh = false) => {
    if (pullToRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      (Object.keys(filters) as FilterKey[]).forEach((key) => {
        filters[key].forEach((value) => params.append(key, value));
      });
      const query = params.toString();
      const response = await fetch(`${API_URL}/api/photos${query ? `?${query}` : ''}`);
      if (!response.ok) throw new Error(`The server returned ${response.status}.`);
      setPhotos(await response.json());
    } catch {
      setError(`Can't connect to the InkSight API at ${API_URL}. Start the API server and check the address.`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => { loadOptions(); }, [loadOptions]);
  useEffect(() => { loadPhotos(); }, [loadPhotos]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return photos;
    return photos.filter((photo) => [
      photo.image_name, photo.author?.name, photo.author?.instagram, photo.subjects, photo.style,
    ].some((value) => value?.toLowerCase().includes(query)));
  }, [photos, search]);

  const activeCount = Object.values(filters).reduce((total, values) => total + values.length, 0);

  const toggleFilter = (key: FilterKey, value: string) => {
    setFilters((current) => {
      const exists = current[key].some((item) => item.toLowerCase() === value.toLowerCase());
      return { ...current, [key]: exists ? current[key].filter((item) => item.toLowerCase() !== value.toLowerCase()) : [...current[key], value] };
    });
  };

  const choosePhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 20,
      quality: 0.9,
    });
    if (!result.canceled) {
      setPickedAssets((current) => {
        const byUri = new Map(current.map((asset) => [asset.uri, asset]));
        result.assets.forEach((asset) => byUri.set(asset.uri, asset));
        return Array.from(byUri.values()).slice(0, 20);
      });
      setUploadError('');
      setUploadResults(null);
    }
  };

  const uploadPhotos = async () => {
    if (pickedAssets.length === 0) return;
    setUploading(true);
    setUploadError('');
    try {
      const body = new FormData();
      for (const [index, asset] of pickedAssets.entries()) {
        const name = asset.fileName || `tattoo-${Date.now()}-${index}.jpg`;
        if (Platform.OS === 'web') {
          const webAsset = asset as ImagePicker.ImagePickerAsset & { file?: Blob };
          const file = webAsset.file || await (await fetch(asset.uri)).blob();
          body.append('photos', file, name);
        } else {
          body.append('photos', { uri: asset.uri, name, type: asset.mimeType || 'image/jpeg' } as unknown as Blob);
        }
      }
      const response = await fetch(`${API_URL}/api/upload`, { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload could not be completed.');
      const results = Array.isArray(data.photos) ? data.photos : [];
      setUploadResults(results);
      setPickedAssets([]);
      await loadOptions();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload could not be completed.');
    } finally {
      setUploading(false);
    }
  };

  const openUpload = () => {
    setPage('upload');
    setUploadResults(null);
    setUploadError('');
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <View style={styles.app}>
          {page === 'gallery' ? (
            <GalleryScreen
              photos={visiblePhotos}
              total={photos.length}
              search={search}
              onSearch={setSearch}
              loading={loading}
              refreshing={refreshing}
              error={error}
              activeCount={activeCount}
              filters={filters}
              onOpenFilter={setFilterSheet}
              onResetFilters={() => { setFilters(EMPTY_FILTERS); setSearch(''); }}
              onOpenPhoto={setSelectedPhoto}
              onRefresh={() => loadPhotos(true)}
              onRetry={() => { loadOptions(); loadPhotos(); }}
              onAdd={openUpload}
            />
          ) : (
            <UploadScreen
              assets={pickedAssets}
              uploading={uploading}
              error={uploadError}
              results={uploadResults}
              onPick={choosePhotos}
              onRemove={(uri) => setPickedAssets((items) => items.filter((item) => item.uri !== uri))}
              onUpload={uploadPhotos}
              onBack={() => { setPage('gallery'); loadPhotos(); }}
              onAddMore={() => setUploadResults(null)}
            />
          )}
          <BottomBar page={page} onNavigate={(target) => target === 'upload' ? openUpload() : (setPage('gallery'), loadPhotos())} />
        </View>

        <FilterModal
          filterKey={filterSheet}
          options={options}
          filters={filters}
          onClose={() => setFilterSheet(null)}
          onToggle={toggleFilter}
          onClear={(key) => setFilters((current) => ({ ...current, [key]: [] }))}
        />
        <PhotoModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function BrandHeader({ onAdd, count }: { onAdd: () => void; count: number }) {
  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>I</Text></View>
        <View>
          <Text style={styles.brandName}>InkSight</Text>
          <Text style={styles.brandCaption}>TATTOO ARCHIVE  ·  {count} PIECES</Text>
        </View>
      </View>
      <Pressable onPress={onAdd} style={styles.headerAdd} accessibilityLabel="Add tattoo photos">
        <Text style={styles.headerAddText}>＋</Text>
      </Pressable>
    </View>
  );
}

function GalleryScreen(props: {
  photos: Photo[]; total: number; search: string; onSearch: (value: string) => void;
  loading: boolean; refreshing: boolean; error: string; activeCount: number;
  filters: ActiveFilters; onOpenFilter: (key: FilterKey) => void;
  onResetFilters: () => void; onOpenPhoto: (photo: Photo) => void; onRefresh: () => void;
  onRetry: () => void; onAdd: () => void;
}) {
  return (
    <>
      <BrandHeader onAdd={props.onAdd} count={props.total} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.galleryContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} tintColor={colors.cyan} />}
      >
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>A PERSONAL ATLAS OF INK</Text>
          <Text style={styles.heroTitle}>Art that stays{`\n`}with you.</Text>
          <Text style={styles.heroCopy}>Browse remarkable work. Find the mark that feels like yours.</Text>
          <View style={styles.heroAccent}><View style={styles.heroAccentLine} /><Text style={styles.heroAccentText}>CURATED BY CURIOSITY</Text></View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchGlyph}>⌕</Text>
          <TextInput
            value={props.search}
            onChangeText={props.onSearch}
            placeholder="Search artist, subject, style"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {props.search.length > 0 && <Pressable onPress={() => props.onSearch('')}><Text style={styles.clearSearch}>×</Text></Pressable>}
        </View>

        <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>Explore the archive</Text><Text style={styles.sectionSubtitle}>{props.photos.length} {props.photos.length === 1 ? 'piece' : 'pieces'} to discover</Text></View>
          <Text style={styles.sectionIndex}>01 — 07</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
          {FILTER_CATEGORIES.map((category) => {
            const selected = props.filters[category.key];
            const active = selected.length > 0;
            return (
              <Pressable key={category.key} onPress={() => props.onOpenFilter(category.key)} style={[styles.filterChip, active && styles.filterChipActive]}>
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{category.label}{active ? ` · ${selected.length}` : ''}</Text>
                <Text style={[styles.filterChevron, active && styles.filterChipTextActive]}>⌄</Text>
              </Pressable>
            );
          })}
          {props.activeCount > 0 && <Pressable onPress={props.onResetFilters} style={styles.resetChip}><Text style={styles.resetChipText}>Reset all</Text></Pressable>}
        </ScrollView>

        {props.error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateEyebrow}>CONNECTION NEEDED</Text>
            <Text style={styles.stateTitle}>Your archive is just out of reach.</Text>
            <Text style={styles.stateCopy}>{props.error}</Text>
            <Pressable onPress={props.onRetry} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Try again</Text></Pressable>
          </View>
        ) : props.loading ? (
          <View style={styles.loadingState}><ActivityIndicator size="small" color={colors.cyan} /><Text style={styles.loadingLabel}>Opening the archive…</Text></View>
        ) : props.photos.length > 0 ? (
          <View style={styles.grid}>
            {props.photos.map((photo, index) => <PhotoCard key={photo.id} photo={photo} index={index} onPress={() => props.onOpenPhoto(photo)} />)}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <View style={styles.stateMark}><Text style={styles.stateMarkText}>✳</Text></View>
            <Text style={styles.stateEyebrow}>A FRESH CANVAS</Text>
            <Text style={styles.stateTitle}>{props.activeCount || props.search ? 'Nothing in this frame yet.' : 'Start your collection.'}</Text>
            <Text style={styles.stateCopy}>{props.activeCount || props.search ? 'Try another search or clear your filters to see more work.' : 'Add tattoo photography to build a beautiful, searchable archive.'}</Text>
            {props.activeCount || props.search ? (
              <Pressable onPress={props.onResetFilters} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Clear search & filters</Text></Pressable>
            ) : (
              <Pressable onPress={props.onAdd} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Add the first piece  →</Text></Pressable>
            )}
          </View>
        )}
        <View style={styles.footerNote}><Text style={styles.footerNoteText}>INKSIGHT  /  MADE TO BE COLLECTED</Text></View>
      </ScrollView>
    </>
  );
}

function PhotoCard({ photo, index, onPress }: { photo: Photo; index: number; onPress: () => void }) {
  const tags = splitTags(photo.style);
  return (
    <Pressable onPress={onPress} style={styles.photoCard}>
      <View style={styles.photoFrame}>
        <Image source={{ uri: imageUrl(photo.path) }} style={styles.photoImage} resizeMode="cover" />
        <View style={styles.photoNumber}><Text style={styles.photoNumberText}>{String(index + 1).padStart(2, '0')}</Text></View>
        <View style={styles.photoOpen}><Text style={styles.photoOpenText}>↗</Text></View>
      </View>
      <Text style={styles.photoTitle} numberOfLines={2}>{photo.image_name || 'Untitled tattoo'}</Text>
      <Text style={styles.photoArtist} numberOfLines={1}>{photo.author?.name || 'Independent artist'}</Text>
      <View style={styles.photoTags}><Text style={styles.photoTagText}>{tags[0] || 'Tattoo'}</Text><View style={styles.tagDot} /><Text style={styles.photoTagText}>{photo.color || 'Ink'}</Text></View>
    </Pressable>
  );
}

function BottomBar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  return (
    <View style={styles.bottomBar}>
      <Pressable onPress={() => onNavigate('gallery')} style={styles.navItem}>
        <Text style={[styles.navIcon, page === 'gallery' && styles.navIconActive]}>◈</Text>
        <Text style={[styles.navLabel, page === 'gallery' && styles.navLabelActive]}>Gallery</Text>
      </Pressable>
      <View style={styles.navRule} />
      <Pressable onPress={() => onNavigate('upload')} style={styles.navItem}>
        <Text style={[styles.navIcon, page === 'upload' && styles.navIconActive]}>＋</Text>
        <Text style={[styles.navLabel, page === 'upload' && styles.navLabelActive]}>Add photos</Text>
      </Pressable>
      <Text style={styles.navEdition}>VOL. 01</Text>
    </View>
  );
}

function FilterModal({
  filterKey, options, filters, onClose, onToggle, onClear,
}: {
  filterKey: FilterKey | null; options: FilterOptions; filters: ActiveFilters;
  onClose: () => void; onToggle: (key: FilterKey, value: string) => void; onClear: (key: FilterKey) => void;
}) {
  const category = FILTER_CATEGORIES.find((item) => item.key === filterKey);
  if (!category || !filterKey) return null;
  const values = options[category.optionKey].length ? options[category.optionKey] : category.fallback;
  const selected = filters[filterKey];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.filterSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View><Text style={styles.sheetEyebrow}>REFINE THE ARCHIVE</Text><Text style={styles.sheetTitle}>{category.label}</Text></View>
            <Pressable onPress={onClose} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
          </View>
          <Text style={styles.sheetHint}>Choose any that feel right. Results update as you select.</Text>
          <ScrollView style={styles.optionsList}>
            {values.length ? values.map((value) => {
              const active = selected.some((item) => item.toLowerCase() === value.toLowerCase());
              return (
                <Pressable key={value} onPress={() => onToggle(filterKey, value)} style={styles.optionRow}>
                  <Text style={[styles.optionName, active && styles.optionNameActive]}>{value}</Text>
                  <View style={[styles.checkbox, active && styles.checkboxActive]}>{active && <Text style={styles.checkmark}>✓</Text>}</View>
                </Pressable>
              );
            }) : <Text style={styles.emptyOptions}>Artists will appear as photos are added.</Text>}
          </ScrollView>
          <View style={styles.sheetActions}>
            <Pressable onPress={() => onClear(filterKey)} style={styles.clearButton}><Text style={styles.clearButtonText}>Clear{selected.length ? ` (${selected.length})` : ''}</Text></Pressable>
            <Pressable onPress={onClose} style={styles.doneButton}><Text style={styles.doneButtonText}>Show pieces  →</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function PhotoModal({ photo, onClose }: { photo: Photo | null; onClose: () => void }) {
  if (!photo) return null;
  const subjects = splitTags(photo.subjects);
  const metadata = [
    ['STYLE', photo.style], ['LINEAGE', photo.modern_traditional], ['PLACEMENT', photo.placement], ['COVERAGE', photo.how], ['PALETTE', photo.color],
  ];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.detailSheet}>
          <View style={styles.detailTop}>
            <Text style={styles.sheetEyebrow}>ARCHIVE PIECE  /  #{photo.id}</Text>
            <Pressable onPress={onClose} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.detailScroll}>
            <Image source={{ uri: imageUrl(photo.path) }} style={styles.detailImage} resizeMode="contain" />
            <Text style={styles.detailEyebrow}>THE ARTWORK</Text>
            <Text style={styles.detailTitle}>{photo.image_name || 'Untitled tattoo'}</Text>
            <View style={styles.artistBlock}><View style={styles.artistMark}><Text style={styles.artistMarkText}>✳</Text></View><View style={styles.artistInfo}><Text style={styles.artistLabel}>TATTOO ARTIST</Text><Text style={styles.artistName}>{photo.author?.name || 'Unknown artist'}</Text></View><Text style={styles.artistHandle}>{photo.author?.instagram || ''}</Text></View>
            <View style={styles.metadataGrid}>{metadata.map(([label, value]) => <View key={label} style={styles.metadataItem}><Text style={styles.metadataLabel}>{label}</Text><Text style={styles.metadataValue}>{value || '—'}</Text></View>)}</View>
            {!!subjects.length && <View style={styles.subjectSection}><Text style={styles.metadataLabel}>SUBJECTS</Text><View style={styles.subjectTags}>{subjects.map((subject) => <View key={subject} style={styles.subjectTag}><Text style={styles.subjectTagText}>{subject}</Text></View>)}</View></View>}
            <Text style={styles.blobPath} numberOfLines={1}>SOURCE  /  {photo.path}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function UploadScreen({
  assets, uploading, error, results, onPick, onRemove, onUpload, onBack, onAddMore,
}: {
  assets: ImagePicker.ImagePickerAsset[]; uploading: boolean; error: string; results: UploadedResult[] | null;
  onPick: () => void; onRemove: (uri: string) => void; onUpload: () => void; onBack: () => void; onAddMore: () => void;
}) {
  return (
    <>
      <View style={styles.uploadHeader}>
        <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backButtonText}>‹</Text></Pressable>
        <Text style={styles.uploadHeaderLabel}>ADD TO THE ARCHIVE</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={styles.uploadFlex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.uploadContent} keyboardShouldPersistTaps="handled">
          {results ? (
            <View style={styles.uploadSuccess}>
              <View style={styles.successMark}><Text style={styles.successMarkText}>✓</Text></View>
              <Text style={styles.eyebrow}>COLLECTION UPDATED</Text>
              <Text style={styles.uploadTitle}>New work,{`\n`}beautifully filed.</Text>
              <Text style={styles.uploadCopy}>{results.length} {results.length === 1 ? 'piece was' : 'pieces were'} added. Gemini has tagged the artwork and it is ready in your archive.</Text>
              <View style={styles.resultList}>{results.slice(0, 4).map((item, index) => <View key={`${item.filename}-${index}`} style={styles.resultRow}><Text style={styles.resultIndex}>{String(index + 1).padStart(2, '0')}</Text><View style={{ flex: 1 }}><Text style={styles.resultName} numberOfLines={1}>{item.extracted?.name || item.filename || 'New tattoo'}</Text><Text style={styles.resultArtist}>{item.extracted?.author?.name || 'Tags extracted'}</Text></View><Text style={styles.resultCheck}>✓</Text></View>)}</View>
              <Pressable onPress={onBack} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Return to gallery  →</Text></Pressable>
              <Pressable onPress={onAddMore} style={styles.textButton}><Text style={styles.textButtonText}>Add another batch</Text></Pressable>
            </View>
          ) : (
            <>
              <View style={styles.uploadHero}>
                <Text style={styles.eyebrow}>EVERY PIECE HAS A STORY</Text>
                <Text style={styles.uploadTitle}>Bring it{`\n`}into focus.</Text>
                <Text style={styles.uploadCopy}>Choose tattoo photos and InkSight will identify the style, subjects, placement, and artist for your archive.</Text>
              </View>
              <View style={styles.dropZone}>
                <View style={styles.uploadIcon}><Text style={styles.uploadIconText}>↥</Text></View>
                <Text style={styles.dropTitle}>{assets.length ? `${assets.length} ${assets.length === 1 ? 'photo' : 'photos'} selected` : 'Your next favorite piece'}</Text>
                <Text style={styles.dropCopy}>{assets.length ? 'Add a few more or start the tag extraction.' : 'Select from your photo library. Up to 20 images at a time.'}</Text>
                <Pressable onPress={onPick} style={styles.chooseButton}><Text style={styles.chooseButtonText}>{assets.length ? 'Choose more photos' : 'Choose photos'}</Text></Pressable>
                <Text style={styles.fileNote}>JPG · PNG · WEBP  /  25 MB MAX EACH</Text>
              </View>
              {assets.length > 0 && <View style={styles.selectedSection}><View style={styles.selectedHeading}><Text style={styles.selectedTitle}>READY TO FILE</Text><Text style={styles.selectedCount}>{assets.length} / 20</Text></View><View style={styles.selectedGrid}>{assets.map((asset, index) => <View key={asset.uri} style={styles.selectedTile}><Image source={{ uri: asset.uri }} style={styles.selectedImage} resizeMode="cover" /><Text style={styles.selectedNumber}>{String(index + 1).padStart(2, '0')}</Text><Pressable onPress={() => onRemove(asset.uri)} style={styles.removeAsset}><Text style={styles.removeAssetText}>×</Text></Pressable></View>)}</View></View>}
              <View style={styles.pipelineCard}><Text style={styles.pipelineTitle}>THE INKSIGHT PROCESS</Text><View style={styles.pipelineRow}><Text style={styles.pipelineNumber}>01</Text><Text style={styles.pipelineText}>Photo stored in your archive</Text></View><View style={styles.pipelineRow}><Text style={styles.pipelineNumber}>02</Text><Text style={styles.pipelineText}>Gemini reads the visual details</Text></View><View style={styles.pipelineRow}><Text style={styles.pipelineNumber}>03</Text><Text style={styles.pipelineText}>Tags make every piece searchable</Text></View></View>
              {!!error && <View style={styles.errorBox}><Text style={styles.errorTitle}>Couldn’t finish this upload</Text><Text style={styles.errorCopy}>{error}</Text></View>}
              <Pressable disabled={!assets.length || uploading} onPress={onUpload} style={[styles.primaryButton, (!assets.length || uploading) && styles.buttonDisabled]}>
                {uploading ? <><ActivityIndicator color={colors.background} /><Text style={styles.primaryButtonText}>  Filing your artwork…</Text></> : <Text style={styles.primaryButtonText}>Analyze & add to archive  →</Text>}
              </Pressable>
              <Text style={styles.uploadFootnote}>Photos are processed on your InkSight server. Tag extraction requires a configured Gemini API key.</Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  app: { flex: 1, backgroundColor: colors.background },
  header: { height: 70, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandMark: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b2231', borderWidth: 1, borderColor: '#39445a' },
  brandMarkText: { color: colors.cyan, fontSize: 24, lineHeight: 28, fontWeight: '300', fontStyle: 'italic' },
  brandName: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  brandCaption: { color: colors.muted, fontSize: 8, letterSpacing: 1.6, marginTop: 3 },
  headerAdd: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#262039', borderWidth: 1, borderColor: '#514477', alignItems: 'center', justifyContent: 'center' },
  headerAddText: { color: colors.purple, fontSize: 25, lineHeight: 28, fontWeight: '300' },
  scroll: { flex: 1 },
  galleryContent: { paddingBottom: 32 },
  hero: { paddingTop: 27, paddingHorizontal: 22, paddingBottom: 24 },
  eyebrow: { color: colors.cyan, fontSize: 9, fontWeight: '700', letterSpacing: 2.1 },
  heroTitle: { color: colors.text, fontSize: 39, lineHeight: 43, fontWeight: '600', letterSpacing: -1.1, marginTop: 13 },
  heroCopy: { color: '#a6aabc', fontSize: 13, lineHeight: 20, maxWidth: 290, marginTop: 12 },
  heroAccent: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 19 },
  heroAccentLine: { width: 26, height: 1, backgroundColor: colors.pink },
  heroAccentText: { color: '#b98ea9', fontSize: 8, letterSpacing: 1.7, fontWeight: '600' },
  searchBox: { height: 48, marginHorizontal: 20, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
  searchGlyph: { color: colors.cyan, fontSize: 26, lineHeight: 29, marginRight: 9, marginTop: -4 },
  searchInput: { flex: 1, color: colors.text, fontSize: 12, paddingVertical: 0 },
  clearSearch: { color: colors.muted, fontSize: 24, lineHeight: 26, paddingLeft: 10 },
  sectionHeading: { paddingHorizontal: 21, paddingTop: 27, paddingBottom: 14, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '600', letterSpacing: -0.2 },
  sectionSubtitle: { color: colors.muted, fontSize: 10, marginTop: 5 },
  sectionIndex: { color: colors.faint, fontSize: 8, letterSpacing: 1.3, paddingBottom: 2 },
  filterRail: { paddingHorizontal: 20, gap: 8, paddingBottom: 18 },
  filterChip: { height: 34, paddingHorizontal: 11, borderRadius: 11, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterChipActive: { backgroundColor: '#1b2630', borderColor: '#446b73' },
  filterChipText: { color: '#c4c7d1', fontSize: 10, fontWeight: '600' },
  filterChipTextActive: { color: colors.cyan },
  filterChevron: { color: colors.faint, fontSize: 12, marginTop: -3 },
  resetChip: { height: 34, justifyContent: 'center', paddingHorizontal: 8 },
  resetChipText: { color: '#e99aaa', fontSize: 10, fontWeight: '600' },
  grid: { paddingHorizontal: 17, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  photoCard: { width: '48.2%', marginBottom: 21 },
  photoFrame: { width: '100%', aspectRatio: 0.77, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.panelRaised, borderWidth: 1, borderColor: '#303446' },
  photoImage: { width: '100%', height: '100%' },
  photoNumber: { position: 'absolute', top: 9, left: 9, backgroundColor: 'rgba(8,9,16,0.74)', paddingVertical: 5, paddingHorizontal: 7, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  photoNumberText: { color: '#eff2fa', fontSize: 8, letterSpacing: 0.9, fontWeight: '700' },
  photoOpen: { position: 'absolute', right: 9, bottom: 9, width: 27, height: 27, borderRadius: 9, backgroundColor: 'rgba(8,9,16,0.76)', alignItems: 'center', justifyContent: 'center' },
  photoOpenText: { color: colors.cyan, fontSize: 15 },
  photoTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: '600', marginTop: 9, minHeight: 30 },
  photoArtist: { color: '#b5b6c4', fontSize: 10, marginTop: 3 },
  photoTags: { flexDirection: 'row', alignItems: 'center', marginTop: 7, gap: 6 },
  photoTagText: { color: colors.faint, fontSize: 8, letterSpacing: 0.25, textTransform: 'uppercase' },
  tagDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.purple },
  stateCard: { marginHorizontal: 20, marginTop: 20, paddingHorizontal: 22, paddingVertical: 25, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderRadius: 22 },
  stateMark: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#202235', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  stateMarkText: { color: colors.purple, fontSize: 22 },
  stateEyebrow: { color: colors.purple, fontSize: 8, fontWeight: '700', letterSpacing: 1.8 },
  stateTitle: { color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: '600', marginTop: 9 },
  stateCopy: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 8 },
  primaryButton: { minHeight: 49, paddingHorizontal: 18, borderRadius: 14, backgroundColor: colors.cyan, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 18 },
  primaryButtonText: { color: '#10141c', fontSize: 12, fontWeight: '700', letterSpacing: 0.1 },
  secondaryButton: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 15, paddingVertical: 11, backgroundColor: '#222335', marginTop: 15, borderWidth: 1, borderColor: '#3b3d54' },
  secondaryButtonText: { color: '#d4d1eb', fontSize: 11, fontWeight: '600' },
  loadingState: { height: 155, justifyContent: 'center', alignItems: 'center', gap: 11 },
  loadingLabel: { color: colors.muted, fontSize: 11 },
  footerNote: { alignItems: 'center', paddingTop: 7, paddingBottom: 7 },
  footerNoteText: { color: '#525769', fontSize: 8, letterSpacing: 1.6 },
  bottomBar: { height: 61, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#0c0e16', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  navItem: { width: 118, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: '100%' },
  navIcon: { color: colors.faint, fontSize: 17 },
  navIconActive: { color: colors.cyan },
  navLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  navLabelActive: { color: colors.text },
  navRule: { width: 1, height: 23, backgroundColor: colors.border },
  navEdition: { position: 'absolute', right: 16, color: '#555a6b', fontSize: 7, letterSpacing: 1.2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,3,8,0.76)', justifyContent: 'flex-end' },
  filterSheet: { maxHeight: '82%', paddingHorizontal: 21, paddingBottom: 24, paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#11131d', borderColor: '#303445', borderWidth: 1 },
  sheetHandle: { width: 36, height: 4, alignSelf: 'center', borderRadius: 2, backgroundColor: '#45495a', marginBottom: 18 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetEyebrow: { color: colors.cyan, fontSize: 8, fontWeight: '700', letterSpacing: 1.7 },
  sheetTitle: { color: colors.text, fontSize: 24, fontWeight: '600', marginTop: 6 },
  closeButton: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#232633', alignItems: 'center', justifyContent: 'center' },
  closeButtonText: { color: '#d7d9e1', fontSize: 23, lineHeight: 25, fontWeight: '300' },
  sheetHint: { color: colors.muted, fontSize: 10, marginTop: 8, marginBottom: 12 },
  optionsList: { maxHeight: 365, borderTopWidth: 1, borderTopColor: colors.border },
  optionRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#202330', paddingHorizontal: 2 },
  optionName: { color: '#d0d1dc', fontSize: 12, textTransform: 'capitalize' },
  optionNameActive: { color: colors.cyan, fontWeight: '600' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1, borderColor: '#4a4f61', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: colors.cyan, backgroundColor: '#25444b' },
  checkmark: { color: colors.cyan, fontSize: 12, fontWeight: '700' },
  emptyOptions: { color: colors.muted, fontSize: 11, paddingVertical: 22 },
  sheetActions: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  clearButton: { minHeight: 46, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: colors.border },
  clearButtonText: { color: '#d5b1c7', fontSize: 11, fontWeight: '600' },
  doneButton: { flex: 1, minHeight: 46, backgroundColor: colors.cyan, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  doneButtonText: { color: '#10141c', fontSize: 11, fontWeight: '700' },
  detailSheet: { maxHeight: '94%', paddingTop: 16, paddingHorizontal: 19, paddingBottom: 18, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#11131d', borderColor: '#303445', borderWidth: 1 },
  detailTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 13 },
  detailScroll: { paddingBottom: 18 },
  detailImage: { width: '100%', height: 310, borderRadius: 18, backgroundColor: '#090a10', marginBottom: 18 },
  detailEyebrow: { color: colors.purple, fontSize: 8, fontWeight: '700', letterSpacing: 1.8 },
  detailTitle: { color: colors.text, fontSize: 25, lineHeight: 31, fontWeight: '600', marginTop: 7, marginBottom: 14 },
  artistBlock: { minHeight: 65, borderRadius: 16, borderColor: '#2b2e3e', borderWidth: 1, backgroundColor: '#171a25', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  artistMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#29243b', alignItems: 'center', justifyContent: 'center' },
  artistMarkText: { color: colors.purple, fontSize: 18 },
  artistInfo: { marginLeft: 10, flex: 1 },
  artistLabel: { color: colors.muted, fontSize: 7, letterSpacing: 1.2 },
  artistName: { color: colors.text, fontSize: 12, fontWeight: '600', marginTop: 4 },
  artistHandle: { color: colors.cyan, fontSize: 9 },
  metadataGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 11 },
  metadataItem: { width: '48.5%', minHeight: 59, marginBottom: 8, borderRadius: 13, backgroundColor: '#171a25', paddingHorizontal: 12, paddingVertical: 10 },
  metadataLabel: { color: colors.muted, fontSize: 7, letterSpacing: 1.2, fontWeight: '600' },
  metadataValue: { color: '#f2f0f8', fontSize: 11, fontWeight: '600', textTransform: 'capitalize', marginTop: 6 },
  subjectSection: { marginTop: 6 },
  subjectTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 9 },
  subjectTag: { backgroundColor: '#24213a', borderColor: '#3b3658', borderWidth: 1, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 },
  subjectTagText: { color: '#c6bcf3', fontSize: 9, textTransform: 'capitalize' },
  blobPath: { color: '#62687a', fontSize: 8, marginTop: 20 },
  uploadHeader: { height: 58, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17 },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { color: colors.cyan, fontSize: 32, lineHeight: 34, marginTop: -5 },
  uploadHeaderLabel: { color: '#b8bbca', fontSize: 9, letterSpacing: 1.7, fontWeight: '600' },
  uploadFlex: { flex: 1 },
  uploadContent: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 30 },
  uploadHero: { marginBottom: 23 },
  uploadTitle: { color: colors.text, fontSize: 37, lineHeight: 42, fontWeight: '600', letterSpacing: -0.8, marginTop: 12 },
  uploadCopy: { color: '#a4a8b8', fontSize: 12, lineHeight: 19, marginTop: 10 },
  dropZone: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 24, borderRadius: 20, borderWidth: 1, borderColor: '#42405d', borderStyle: 'dashed', backgroundColor: '#11121c' },
  uploadIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: '#25203a', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#49416b' },
  uploadIconText: { color: colors.purple, fontSize: 26, lineHeight: 29 },
  dropTitle: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 13 },
  dropCopy: { color: colors.muted, fontSize: 10, textAlign: 'center', lineHeight: 16, marginTop: 5, maxWidth: 250 },
  chooseButton: { paddingHorizontal: 20, height: 40, borderRadius: 12, backgroundColor: '#25243a', borderWidth: 1, borderColor: '#514a75', justifyContent: 'center', marginTop: 16 },
  chooseButtonText: { color: '#d7d0f7', fontSize: 10, fontWeight: '700' },
  fileNote: { color: '#676d81', fontSize: 7, letterSpacing: 1.2, marginTop: 13 },
  selectedSection: { marginTop: 22 },
  selectedHeading: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 11 },
  selectedTitle: { color: colors.text, fontSize: 9, letterSpacing: 1.3, fontWeight: '700' },
  selectedCount: { color: colors.cyan, fontSize: 9 },
  selectedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  selectedTile: { width: '31.5%', aspectRatio: 0.82, borderRadius: 13, overflow: 'hidden', backgroundColor: colors.panelRaised },
  selectedImage: { width: '100%', height: '100%' },
  selectedNumber: { position: 'absolute', left: 7, bottom: 7, color: 'white', backgroundColor: 'rgba(8,9,16,0.76)', fontSize: 8, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6 },
  removeAsset: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 8, backgroundColor: 'rgba(8,9,16,0.78)', alignItems: 'center', justifyContent: 'center' },
  removeAssetText: { color: 'white', fontSize: 19, lineHeight: 21 },
  pipelineCard: { borderRadius: 17, backgroundColor: '#12141e', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15, paddingVertical: 14, marginTop: 21 },
  pipelineTitle: { color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.4, marginBottom: 9 },
  pipelineRow: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 11 },
  pipelineNumber: { color: colors.purple, fontSize: 8, fontWeight: '700', letterSpacing: 0.6 },
  pipelineText: { color: '#c4c6d1', fontSize: 10 },
  errorBox: { padding: 13, borderRadius: 13, borderWidth: 1, borderColor: '#774453', backgroundColor: '#2a1923', marginTop: 16 },
  errorTitle: { color: '#f2b0bd', fontSize: 11, fontWeight: '700' },
  errorCopy: { color: '#d7aeb7', fontSize: 10, lineHeight: 15, marginTop: 5 },
  buttonDisabled: { opacity: 0.42 },
  uploadFootnote: { color: '#666b7b', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 13, paddingHorizontal: 6 },
  uploadSuccess: { alignItems: 'flex-start', paddingTop: 20 },
  successMark: { width: 50, height: 50, borderRadius: 17, backgroundColor: '#173236', borderWidth: 1, borderColor: '#356c71', alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  successMarkText: { color: colors.cyan, fontSize: 24, fontWeight: '600' },
  resultList: { alignSelf: 'stretch', marginTop: 22, borderTopWidth: 1, borderTopColor: colors.border },
  resultRow: { minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 11 },
  resultIndex: { color: colors.purple, fontSize: 9, fontWeight: '700' },
  resultName: { color: colors.text, fontSize: 11, fontWeight: '600' },
  resultArtist: { color: colors.muted, fontSize: 9, marginTop: 3 },
  resultCheck: { color: colors.cyan, fontSize: 14 },
  textButton: { alignSelf: 'center', paddingVertical: 15, marginTop: 5 },
  textButtonText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
});

export default App;
