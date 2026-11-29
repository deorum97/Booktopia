import { Ionicons } from '@expo/vector-icons';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
  type BarcodeType,
} from 'expo-camera';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing } from '@/constants/theme';

/** Códigos con los que las editoriales identifican los libros (el ISBN va dentro de un EAN-13). */
const BOOK_BARCODES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];

/**
 * Lector de códigos de barras a pantalla completa. Al leer el primero devuelve el código y
 * deja de escuchar hasta que se vuelve a abrir, para no encadenar lecturas del mismo libro.
 */
export function IsbnScanner({
  visible,
  onScan,
  onClose,
}: {
  visible: boolean;
  onScan: (code: string) => void;
  onClose: () => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const insets = useSafeAreaInsets();
  const handledRef = useRef(false);
  const askedRef = useRef(false);

  // Cada apertura vuelve a aceptar un código.
  useEffect(() => {
    if (visible) handledRef.current = false;
  }, [visible]);

  // La primera vez que se abre pedimos el permiso sin que haya que tocar nada.
  useEffect(() => {
    if (!visible || !permission || permission.granted || askedRef.current) return;
    if (!permission.canAskAgain) return;
    askedRef.current = true;
    void requestPermission();
  }, [visible, permission, requestPermission]);

  function handleBarcode(result: BarcodeScanningResult) {
    if (handledRef.current) return;
    const code = result.data.trim();
    if (!code) return;
    handledRef.current = true;
    onScan(code);
  }

  const granted = Boolean(permission?.granted);

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.screen}>
        {granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: BOOK_BARCODES }}
            onBarcodeScanned={handleBarcode}
          />
        ) : null}

        <View style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Cerrar el lector">
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.topTitle}>Escanear código</Text>
          <View style={styles.topSpacer} />
        </View>

        {granted ? (
          <View pointerEvents="none" style={styles.frameWrap}>
            <View style={styles.frame}>
              <View style={[styles.corner, styles.cornerTopLeft]} />
              <View style={[styles.corner, styles.cornerTopRight]} />
              <View style={[styles.corner, styles.cornerBottomLeft]} />
              <View style={[styles.corner, styles.cornerBottomRight]} />
            </View>
            <Text style={styles.hint}>Apunta al código de barras de la contraportada</Text>
          </View>
        ) : (
          <View style={styles.permission}>
            {permission === null ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <View style={styles.permissionIcon}>
                  <Ionicons name="camera-outline" size={30} color="#FFFFFF" />
                </View>
                <Text style={styles.permissionTitle}>Necesitamos la cámara</Text>
                <Text style={styles.permissionText}>
                  Para leer el código de barras del libro, dale permiso a Booktopia para usar la
                  cámara.
                </Text>
                <Pressable
                  onPress={() => {
                    if (permission.canAskAgain) void requestPermission();
                    else void Linking.openSettings();
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.permissionButton,
                    pressed ? styles.pressed : null,
                  ]}>
                  <Text style={styles.permissionButtonLabel}>
                    {permission.canAskAgain ? 'Permitir cámara' : 'Abrir ajustes'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}

        <Text style={[styles.footer, { paddingBottom: insets.bottom + spacing.xl }]}>
          El ISBN también se puede escribir en el buscador.
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  topTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topSpacer: {
    width: 26,
  },
  frameWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  frame: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 1.45,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FFFFFF',
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: radius.md,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: radius.md,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: radius.md,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: radius.md,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  permissionIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255, 255, 255, 0.75)',
    textAlign: 'center',
    maxWidth: 300,
  },
  permissionButton: {
    marginTop: spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    minHeight: 48,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  permissionButtonLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#241C16',
  },
  pressed: {
    opacity: 0.8,
  },
  footer: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    bottom: 0,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
});
