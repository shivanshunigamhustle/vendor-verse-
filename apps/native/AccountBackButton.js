import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import ArrowLeft from 'lucide-react-native/icons/arrow-left'

export default function AccountBackButton({ onPress, accessibilityLabel = 'Back', showLabel = true }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} hitSlop={8} style={s.button}><ArrowLeft size={19} color="#315f83"/>{showLabel && <Text style={s.text}>Back</Text>}</Pressable>
}
const s = StyleSheet.create({button:{minHeight:44,alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:8},text:{color:'#315f83',fontSize:14,fontWeight:'800'}})
