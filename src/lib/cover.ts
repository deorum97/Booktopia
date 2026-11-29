import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type CoverPickResult =
  | { kind: 'picked'; cover: string }
  | { kind: 'cancelled' }
  | { kind: 'denied' }
  | { kind: 'error' };

/**
 * Pide una foto de la galería y la devuelve como data URI JPEG comprimida
 * (máx. 400 px de ancho), lista para guardarla en el libro.
 */
export async function pickCoverFromGallery(): Promise<CoverPickResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return { kind: 'denied' };

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [2, 3],
      quality: 1,
    });

    if (picked.canceled || !picked.assets?.[0]) return { kind: 'cancelled' };

    const resized = await manipulateAsync(picked.assets[0].uri, [{ resize: { width: 400 } }], {
      compress: 0.6,
      format: SaveFormat.JPEG,
      base64: true,
    });

    if (!resized.base64) return { kind: 'error' };
    return { kind: 'picked', cover: `data:image/jpeg;base64,${resized.base64}` };
  } catch {
    return { kind: 'error' };
  }
}
