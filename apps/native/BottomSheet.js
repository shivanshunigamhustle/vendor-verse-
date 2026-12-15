import React from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import X from 'lucide-react-native/icons/x'

export default function BottomSheet({ visible, onClose, closeLabel = 'Close', children }) {
  return <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.overlay}>
      <Pressable accessibilityLabel={closeLabel} accessibilityRole="button" onPress={onClose} style={s.backdrop}/>
      <View style={s.sheet}><View style={s.handle}/><Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={10} style={s.close}><X color="#526474" size={20}/></Pressable>{children}</View>
    </KeyboardAvoidingView>
  </Modal>
}
const s = StyleSheet.create({overlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(12,28,38,0.55)'},backdrop:{flex:1},sheet:{backgroundColor:'#fff',borderTopLeftRadius:28,borderTopRightRadius:28,maxHeight:'92%',overflow:'hidden'},handle:{width:38,height:4,borderRadius:4,backgroundColor:'#d4e0e8',alignSelf:'center',marginTop:10},close:{position:'absolute',right:20,top:18,zIndex:1,width:36,height:36,borderRadius:18,backgroundColor:'#f1f6fa',alignItems:'center',justifyContent:'center'}})
