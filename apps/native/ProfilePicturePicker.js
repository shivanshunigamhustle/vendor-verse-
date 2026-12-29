import React, { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import Camera from 'lucide-react-native/icons/camera'

export default function ProfilePicturePicker({ name, uri, onChange, hint = 'Preview only. Your picture won’t be saved yet.', allowRemove = true }) {
  const [error, setError] = useState('')
  const choosePhoto = async () => {
    setError('')
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 })
      if (!result.canceled && result.assets?.[0]?.uri) onChange(result.assets[0].uri, result.assets[0])
    } catch {
      setError('Could not open your photo library. Please try again.')
    }
  }
  return <View style={styles.container}>
    <View style={styles.avatar}>{uri ? <Image source={{ uri }} style={styles.image} accessibilityLabel="Selected profile picture"/> : <Text style={styles.initial}>{(name || 'U').trim().slice(0, 1).toUpperCase() || 'U'}</Text>}</View>
    <View style={styles.copy}><Text style={styles.heading}>Profile picture</Text><Text style={styles.hint}>{hint}</Text><View style={styles.actions}><Pressable accessibilityRole="button" onPress={choosePhoto} style={styles.action}><Camera size={16} color="#315f83"/><Text style={styles.actionText}>{uri ? 'Change photo' : 'Choose photo'}</Text></Pressable>{allowRemove && !!uri && <Pressable accessibilityRole="button" onPress={() => onChange('', null)} style={styles.action}><Text style={styles.actionText}>Remove</Text></Pressable>}</View></View>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, paddingBottom: 16, marginBottom: 4, borderBottomWidth: 1, borderBottomColor: '#eff3f6' },
  avatar: { width: 70, height: 70, borderRadius: 24, backgroundColor: '#315f83', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' }, initial: { color: '#fff', fontSize: 28, fontWeight: '800' },
  copy: { flex: 1, minWidth: 160, gap: 4 }, heading: { fontSize: 14, fontWeight: '800', color: '#1d3a59' },
  hint: { color: '#748a9c', fontSize: 12, lineHeight: 17 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 }, actionText: { color: '#315f83', fontSize: 13, fontWeight: '800' },
  error: { width: '100%', color: '#a32626', fontSize: 12 },
})
