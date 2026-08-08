/**
 * DestinationSheet — Bottom sheet for entering destination coordinates.
 *
 * Fields: Name, Latitude, Longitude.
 * Validates coordinate ranges.
 * Persists via the useDestination hook.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { Colors } from '../theme/colors';
import { isValidLatitude, isValidLongitude } from '../utils/navigation-math';
import type { Destination } from '../hooks/useDestination';

interface DestinationSheetProps {
  visible: boolean;
  onDismiss: () => void;
  onSave: (destination: Destination) => void;
  currentDestination: Destination | null;
}

const DestinationSheet: React.FC<DestinationSheetProps> = ({
  visible,
  onDismiss,
  onSave,
  currentDestination,
}) => {
  const [name, setName] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lonStr, setLonStr] = useState('');
  const [errors, setErrors] = useState<{ lat?: string; lon?: string; name?: string }>({});

  // Populate fields when editing
  useEffect(() => {
    if (visible && currentDestination) {
      setName(currentDestination.name);
      setLatStr(currentDestination.latitude.toString());
      setLonStr(currentDestination.longitude.toString());
      setErrors({});
    } else if (visible) {
      setName('HOME');
      setLatStr('');
      setLonStr('');
      setErrors({});
    }
  }, [visible, currentDestination]);

  const handleSave = () => {
    const newErrors: { lat?: string; lon?: string; name?: string } = {};

    const trimmedName = name.trim();
    if (!trimmedName) {
      newErrors.name = 'Name is required';
    }

    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);

    if (latStr.trim() === '' || isNaN(lat)) {
      newErrors.lat = 'Enter a valid latitude';
    } else if (!isValidLatitude(lat)) {
      newErrors.lat = 'Latitude must be between -90 and 90';
    }

    if (lonStr.trim() === '' || isNaN(lon)) {
      newErrors.lon = 'Enter a valid longitude';
    } else if (!isValidLongitude(lon)) {
      newErrors.lon = 'Longitude must be between -180 and 180';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      name: trimmedName,
      latitude: lat,
      longitude: lon,
    });
    onDismiss();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <Pressable style={styles.overlay} onPress={onDismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            {/* Handle bar */}
            <View style={styles.handleBar} />

            <Text style={styles.title}>SET DESTINATION</Text>

            {/* Name field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>NAME</Text>
              <TextInput
                style={[styles.input, errors.name ? styles.inputError : null]}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="HOME"
                placeholderTextColor={Colors.textMuted}
                selectionColor={Colors.brassActive}
                autoCapitalize="characters"
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            {/* Latitude field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>LATITUDE</Text>
              <TextInput
                style={[styles.input, errors.lat ? styles.inputError : null]}
                value={latStr}
                onChangeText={(text) => {
                  setLatStr(text);
                  setErrors((prev) => ({ ...prev, lat: undefined }));
                }}
                placeholder="10.8502"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                selectionColor={Colors.brassActive}
              />
              {errors.lat && <Text style={styles.errorText}>{errors.lat}</Text>}
            </View>

            {/* Longitude field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>LONGITUDE</Text>
              <TextInput
                style={[styles.input, errors.lon ? styles.inputError : null]}
                value={lonStr}
                onChangeText={(text) => {
                  setLonStr(text);
                  setErrors((prev) => ({ ...prev, lon: undefined }));
                }}
                placeholder="76.2711"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                selectionColor={Colors.brassActive}
              />
              {errors.lon && <Text style={styles.errorText}>{errors.lon}</Text>}
            </View>

            {/* Buttons */}
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.cancelButton} onPress={onDismiss}>
                <Text style={styles.cancelText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveText}>SAVE DESTINATION</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  keyboardView: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bgElevated,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: Colors.textMuted,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.brass,
    marginBottom: 24,
    textAlign: 'center',
  },
  fieldContainer: {
    marginBottom: 16,
  },
  label: {
    fontFamily: 'System',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'System',
    fontSize: 16,
    color: Colors.textPrimary,
    letterSpacing: 1,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    fontFamily: 'System',
    fontSize: 12,
    color: Colors.error,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    color: Colors.textMuted,
  },
  saveButton: {
    flex: 2,
    backgroundColor: Colors.brass,
    borderRadius: 6,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    color: Colors.bg,
  },
});

export default DestinationSheet;
