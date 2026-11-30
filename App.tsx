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
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Photo, ExtractedResult } from './src/types.ts';
import { strings } from './src/strings.ts';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');
type Page = 'gallery' | 'upload';
type ThemeMode = 'light' | 'dark';
type Palette = {
  background: string;
  surface: string;
  elevated: string;
  text: string;
  secondary: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
};

const palettes: Record<ThemeMode, Palette> = {
  light: {
    background: '#ffffff', surface: '#f7f7f5', elevated: '#ffffff', text: '#171717',
    secondary: '#60605e', muted: '#8a8a87', border: '#e6e6e3', accent: '#171717', accentText: '#ffffff',
  },
  dark: {
    background: '#101011', surface: '#181819', elevated: '#202021', text: '#f4f4f2',
    secondary: '#b9b9b5', muted: '#888885', border: '#303031', accent: '#f4f4f2', accentText: '#111112',
  },
};

function imageUrl(path: string) {
  return /^https?:\/\//i.test(path) ? path : `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

function App() {
  const systemScheme = useColorScheme();
  const { width: viewportWidth } = useWindowDimensions();
  const [theme, setTheme] = useState<ThemeMode>(systemScheme === 'light' ? 'light' : 'dark');
  const gridColumns = viewportWidth < 640 ? 2 : Math.max(3, Math.floor((viewportWidth - 32) / 220));
  const titleSize = Math.max(18, Math.min(34, viewportWidth * 0.018));
  const palette = palettes[theme];
  const styles = useMemo(() => createStyles(palette), [palette]);
  const [page, setPage] = useState<Page>('gallery');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [pickedAssets, setPickedAssets] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadResults, setUploadResults] = useState<ExtractedResult[] | null>(null);

  const loadPhotos = useCallback(async (pullToRefresh = false) => {
    if (pullToRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/photos`);
      if (!response.ok) throw new Error(strings.serverStatusError(response.status));
      setPhotos(await response.json());
    } catch {
      setError(strings.apiConnectionError(API_URL));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadPhotos(); }, [loadPhotos]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return photos;
    return photos.filter((photo) => [
      photo.image_name, photo.author?.name, photo.author?.instagram, photo.subjects, photo.style,
    ].some((value) => value?.toLowerCase().includes(query)));
  }, [photos, search]);

  const choosePhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 20, quality: 0.9,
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
    if (!pickedAssets.length) return;
    setUploading(true);
    setUploadError('');
    try {
      const body = new FormData();
      for (const [index, asset] of pickedAssets.entries()) {
        const filename = asset.fileName || `tattoo-${Date.now()}-${index}.jpg`;
        if (Platform.OS === 'web') {
          const webAsset = asset as ImagePicker.ImagePickerAsset & { file?: Blob };
          const file = webAsset.file || await (await fetch(asset.uri)).blob();
          body.append('photos', file, filename);
        } else {
          body.append('photos', { uri: asset.uri, name: filename, type: asset.mimeType || 'image/jpeg' } as unknown as Blob);
        }
      }
      const response = await fetch(`${API_URL}/api/upload`, { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || strings.uploadError);
      setUploadResults(Array.isArray(data.photos) ? data.photos : []);
      setPickedAssets([]);
    } catch (uploadFailure) {
      setUploadError(uploadFailure instanceof Error ? uploadFailure.message : strings.uploadError);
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
        <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={palette.background} />
        <View style={styles.app}>
          {page === 'gallery' ? (
            <GalleryScreen
              photos={visiblePhotos}
              search={search}
              onSearch={setSearch}
              loading={loading}
              refreshing={refreshing}
              error={error}
              onOpenPhoto={setSelectedPhoto}
              onRefresh={() => loadPhotos(true)}
              onRetry={() => loadPhotos()}
              onAdd={openUpload}
              theme={theme}
              onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              gridColumns={gridColumns}
              titleSize={titleSize}
              palette={palette}
              styles={styles}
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
              palette={palette}
              styles={styles}
            />
          )}
          <PhotoModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} styles={styles} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

type ScreenProps = { palette: Palette; styles: AppStyles };

function GalleryScreen(props: {
  photos: Photo[]; search: string; onSearch: (value: string) => void;
  loading: boolean; refreshing: boolean; error: string; onOpenPhoto: (photo: Photo) => void;
  onRefresh: () => void; onRetry: () => void; onAdd: () => void; theme: ThemeMode;
  onToggleTheme: () => void; gridColumns: number; titleSize: number;
} & ScreenProps) {
  const emptyTitle = props.error ? strings.archiveOutOfReach : props.search ? strings.noSearchResults : strings.startCollection;
  const emptyCopy = props.error ? props.error : props.search ? strings.noResultsHint : strings.startCollectionHint;

  return (
    <View style={props.styles.galleryScreen}>
      <View style={props.styles.header}>
        <Text style={[props.styles.galleryTitle, { fontSize: props.titleSize }]}>{strings.galleryTitle}</Text>
        <Pressable onPress={props.onToggleTheme} style={props.styles.themeButton} accessibilityLabel={strings.ariaToggleTheme(props.theme === 'dark' ? 'light' : 'dark')}>
          <Text style={props.styles.themeButtonText}>{props.theme === 'dark' ? '◐' : '◑'}</Text>
        </Pressable>
      </View>

      <ScrollView
        style={props.styles.scroll}
        contentContainerStyle={props.styles.galleryContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} tintColor={props.palette.text} />}
      >
        {props.error ? (
          <View style={props.styles.emptyState}>
            <Text style={props.styles.emptyEyebrow}>{strings.connectionNeeded}</Text>
            <Text style={props.styles.emptyTitle}>{emptyTitle}</Text>
            <Text style={props.styles.emptyCopy}>{emptyCopy}</Text>
            <Pressable onPress={props.onRetry} style={props.styles.secondaryButton}><Text style={props.styles.secondaryButtonText}>{strings.tryAgain}</Text></Pressable>
          </View>
        ) : props.loading ? (
          <View style={props.styles.loadingState}><ActivityIndicator size="small" color={props.palette.text} /></View>
        ) : props.photos.length ? (
          <View style={props.styles.galleryGrid}>
            {props.photos.map((photo) => (
              <Pressable
                key={photo.id}
                onPress={() => props.onOpenPhoto(photo)}
                style={[props.styles.photoTile, { width: `${100 / props.gridColumns}%` }]}
                accessibilityLabel={photo.image_name || strings.untitledPhoto}
              >
                <Image source={{ uri: imageUrl(photo.path) }} style={props.styles.photoImage} resizeMode="cover" />
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={props.styles.emptyState}>
            <Text style={props.styles.emptyEyebrow}>{strings.freshCanvas}</Text>
            <Text style={props.styles.emptyTitle}>{emptyTitle}</Text>
            <Text style={props.styles.emptyCopy}>{emptyCopy}</Text>
            {props.search ? (
              <Pressable onPress={() => props.onSearch('')} style={props.styles.secondaryButton}><Text style={props.styles.secondaryButtonText}>{strings.clearSearchAndFilters}</Text></Pressable>
            ) : (
              <Pressable onPress={props.onAdd} style={props.styles.secondaryButton}><Text style={props.styles.secondaryButtonText}>{strings.addFirstPiece}</Text></Pressable>
            )}
          </View>
        )}
      </ScrollView>

      <View style={props.styles.mobileDock}>
        <Text style={props.styles.searchGlyph}>⌕</Text>
        <TextInput
          value={props.search}
          onChangeText={props.onSearch}
          placeholder={strings.searchPlaceholder}
          placeholderTextColor={props.palette.muted}
          style={props.styles.searchInput}
          returnKeyType="search"
          autoCapitalize="none"
          accessibilityLabel={strings.ariaSearch}
        />
        <Pressable onPress={props.onAdd} style={props.styles.dockAdd} accessibilityLabel={strings.ariaAddPhoto}>
          <Text style={props.styles.dockAddText}>＋</Text>
        </Pressable>
      </View>
    </View>
  );
}

function UploadScreen(props: {
  assets: ImagePicker.ImagePickerAsset[]; uploading: boolean; error: string; results: ExtractedResult[] | null;
  onPick: () => void; onRemove: (uri: string) => void; onUpload: () => void; onBack: () => void; onAddMore: () => void;
} & ScreenProps) {
  return (
    <KeyboardAvoidingView style={props.styles.uploadScreen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={props.styles.uploadHeader}>
        <Pressable onPress={props.onBack} style={props.styles.backButton}><Text style={props.styles.backButtonText}>‹</Text></Pressable>
        <Text style={props.styles.uploadHeaderTitle}>{strings.uploadTitle}</Text>
        <View style={props.styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={props.styles.uploadContent} keyboardShouldPersistTaps="handled">
        {props.results ? (
          <View style={props.styles.successPanel}>
            <Text style={props.styles.uploadEyebrow}>{strings.successTitle}</Text>
            <Text style={props.styles.uploadTitle}>{strings.savedCount(props.results.length)}</Text>
            {props.results.map((result, index) => (
              <View key={`${result.photo.id}-${index}`} style={props.styles.resultRow}>
                <Image source={{ uri: imageUrl(result.photo.path) }} style={props.styles.resultImage} />
                <View style={props.styles.resultCopy}>
                  <Text style={props.styles.resultTitle}>{result.photo.image_name || strings.untitledPhoto}</Text>
                  <Text style={props.styles.resultArtist}>{result.photo.author?.name || strings.unknownArtist}</Text>
                </View>
              </View>
            ))}
            <Pressable onPress={props.onBack} style={props.styles.primaryButton}><Text style={props.styles.primaryButtonText}>{strings.viewInGallery}</Text></Pressable>
            <Pressable onPress={props.onAddMore} style={props.styles.textButton}><Text style={props.styles.textButtonText}>{strings.addAnotherBatch}</Text></Pressable>
          </View>
        ) : (
          <>
            <Text style={props.styles.uploadEyebrow}>{strings.brand}</Text>
            <Text style={props.styles.uploadTitle}>{strings.uploadTitle}</Text>
            <Text style={props.styles.uploadCopy}>{strings.uploadDescription}</Text>
            <Pressable onPress={props.onPick} style={props.styles.dropzone}>
              <Text style={props.styles.dropzoneIcon}>＋</Text>
              <Text style={props.styles.dropzoneTitle}>{props.assets.length ? strings.selectedPhotos(props.assets.length) : strings.dragDrop}</Text>
              <Text style={props.styles.dropzoneCopy}>{props.assets.length ? strings.selectedPhotosHint : strings.choosePhotosHint}</Text>
              <View style={props.styles.secondaryButton}><Text style={props.styles.secondaryButtonText}>{props.assets.length ? strings.chooseMorePhotos : strings.choosePhotos}</Text></View>
              <Text style={props.styles.fileNote}>{strings.fileLimits}</Text>
            </Pressable>

            {props.assets.length > 0 && (
              <View style={props.styles.selectedSection}>
                <View style={props.styles.selectedHeading}><Text style={props.styles.sectionTitle}>{strings.readyToUpload}</Text><Text style={props.styles.mutedText}>{strings.maxPhotos(props.assets.length)}</Text></View>
                <View style={props.styles.selectedGrid}>
                  {props.assets.map((asset) => (
                    <View key={asset.uri} style={props.styles.selectedTile}>
                      <Image source={{ uri: asset.uri }} style={props.styles.selectedImage} />
                      <Pressable onPress={() => props.onRemove(asset.uri)} style={props.styles.removeAsset} accessibilityLabel={strings.removePhoto}><Text style={props.styles.removeAssetText}>×</Text></Pressable>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {props.error ? <View style={props.styles.errorBox}><Text style={props.styles.errorText}>{strings.uploadFailedTitle}</Text><Text style={props.styles.errorCopy}>{props.error}</Text></View> : null}
            {props.assets.length > 0 && (
              <Pressable disabled={props.uploading} onPress={props.onUpload} style={[props.styles.primaryButton, props.uploading && props.styles.disabledButton]}>
                {props.uploading ? <ActivityIndicator color={props.palette.accentText} /> : null}
                <Text style={props.styles.primaryButtonText}>{props.uploading ? strings.uploadProcessing : strings.analyzeAndAdd}</Text>
              </Pressable>
            )}
            <Text style={props.styles.disclaimer}>{strings.uploadDisclaimer}</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PhotoModal({ photo, onClose, styles }: { photo: Photo | null; onClose: () => void; styles: AppStyles }) {
  if (!photo) return null;
  const metadata: [string, string][] = [
    [strings.style, photo.style], [strings.era, photo.modern_traditional],
    [strings.placement, photo.placement], [strings.coverage, photo.how], [strings.color, photo.color],
  ];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.detailSheet}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailEyebrow}>{strings.detectedArtwork}</Text>
            <Pressable onPress={onClose} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.detailContent}>
            <Image source={{ uri: imageUrl(photo.path) }} style={styles.detailImage} resizeMode="contain" />
            <Text style={styles.detailTitle}>{photo.image_name || strings.untitledPhoto}</Text>
            <Text style={styles.detailArtist}>{strings.tattooArtist} · {photo.author?.name || strings.unknownArtist}</Text>
            <View style={styles.metadataGrid}>
              {metadata.map(([label, value]) => (
                <View key={label} style={styles.metadataItem}><Text style={styles.metadataLabel}>{label}</Text><Text style={styles.metadataValue}>{value}</Text></View>
              ))}
            </View>
            {photo.subjects ? <Text style={styles.detailSubjects}>{strings.extractedElements} · {photo.subjects}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (palette: Palette) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  app: { flex: 1, backgroundColor: palette.background },
  galleryScreen: { flex: 1, backgroundColor: palette.background },
  header: { height: 55, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
  galleryTitle: { color: palette.text, fontSize: 18, fontWeight: '600', letterSpacing: -0.5 },
  themeButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, borderWidth: 1, borderColor: palette.border },
  themeButtonText: { color: palette.text, fontSize: 17 },
  scroll: { flex: 1 },
  galleryContent: { flexGrow: 1, paddingBottom: 82 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  photoTile: { width: '50%', aspectRatio: 1, overflow: 'hidden', backgroundColor: palette.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.background },
  photoImage: { width: '100%', height: '100%' },
  loadingState: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center' },
  emptyState: { flex: 1, minHeight: 260, paddingHorizontal: 30, alignItems: 'center', justifyContent: 'center' },
  emptyEyebrow: { color: palette.muted, fontSize: 9, fontWeight: '600', letterSpacing: 1.7, textTransform: 'uppercase' },
  emptyTitle: { marginTop: 9, color: palette.text, fontSize: 21, lineHeight: 27, fontWeight: '600', textAlign: 'center' },
  emptyCopy: { marginTop: 7, color: palette.secondary, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  secondaryButton: { minHeight: 39, marginTop: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border, borderRadius: 999, backgroundColor: palette.elevated },
  secondaryButtonText: { color: palette.text, fontSize: 11, fontWeight: '500' },
  mobileDock: { position: 'absolute', left: 14, right: 14, bottom: 10, minHeight: 52, paddingLeft: 13, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: palette.border, borderRadius: 999, backgroundColor: palette.elevated },
  searchGlyph: { color: palette.muted, fontSize: 25, lineHeight: 28 },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 0, color: palette.text, fontSize: 12 },
  dockAdd: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: palette.accent },
  dockAddText: { color: palette.accentText, fontSize: 24, lineHeight: 26, fontWeight: '300' },
  uploadScreen: { flex: 1, backgroundColor: palette.background },
  uploadHeader: { height: 55, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
  backButton: { width: 34, height: 34, alignItems: 'flex-start', justifyContent: 'center' },
  backButtonText: { color: palette.text, fontSize: 31, lineHeight: 34 },
  uploadHeaderTitle: { color: palette.text, fontSize: 14, fontWeight: '600' },
  headerSpacer: { width: 34 },
  uploadContent: { paddingHorizontal: 19, paddingTop: 25, paddingBottom: 40 },
  uploadEyebrow: { color: palette.muted, fontSize: 9, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase' },
  uploadTitle: { marginTop: 8, color: palette.text, fontSize: 28, lineHeight: 34, letterSpacing: -0.9, fontWeight: '600' },
  uploadCopy: { marginTop: 8, marginBottom: 20, color: palette.secondary, fontSize: 12, lineHeight: 18 },
  dropzone: { minHeight: 200, padding: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: palette.border, borderRadius: 10, backgroundColor: palette.surface },
  dropzoneIcon: { width: 43, height: 43, marginBottom: 10, textAlign: 'center', textAlignVertical: 'center', borderWidth: 1, borderColor: palette.border, borderRadius: 22, color: palette.text, fontSize: 25, overflow: 'hidden' },
  dropzoneTitle: { color: palette.text, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  dropzoneCopy: { maxWidth: 260, marginTop: 5, color: palette.secondary, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  fileNote: { marginTop: 14, color: palette.muted, fontSize: 8, letterSpacing: 1 },
  selectedSection: { marginTop: 23 },
  selectedHeading: { marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: palette.text, fontSize: 12, fontWeight: '600' },
  mutedText: { color: palette.muted, fontSize: 10 },
  selectedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectedTile: { position: 'relative', width: '31.5%', aspectRatio: 1, overflow: 'hidden', borderRadius: 7, backgroundColor: palette.surface },
  selectedImage: { width: '100%', height: '100%' },
  removeAsset: { position: 'absolute', top: 5, right: 5, width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.elevated },
  removeAssetText: { color: palette.text, fontSize: 18, lineHeight: 21 },
  primaryButton: { minHeight: 46, marginTop: 20, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 999, backgroundColor: palette.accent },
  primaryButtonText: { color: palette.accentText, fontSize: 11, fontWeight: '600' },
  disabledButton: { opacity: 0.55 },
  errorBox: { marginTop: 18, padding: 12, borderWidth: 1, borderColor: palette.border, borderRadius: 8, backgroundColor: palette.surface },
  errorText: { color: palette.text, fontSize: 11, fontWeight: '600' },
  errorCopy: { marginTop: 5, color: palette.secondary, fontSize: 10, lineHeight: 15 },
  disclaimer: { marginTop: 12, color: palette.muted, fontSize: 9, lineHeight: 14, textAlign: 'center' },
  successPanel: { paddingTop: 14 },
  resultRow: { minHeight: 63, marginTop: 12, paddingTop: 10, flexDirection: 'row', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  resultImage: { width: 48, height: 48, borderRadius: 5, backgroundColor: palette.surface },
  resultCopy: { flex: 1, justifyContent: 'center' },
  resultTitle: { color: palette.text, fontSize: 11, fontWeight: '600' },
  resultArtist: { marginTop: 3, color: palette.secondary, fontSize: 9 },
  textButton: { alignSelf: 'center', paddingVertical: 14 },
  textButtonText: { color: palette.secondary, fontSize: 10, fontWeight: '500' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  detailSheet: { maxHeight: '92%', paddingTop: 12, paddingHorizontal: 17, paddingBottom: 16, borderTopLeftRadius: 15, borderTopRightRadius: 15, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.elevated },
  detailHeader: { minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailEyebrow: { color: palette.muted, fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase' },
  closeButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border, borderRadius: 15 },
  closeButtonText: { color: palette.text, fontSize: 20, lineHeight: 22 },
  detailContent: { paddingBottom: 12 },
  detailImage: { width: '100%', height: 290, marginTop: 10, borderRadius: 7, backgroundColor: palette.surface },
  detailTitle: { marginTop: 15, color: palette.text, fontSize: 22, lineHeight: 27, fontWeight: '600' },
  detailArtist: { marginTop: 5, color: palette.secondary, fontSize: 11 },
  metadataGrid: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  metadataItem: { width: '48%', minHeight: 47, padding: 9, borderWidth: 1, borderColor: palette.border, borderRadius: 6, backgroundColor: palette.surface },
  metadataLabel: { color: palette.muted, fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.7 },
  metadataValue: { marginTop: 4, color: palette.text, fontSize: 10, textTransform: 'capitalize' },
  detailSubjects: { marginTop: 10, color: palette.secondary, fontSize: 10, lineHeight: 16 },
});

type AppStyles = ReturnType<typeof createStyles>;

export default App;
